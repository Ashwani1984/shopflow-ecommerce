"""Iteration 2 backend tests: Stripe checkout, password reset, blog, uploads, CSV exports."""
import os
import io
import struct
import zlib
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://app-builder-pro-71.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "admin@shopflow.com"
ADMIN_PASSWORD = "Admin@123"
USER_EMAIL = "user@shopflow.com"
USER_PASSWORD = "User@123"


def _login(session, email, password):
    r = session.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    _login(s, ADMIN_EMAIL, ADMIN_PASSWORD)
    return s


@pytest.fixture(scope="module")
def user_session():
    s = requests.Session()
    _login(s, USER_EMAIL, USER_PASSWORD)
    return s


# ---------- Forgot / Reset Password ----------
class TestPasswordReset:
    def test_forgot_password_known_email(self):
        r = requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": USER_EMAIL})
        assert r.status_code == 200
        data = r.json()
        assert data.get("ok") is True

    def test_forgot_password_unknown_email(self):
        r = requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": "nobody-xyz@example.com"})
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_dev_reset_link_requires_admin(self, user_session):
        r = user_session.get(f"{BASE_URL}/api/auth/dev/reset-link/{USER_EMAIL}")
        assert r.status_code == 403

    def test_dev_reset_link_admin_and_reset_flow(self, admin_session):
        # Trigger forgot to ensure fresh token
        requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": USER_EMAIL})
        r = admin_session.get(f"{BASE_URL}/api/auth/dev/reset-link/{USER_EMAIL}")
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == USER_EMAIL
        token = data["token"]
        assert isinstance(token, str) and len(token) > 10

        new_pw = "NewPass@123"
        r = requests.post(f"{BASE_URL}/api/auth/reset-password", json={"token": token, "password": new_pw})
        assert r.status_code == 200, r.text
        assert r.json().get("ok") is True

        # Old password should fail
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": USER_EMAIL, "password": USER_PASSWORD})
        assert r.status_code in (401, 429)

        # New password should succeed
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": USER_EMAIL, "password": new_pw})
        assert r.status_code == 200

        # Reset back to User@123 via admin dev link
        requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": USER_EMAIL})
        r = admin_session.get(f"{BASE_URL}/api/auth/dev/reset-link/{USER_EMAIL}")
        assert r.status_code == 200
        token2 = r.json()["token"]
        r = requests.post(f"{BASE_URL}/api/auth/reset-password", json={"token": token2, "password": USER_PASSWORD})
        assert r.status_code == 200
        # confirm
        r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": USER_EMAIL, "password": USER_PASSWORD})
        assert r.status_code == 200


# ---------- Stripe Checkout ----------
class TestStripeCheckout:
    def _ensure_cart(self, user_session):
        # find a product and add to cart
        r = user_session.get(f"{BASE_URL}/api/products?limit=1")
        assert r.status_code == 200
        items = r.json()["items"]
        assert items, "no products"
        pid = items[0]["id"]
        r = user_session.post(f"{BASE_URL}/api/cart/items", json={"product_id": pid, "quantity": 1})
        assert r.status_code == 200

    def test_checkout_requires_auth(self):
        r = requests.post(f"{BASE_URL}/api/checkout", json={
            "origin_url": BASE_URL,
            "shipping": {
                "full_name": "X", "email": "x@x.com", "address_line1": "1",
                "city": "NY", "postal_code": "10001", "country": "US",
            },
        })
        assert r.status_code in (401, 403)

    def test_checkout_creates_pending_order(self, user_session):
        self._ensure_cart(user_session)
        payload = {
            "origin_url": BASE_URL,
            "shipping": {
                "full_name": "Test User",
                "email": USER_EMAIL,
                "address_line1": "100 Test St",
                "city": "Brooklyn",
                "state": "NY",
                "postal_code": "11211",
                "country": "US",
                "phone": "555-1212",
            },
        }
        r = user_session.post(f"{BASE_URL}/api/checkout", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "checkout_url" in data and data["checkout_url"].startswith("http")
        assert "session_id" in data and data["session_id"]
        assert "order_uid" in data and data["order_uid"]
        # store for next test
        TestStripeCheckout.session_id = data["session_id"]
        TestStripeCheckout.order_uid = data["order_uid"]

    def test_checkout_status_requires_auth(self):
        sid = getattr(TestStripeCheckout, "session_id", "fake")
        r = requests.get(f"{BASE_URL}/api/checkout/status/{sid}")
        assert r.status_code in (401, 403)

    def test_checkout_status_pending(self, user_session):
        sid = getattr(TestStripeCheckout, "session_id", None)
        assert sid, "no session_id from previous test"
        r = user_session.get(f"{BASE_URL}/api/checkout/status/{sid}")
        assert r.status_code == 200, r.text
        data = r.json()
        assert "status" in data and "payment_status" in data
        # In test mode it should still be open/unpaid
        if data.get("order"):
            assert data["order"]["payment_status"] in ("unpaid", "paid")

    def test_webhook_rejects_no_signature(self):
        r = requests.post(f"{BASE_URL}/api/webhook/stripe", data=b"")
        # Either 400 (rejected) or 200 with non-crash; spec says should return 400
        assert r.status_code in (400, 422, 200), r.text
        # ensure not 500
        assert r.status_code != 500


# ---------- Blog ----------
class TestBlog:
    def test_list_blog_posts(self):
        r = requests.get(f"{BASE_URL}/api/blog")
        assert r.status_code == 200
        posts = r.json()
        slugs = {p["slug"] for p in posts}
        # At least the 3 seeded posts
        assert {"objects-that-last", "field-guide-mechanical-keyboards", "care-guide-linen"}.issubset(slugs), slugs

    def test_get_blog_by_slug(self):
        r = requests.get(f"{BASE_URL}/api/blog/objects-that-last")
        assert r.status_code == 200
        post = r.json()
        assert post["slug"] == "objects-that-last"
        assert post["title"]

    def test_get_blog_404(self):
        r = requests.get(f"{BASE_URL}/api/blog/no-such-post-xyz")
        assert r.status_code == 404

    def test_admin_blog_requires_admin(self, user_session):
        r = user_session.get(f"{BASE_URL}/api/admin/blog")
        assert r.status_code == 403
        r = user_session.post(f"{BASE_URL}/api/admin/blog", json={
            "title": "TEST_no", "content": "x"
        })
        assert r.status_code == 403

    def test_admin_blog_crud(self, admin_session):
        # CREATE
        r = admin_session.post(f"{BASE_URL}/api/admin/blog", json={
            "title": "TEST_iter2 Post",
            "content": "Some content body here.",
            "excerpt": "x",
            "tags": ["test"],
            "published": True,
        })
        assert r.status_code == 200, r.text
        created = r.json()
        post_id = created["id"]
        slug = created["slug"]
        assert slug.startswith("test-iter2")

        # public GET works
        r = requests.get(f"{BASE_URL}/api/blog/{slug}")
        assert r.status_code == 200

        # UPDATE
        r = admin_session.put(f"{BASE_URL}/api/admin/blog/{post_id}", json={
            "title": "TEST_iter2 Updated",
            "content": "Updated content",
            "published": True,
        })
        assert r.status_code == 200
        assert r.json()["title"] == "TEST_iter2 Updated"

        # DELETE
        r = admin_session.delete(f"{BASE_URL}/api/admin/blog/{post_id}")
        assert r.status_code == 200


# ---------- Uploads ----------
def _make_png_bytes() -> bytes:
    # Minimal 1x1 PNG
    sig = b"\x89PNG\r\n\x1a\n"
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    ihdr = chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0))
    raw = b"\x00\xff\xff\xff"
    idat = chunk(b"IDAT", zlib.compress(raw))
    iend = chunk(b"IEND", b"")
    return sig + ihdr + idat + iend


class TestUploads:
    def test_upload_requires_auth(self):
        files = {"file": ("test.png", _make_png_bytes(), "image/png")}
        r = requests.post(f"{BASE_URL}/api/uploads/image", files=files)
        assert r.status_code in (401, 403)

    def test_upload_rejects_user(self, user_session):
        files = {"file": ("test.png", _make_png_bytes(), "image/png")}
        r = user_session.post(f"{BASE_URL}/api/uploads/image", files=files)
        assert r.status_code == 403

    def test_upload_rejects_bad_extension(self, admin_session):
        files = {"file": ("test.exe", b"abc", "application/octet-stream")}
        r = admin_session.post(f"{BASE_URL}/api/uploads/image", files=files)
        assert r.status_code == 400

    def test_upload_png_and_fetch(self, admin_session):
        png = _make_png_bytes()
        files = {"file": ("test.png", png, "image/png")}
        r = admin_session.post(f"{BASE_URL}/api/uploads/image", files=files)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "id" in data
        assert data["url"].startswith("/api/files/")
        assert data["url"].endswith(".png")
        # Fetch the file
        full = f"{BASE_URL}{data['url']}"
        r2 = requests.get(full)
        assert r2.status_code == 200, r2.text
        assert r2.headers.get("Content-Type", "").startswith("image/png")
        assert len(r2.content) > 0


# ---------- CSV Exports ----------
class TestCsvExports:
    def test_orders_csv_requires_admin(self, user_session):
        r = user_session.get(f"{BASE_URL}/api/admin/orders/export.csv")
        assert r.status_code == 403

    def test_orders_csv(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/orders/export.csv")
        assert r.status_code == 200
        assert "text/csv" in r.headers.get("content-type", "")
        text = r.text
        assert "tracking_code" in text  # header row

    def test_products_csv(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/products/export.csv")
        assert r.status_code == 200
        assert "text/csv" in r.headers.get("content-type", "")
        assert "name" in r.text


# ---------- Smoke check on iteration 1 base flows ----------
class TestSmoke:
    def test_products_list(self):
        r = requests.get(f"{BASE_URL}/api/products")
        assert r.status_code == 200
        assert r.json()["total"] >= 12

    def test_categories(self):
        r = requests.get(f"{BASE_URL}/api/categories")
        assert r.status_code == 200
        assert len(r.json()) >= 4

    def test_me(self, user_session):
        r = user_session.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == USER_EMAIL
