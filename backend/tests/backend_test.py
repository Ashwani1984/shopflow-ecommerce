"""ShopFlow backend API tests - covers auth, products, cart, wishlist, checkout, reviews, admin."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://app-builder-pro-71.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@shopflow.com"
ADMIN_PASSWORD = "Admin@123"
USER_EMAIL = "user@shopflow.com"
USER_PASSWORD = "User@123"


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=20)
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    token = r.json().get("access_token")
    s.headers.update({"Authorization": f"Bearer {token}"})
    return s


@pytest.fixture(scope="session")
def user_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": USER_EMAIL, "password": USER_PASSWORD}, timeout=20)
    assert r.status_code == 200, f"user login failed: {r.status_code} {r.text}"
    token = r.json().get("access_token")
    s.headers.update({"Authorization": f"Bearer {token}"})
    return s


# ---------- Health / Seed ----------
class TestSeed:
    def test_categories_seeded(self):
        r = requests.get(f"{API}/categories", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 4
        names = {c["name"] for c in data}
        assert {"Apparel", "Home", "Tech", "Accessories"}.issubset(names)

    def test_products_seeded(self):
        r = requests.get(f"{API}/products", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert "items" in data and "total" in data
        assert data["total"] >= 12


# ---------- Auth ----------
class TestAuth:
    def test_register_unique(self):
        email = f"test_{uuid.uuid4().hex[:8]}@shopflow.com"
        r = requests.post(f"{API}/auth/register", json={"email": email, "password": "Pass@1234", "name": "Test"}, timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["user"]["email"] == email
        assert body["user"]["role"] == "user"
        assert isinstance(body.get("access_token"), str) and len(body["access_token"]) > 10
        # httpOnly cookie set
        assert "access_token" in r.cookies

    def test_register_duplicate(self):
        r = requests.post(f"{API}/auth/register", json={"email": ADMIN_EMAIL, "password": "Pass@1234", "name": "X"}, timeout=15)
        assert r.status_code == 400

    def test_login_admin(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body["user"]["role"] == "admin"
        assert body["user"]["email"] == ADMIN_EMAIL

    def test_login_user(self):
        r = requests.post(f"{API}/auth/login", json={"email": USER_EMAIL, "password": USER_PASSWORD}, timeout=15)
        assert r.status_code == 200
        assert r.json()["user"]["email"] == USER_EMAIL

    def test_login_invalid(self):
        r = requests.post(f"{API}/auth/login", json={"email": "nope@x.com", "password": "wrong"}, timeout=15)
        assert r.status_code == 401

    def test_me(self, user_session):
        r = user_session.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 200
        assert r.json()["email"] == USER_EMAIL


# ---------- Products Filtering ----------
class TestProducts:
    def test_filter_category_home(self):
        r = requests.get(f"{API}/products", params={"category": "Home"}, timeout=15)
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) > 0
        assert all(p["category"] == "Home" for p in items)

    def test_search_q_vase(self):
        r = requests.get(f"{API}/products", params={"q": "vase"}, timeout=15)
        assert r.status_code == 200
        items = r.json()["items"]
        assert any("vase" in p["name"].lower() for p in items)

    def test_sort_price_asc(self):
        r = requests.get(f"{API}/products", params={"sort": "price_asc"}, timeout=15)
        assert r.status_code == 200
        prices = [p["price"] for p in r.json()["items"]]
        assert prices == sorted(prices)

    def test_featured(self):
        r = requests.get(f"{API}/products", params={"featured": "true"}, timeout=15)
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) > 0
        assert all(p.get("featured") is True for p in items)


# ---------- Cart Flow ----------
class TestCart:
    def test_cart_flow(self, user_session):
        # Get a product
        prods = requests.get(f"{API}/products", timeout=15).json()["items"]
        pid = prods[0]["id"]
        price = float(prods[0]["price"])

        # Ensure cart empty start: remove first
        user_session.delete(f"{API}/cart/items/{pid}", timeout=15)

        # Initial cart
        r = user_session.get(f"{API}/cart", timeout=15)
        assert r.status_code == 200
        # Add
        r = user_session.post(f"{API}/cart/items", json={"product_id": pid, "quantity": 2}, timeout=15)
        assert r.status_code == 200
        cart = r.json()
        assert any(i["product_id"] == pid and i["quantity"] == 2 for i in cart["items"])
        # Subtotal check
        expected_sub = round(price * 2, 2)
        assert abs(cart["subtotal"] - expected_sub) < 0.01
        expected_tax = round(expected_sub * 0.08, 2)
        assert abs(cart["tax"] - expected_tax) < 0.01

        # Update qty
        r = user_session.put(f"{API}/cart/items/{pid}", json={"product_id": pid, "quantity": 3}, timeout=15)
        assert r.status_code == 200
        item = next(i for i in r.json()["items"] if i["product_id"] == pid)
        assert item["quantity"] == 3

        # Delete
        r = user_session.delete(f"{API}/cart/items/{pid}", timeout=15)
        assert r.status_code == 200
        assert not any(i["product_id"] == pid for i in r.json()["items"])


# ---------- Wishlist ----------
class TestWishlist:
    def test_wishlist_flow(self, user_session):
        prods = requests.get(f"{API}/products", timeout=15).json()["items"]
        pid = prods[1]["id"]
        # Add
        r = user_session.post(f"{API}/wishlist", json={"product_id": pid}, timeout=15)
        assert r.status_code == 200
        assert any(i["id"] == pid for i in r.json()["items"])
        # Get
        r = user_session.get(f"{API}/wishlist", timeout=15)
        assert r.status_code == 200
        # Delete
        r = user_session.delete(f"{API}/wishlist/{pid}", timeout=15)
        assert r.status_code == 200
        assert not any(i["id"] == pid for i in r.json()["items"])


# ---------- Checkout & Orders ----------
class TestCheckout:
    def test_checkout_flow(self, user_session):
        prods = requests.get(f"{API}/products", timeout=15).json()["items"]
        pid = prods[2]["id"]
        user_session.post(f"{API}/cart/items", json={"product_id": pid, "quantity": 1}, timeout=15)
        payload = {
            "full_name": "Test User", "email": USER_EMAIL,
            "address_line1": "1 Test St", "city": "Testville", "state": "TS",
            "postal_code": "12345", "country": "US", "phone": "555-1234",
            "payment_method": "card",
        }
        r = user_session.post(f"{API}/checkout", json=payload, timeout=20)
        assert r.status_code == 200, r.text
        order = r.json()
        assert order["tracking_code"].startswith("TRK")
        assert order["total"] > 0
        order_id = order["id"]

        # Cart cleared
        r = user_session.get(f"{API}/cart", timeout=15)
        assert r.json()["items"] == []

        # Orders list
        r = user_session.get(f"{API}/orders", timeout=15)
        assert r.status_code == 200
        assert any(o["id"] == order_id for o in r.json())

        # Order detail
        r = user_session.get(f"{API}/orders/{order_id}", timeout=15)
        assert r.status_code == 200
        assert r.json()["id"] == order_id


# ---------- Reviews ----------
class TestReviews:
    def test_create_and_list_review(self, user_session):
        prods = requests.get(f"{API}/products", timeout=15).json()["items"]
        pid = prods[3]["id"]
        r = user_session.post(f"{API}/reviews", json={"product_id": pid, "rating": 5, "title": "Great", "comment": "Loved it"}, timeout=15)
        assert r.status_code == 200
        r = requests.get(f"{API}/products/{pid}/reviews", timeout=15)
        assert r.status_code == 200
        assert len(r.json()) >= 1


# ---------- Admin Guards & Stats ----------
class TestAdmin:
    def test_stats_forbidden_for_user(self, user_session):
        r = user_session.get(f"{API}/admin/stats", timeout=15)
        assert r.status_code == 403

    def test_stats_admin(self, admin_session):
        r = admin_session.get(f"{API}/admin/stats", timeout=15)
        assert r.status_code == 200
        body = r.json()
        for k in ("total_users", "total_products", "total_orders", "revenue", "revenue_series", "categories", "recent_orders"):
            assert k in body

    def test_admin_orders_and_status_update(self, admin_session):
        r = admin_session.get(f"{API}/admin/orders", timeout=15)
        assert r.status_code == 200
        orders = r.json()
        if orders:
            oid = orders[0]["id"]
            r = admin_session.put(f"{API}/admin/orders/{oid}/status", params={"status": "shipped"}, timeout=15)
            assert r.status_code == 200

    def test_admin_product_crud(self, admin_session, user_session):
        # user blocked from create
        r = user_session.post(f"{API}/products", json={"name": "x", "price": 1, "category": "Home"}, timeout=15)
        assert r.status_code == 403
        # admin create
        payload = {"name": "TEST_AdminProduct", "description": "test", "price": 9.99, "category": "Home", "images": [], "stock": 5, "featured": False}
        r = admin_session.post(f"{API}/products", json=payload, timeout=15)
        assert r.status_code == 200
        pid = r.json()["id"]
        # update
        payload["price"] = 19.99
        r = admin_session.put(f"{API}/products/{pid}", json=payload, timeout=15)
        assert r.status_code == 200
        assert r.json()["price"] == 19.99
        # delete
        r = admin_session.delete(f"{API}/products/{pid}", timeout=15)
        assert r.status_code == 200

    def test_admin_category_guard(self, user_session):
        r = user_session.post(f"{API}/categories", json={"name": "X", "slug": "x"}, timeout=15)
        assert r.status_code == 403
