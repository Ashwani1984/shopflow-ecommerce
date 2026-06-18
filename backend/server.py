from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import io
import csv
import logging
import uuid
import secrets
import requests
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Annotated

import bcrypt
import jwt
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, Query, UploadFile, File, Header
from fastapi.responses import JSONResponse, StreamingResponse
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, EmailStr, BeforeValidator
from starlette.middleware.cors import CORSMiddleware
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout,
    CheckoutSessionRequest,
    CheckoutStatusResponse,
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ---------- DB ----------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_ALGORITHM = "HS256"


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


# ---------- Helpers ----------
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": now_utc() + timedelta(minutes=60),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": now_utc() + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    response.set_cookie("access_token", access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie("refresh_token", refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")


def public_user(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "email": doc["email"],
        "name": doc.get("name", ""),
        "role": doc.get("role", "user"),
        "created_at": doc.get("created_at"),
    }


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") not in ("admin", "superadmin", "manager"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ---------- Schemas ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1, max_length=80)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ProductIn(BaseModel):
    name: str
    description: str = ""
    price: float = Field(ge=0)
    compare_at_price: Optional[float] = None
    category: str
    images: List[str] = []
    stock: int = Field(default=0, ge=0)
    featured: bool = False
    rating: float = 0.0
    review_count: int = 0


class CategoryIn(BaseModel):
    name: str
    slug: str
    description: str = ""
    image: Optional[str] = None


class CartItemIn(BaseModel):
    product_id: str
    quantity: int = Field(ge=1)


class WishlistItemIn(BaseModel):
    product_id: str


class CheckoutIn(BaseModel):
    full_name: str
    email: EmailStr
    address_line1: str
    address_line2: str = ""
    city: str
    state: str = ""
    postal_code: str
    country: str
    phone: str = ""
    payment_method: str = "card"


class ReviewIn(BaseModel):
    product_id: str
    rating: int = Field(ge=1, le=5)
    title: str = ""
    comment: str = ""


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str
    password: str = Field(min_length=6)


class CheckoutIntentIn(BaseModel):
    origin_url: str
    shipping: CheckoutIn


class BlogPostIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    slug: Optional[str] = None
    excerpt: str = ""
    content: str
    cover_image: Optional[str] = None
    tags: List[str] = []
    published: bool = True


# ---------- Serialization ----------
def serialize_doc(doc: dict) -> dict:
    if not doc:
        return doc
    d = dict(doc)
    if "_id" in d:
        d["id"] = str(d.pop("_id"))
    return d


def serialize_product(doc: dict) -> dict:
    p = serialize_doc(doc)
    return p


# ---------- App ----------
app = FastAPI(title="ShopFlow API")
api = APIRouter(prefix="/api")


# ---------- Auth Routes ----------
@api.post("/auth/register")
async def register(payload: RegisterIn, response: Response):
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_doc = {
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": payload.name.strip(),
        "role": "user",
        "created_at": iso(now_utc()),
    }
    res = await db.users.insert_one(user_doc)
    user_id = str(res.inserted_id)
    access = create_access_token(user_id, email, "user")
    refresh = create_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    user_doc["_id"] = res.inserted_id
    return {"user": public_user(user_doc), "access_token": access}


@api.post("/auth/login")
async def login(payload: LoginIn, request: Request, response: Response):
    email = payload.email.lower().strip()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"

    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("locked_until") and datetime.fromisoformat(attempt["locked_until"]) > now_utc():
        raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        count = (attempt.get("count", 0) if attempt else 0) + 1
        update = {"identifier": identifier, "count": count, "updated_at": iso(now_utc())}
        if count >= 5:
            update["locked_until"] = iso(now_utc() + timedelta(minutes=15))
            update["count"] = 0
        await db.login_attempts.update_one({"identifier": identifier}, {"$set": update}, upsert=True)
        raise HTTPException(status_code=401, detail="Invalid email or password")

    await db.login_attempts.delete_one({"identifier": identifier})
    user_id = str(user["_id"])
    access = create_access_token(user_id, email, user.get("role", "user"))
    refresh = create_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    return {"user": public_user(user), "access_token": access}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return public_user(user)


@api.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        access = create_access_token(str(user["_id"]), user["email"], user.get("role", "user"))
        response.set_cookie("access_token", access, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
        return {"access_token": access}
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")


@api.post("/auth/forgot-password")
async def forgot_password(payload: ForgotPasswordIn):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    # Always respond 200 to avoid email enumeration
    if user:
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": token,
            "user_id": str(user["_id"]),
            "email": email,
            "expires_at": iso(now_utc() + timedelta(hours=1)),
            "used": False,
            "created_at": iso(now_utc()),
        })
        # No email provider configured — log link to console for the demo
        logger.info("[PASSWORD RESET] %s → token=%s", email, token)
    return {"ok": True, "message": "If that email exists, a reset link has been sent."}


@api.post("/auth/reset-password")
async def reset_password(payload: ResetPasswordIn):
    rec = await db.password_reset_tokens.find_one({"token": payload.token, "used": False})
    if not rec:
        raise HTTPException(400, "Invalid or expired token")
    if datetime.fromisoformat(rec["expires_at"]) < now_utc():
        raise HTTPException(400, "Token expired")
    await db.users.update_one(
        {"_id": ObjectId(rec["user_id"])},
        {"$set": {"password_hash": hash_password(payload.password)}},
    )
    await db.password_reset_tokens.update_one({"token": payload.token}, {"$set": {"used": True, "used_at": iso(now_utc())}})
    return {"ok": True}


@api.get("/auth/dev/reset-link/{email}")
async def dev_reset_link(email: str, _: dict = Depends(require_admin)):
    """Admin-only helper to retrieve the latest unused reset token (since email is disabled in demo)."""
    rec = await db.password_reset_tokens.find_one(
        {"email": email.lower().strip(), "used": False}, sort=[("_id", -1)]
    )
    if not rec:
        raise HTTPException(404, "No pending reset for this email")
    return {"email": rec["email"], "token": rec["token"], "expires_at": rec["expires_at"]}


# ---------- Categories ----------
@api.get("/categories")
async def list_categories():
    docs = await db.categories.find({}).to_list(200)
    return [serialize_doc(d) for d in docs]


@api.post("/categories")
async def create_category(payload: CategoryIn, _: dict = Depends(require_admin)):
    doc = payload.model_dump()
    doc["created_at"] = iso(now_utc())
    res = await db.categories.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_doc(doc)


@api.delete("/categories/{cat_id}")
async def delete_category(cat_id: str, _: dict = Depends(require_admin)):
    await db.categories.delete_one({"_id": ObjectId(cat_id)})
    return {"ok": True}


# ---------- Products ----------
@api.get("/products")
async def list_products(
    q: Optional[str] = None,
    category: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    featured: Optional[bool] = None,
    sort: str = "newest",
    limit: int = Query(48, ge=1, le=100),
    skip: int = Query(0, ge=0),
):
    query: dict = {}
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    if category:
        query["category"] = category
    if min_price is not None or max_price is not None:
        rng: dict = {}
        if min_price is not None:
            rng["$gte"] = min_price
        if max_price is not None:
            rng["$lte"] = max_price
        query["price"] = rng
    if featured is not None:
        query["featured"] = featured

    sort_spec = [("_id", -1)]
    if sort == "price_asc":
        sort_spec = [("price", 1)]
    elif sort == "price_desc":
        sort_spec = [("price", -1)]
    elif sort == "rating":
        sort_spec = [("rating", -1)]

    cursor = db.products.find(query).sort(sort_spec).skip(skip).limit(limit)
    docs = await cursor.to_list(limit)
    total = await db.products.count_documents(query)
    return {"items": [serialize_product(d) for d in docs], "total": total}


@api.get("/products/{product_id}")
async def get_product(product_id: str):
    doc = await db.products.find_one({"_id": ObjectId(product_id)})
    if not doc:
        raise HTTPException(404, "Product not found")
    return serialize_product(doc)


@api.post("/products")
async def create_product(payload: ProductIn, _: dict = Depends(require_admin)):
    doc = payload.model_dump()
    doc["created_at"] = iso(now_utc())
    res = await db.products.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_product(doc)


@api.put("/products/{product_id}")
async def update_product(product_id: str, payload: ProductIn, _: dict = Depends(require_admin)):
    update = payload.model_dump()
    await db.products.update_one({"_id": ObjectId(product_id)}, {"$set": update})
    doc = await db.products.find_one({"_id": ObjectId(product_id)})
    return serialize_product(doc)


@api.delete("/products/{product_id}")
async def delete_product(product_id: str, _: dict = Depends(require_admin)):
    await db.products.delete_one({"_id": ObjectId(product_id)})
    return {"ok": True}


# ---------- Cart ----------
async def _hydrate_cart(user_id: str):
    cart = await db.carts.find_one({"user_id": user_id}) or {"user_id": user_id, "items": []}
    items_out = []
    subtotal = 0.0
    for item in cart.get("items", []):
        prod = await db.products.find_one({"_id": ObjectId(item["product_id"])})
        if not prod:
            continue
        price = float(prod["price"])
        line = price * int(item["quantity"])
        subtotal += line
        items_out.append({
            "product_id": str(prod["_id"]),
            "quantity": int(item["quantity"]),
            "name": prod["name"],
            "price": price,
            "image": (prod.get("images") or [None])[0],
            "line_total": line,
        })
    tax = round(subtotal * 0.08, 2)
    shipping = 0.0 if subtotal == 0 or subtotal > 999 else 99.0
    total = round(subtotal + tax + shipping, 2)
    return {"items": items_out, "subtotal": round(subtotal, 2), "tax": tax, "shipping": shipping, "total": total}


@api.get("/cart")
async def get_cart(user: dict = Depends(get_current_user)):
    return await _hydrate_cart(str(user["_id"]))


@api.post("/cart/items")
async def add_to_cart(payload: CartItemIn, user: dict = Depends(get_current_user)):
    prod = await db.products.find_one({"_id": ObjectId(payload.product_id)})
    if not prod:
        raise HTTPException(404, "Product not found")
    user_id = str(user["_id"])
    cart = await db.carts.find_one({"user_id": user_id})
    if not cart:
        await db.carts.insert_one({"user_id": user_id, "items": [{"product_id": payload.product_id, "quantity": payload.quantity}]})
    else:
        items = cart.get("items", [])
        found = False
        for it in items:
            if it["product_id"] == payload.product_id:
                it["quantity"] = int(it["quantity"]) + payload.quantity
                found = True
                break
        if not found:
            items.append({"product_id": payload.product_id, "quantity": payload.quantity})
        await db.carts.update_one({"user_id": user_id}, {"$set": {"items": items}})
    return await _hydrate_cart(user_id)


@api.put("/cart/items/{product_id}")
async def update_cart_item(product_id: str, payload: CartItemIn, user: dict = Depends(get_current_user)):
    user_id = str(user["_id"])
    cart = await db.carts.find_one({"user_id": user_id}) or {"items": []}
    items = cart.get("items", [])
    if payload.quantity <= 0:
        items = [it for it in items if it["product_id"] != product_id]
    else:
        found = False
        for it in items:
            if it["product_id"] == product_id:
                it["quantity"] = payload.quantity
                found = True
                break
        if not found:
            items.append({"product_id": product_id, "quantity": payload.quantity})
    await db.carts.update_one({"user_id": user_id}, {"$set": {"items": items}}, upsert=True)
    return await _hydrate_cart(user_id)


@api.delete("/cart/items/{product_id}")
async def remove_cart_item(product_id: str, user: dict = Depends(get_current_user)):
    user_id = str(user["_id"])
    cart = await db.carts.find_one({"user_id": user_id}) or {"items": []}
    items = [it for it in cart.get("items", []) if it["product_id"] != product_id]
    await db.carts.update_one({"user_id": user_id}, {"$set": {"items": items}}, upsert=True)
    return await _hydrate_cart(user_id)


# ---------- Wishlist ----------
@api.get("/wishlist")
async def get_wishlist(user: dict = Depends(get_current_user)):
    user_id = str(user["_id"])
    wl = await db.wishlists.find_one({"user_id": user_id}) or {"product_ids": []}
    items = []
    for pid in wl.get("product_ids", []):
        prod = await db.products.find_one({"_id": ObjectId(pid)})
        if prod:
            items.append(serialize_product(prod))
    return {"items": items}


@api.post("/wishlist")
async def add_wishlist(payload: WishlistItemIn, user: dict = Depends(get_current_user)):
    user_id = str(user["_id"])
    await db.wishlists.update_one(
        {"user_id": user_id},
        {"$addToSet": {"product_ids": payload.product_id}},
        upsert=True,
    )
    return await get_wishlist(user)


@api.delete("/wishlist/{product_id}")
async def remove_wishlist(product_id: str, user: dict = Depends(get_current_user)):
    user_id = str(user["_id"])
    await db.wishlists.update_one({"user_id": user_id}, {"$pull": {"product_ids": product_id}})
    return await get_wishlist(user)


# ---------- Orders & Stripe Checkout ----------
def _get_stripe_checkout(request: Request) -> StripeCheckout:
    api_key = os.environ["STRIPE_API_KEY"]
    # Webhook URL using request base URL (which honours ingress)
    base = str(request.base_url).rstrip("/")
    webhook_url = f"{base}/api/webhook/stripe"
    return StripeCheckout(api_key=api_key, webhook_url=webhook_url)


@api.post("/checkout")
async def checkout(payload: CheckoutIntentIn, request: Request, user: dict = Depends(get_current_user)):
    """Create a pending order + Stripe checkout session. Frontend will redirect to session.url."""
    user_id = str(user["_id"])
    cart = await _hydrate_cart(user_id)
    if not cart["items"]:
        raise HTTPException(400, "Cart is empty")

    # Create pending order (server-authoritative totals)
    order_id = str(uuid.uuid4())
    order_doc = {
        "_id": ObjectId(),
        "order_uid": order_id,
        "user_id": user_id,
        "user_email": user["email"],
        "items": cart["items"],
        "subtotal": cart["subtotal"],
        "tax": cart["tax"],
        "shipping": cart["shipping"],
        "total": cart["total"],
        "shipping_address": payload.shipping.model_dump(),
        "payment_method": "stripe",
        "status": "pending_payment",
        "payment_status": "unpaid",
        "tracking_code": "TRK" + secrets.token_hex(5).upper(),
        "created_at": iso(now_utc()),
        "updated_at": iso(now_utc()),
    }
    await db.orders.insert_one(order_doc)

    # Create Stripe checkout session — amount taken from server cart, never from frontend
    origin = payload.origin_url.rstrip("/")
    success_url = f"{origin}/orders/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/checkout?cancelled=1"

    stripe_checkout = _get_stripe_checkout(request)
    session_req = CheckoutSessionRequest(
        amount=float(cart["total"]),
        currency="inr",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "order_uid": order_id,
            "user_id": user_id,
            "user_email": user["email"],
        },
    )
    session = await stripe_checkout.create_checkout_session(session_req)

    # Record payment transaction
    txn_doc = {
        "session_id": session.session_id,
        "order_uid": order_id,
        "user_id": user_id,
        "user_email": user["email"],
        "amount": float(cart["total"]),
        "currency": "inr",
        "payment_status": "initiated",
        "status": "open",
        "metadata": {"order_uid": order_id, "user_id": user_id},
        "created_at": iso(now_utc()),
        "updated_at": iso(now_utc()),
    }
    await db.payment_transactions.insert_one(txn_doc)

    # Link session_id back to the order
    await db.orders.update_one(
        {"order_uid": order_id},
        {"$set": {"stripe_session_id": session.session_id, "updated_at": iso(now_utc())}},
    )

    return {"checkout_url": session.url, "session_id": session.session_id, "order_uid": order_id}


@api.get("/checkout/status/{session_id}")
async def checkout_status(session_id: str, request: Request, user: dict = Depends(get_current_user)):
    """Poll Stripe for status and idempotently finalise the order."""
    stripe_checkout = _get_stripe_checkout(request)
    status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)

    txn = await db.payment_transactions.find_one({"session_id": session_id})
    if not txn:
        raise HTTPException(404, "Transaction not found")

    # Update transaction state
    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {"$set": {
            "status": status.status,
            "payment_status": status.payment_status,
            "amount_total": status.amount_total,
            "updated_at": iso(now_utc()),
        }},
    )

    order_uid = txn.get("order_uid") or status.metadata.get("order_uid")
    order = await db.orders.find_one({"order_uid": order_uid}) if order_uid else None

    # Idempotent finalisation
    if order and status.payment_status == "paid" and order.get("payment_status") != "paid":
        await db.orders.update_one(
            {"order_uid": order_uid},
            {"$set": {
                "status": "processing",
                "payment_status": "paid",
                "paid_at": iso(now_utc()),
                "updated_at": iso(now_utc()),
            }},
        )
        # Clear cart on success
        if order.get("user_id"):
            await db.carts.update_one({"user_id": order["user_id"]}, {"$set": {"items": []}})
        order = await db.orders.find_one({"order_uid": order_uid})

    return {
        "session_id": session_id,
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency,
        "order": serialize_doc(order) if order else None,
    }


@api.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    stripe_checkout = _get_stripe_checkout(request)
    try:
        event = await stripe_checkout.handle_webhook(body, signature)
    except Exception as e:
        logger.warning("Stripe webhook handle error: %s", e)
        raise HTTPException(400, "Invalid webhook")

    session_id = getattr(event, "session_id", None)
    payment_status = getattr(event, "payment_status", None)
    metadata = getattr(event, "metadata", {}) or {}

    if session_id:
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {
                "webhook_event": getattr(event, "event_type", None),
                "payment_status": payment_status,
                "updated_at": iso(now_utc()),
            }},
        )
        order_uid = metadata.get("order_uid")
        if order_uid and payment_status == "paid":
            order = await db.orders.find_one({"order_uid": order_uid})
            if order and order.get("payment_status") != "paid":
                await db.orders.update_one(
                    {"order_uid": order_uid},
                    {"$set": {
                        "status": "processing",
                        "payment_status": "paid",
                        "paid_at": iso(now_utc()),
                        "updated_at": iso(now_utc()),
                    }},
                )
                if order.get("user_id"):
                    await db.carts.update_one({"user_id": order["user_id"]}, {"$set": {"items": []}})
    return {"received": True}



@api.get("/orders")
async def my_orders(user: dict = Depends(get_current_user)):
    docs = await db.orders.find({"user_id": str(user["_id"])}).sort([("_id", -1)]).to_list(100)
    return [serialize_doc(d) for d in docs]


@api.get("/orders/{order_id}")
async def get_order(order_id: str, user: dict = Depends(get_current_user)):
    doc = await db.orders.find_one({"_id": ObjectId(order_id)})
    if not doc:
        raise HTTPException(404, "Order not found")
    if doc["user_id"] != str(user["_id"]) and user.get("role") not in ("admin", "superadmin", "manager"):
        raise HTTPException(403, "Forbidden")
    return serialize_doc(doc)


# ---------- Reviews ----------
@api.get("/products/{product_id}/reviews")
async def list_reviews(product_id: str):
    docs = await db.reviews.find({"product_id": product_id}).sort([("_id", -1)]).to_list(200)
    return [serialize_doc(d) for d in docs]


@api.post("/reviews")
async def create_review(payload: ReviewIn, user: dict = Depends(get_current_user)):
    doc = payload.model_dump()
    doc["user_id"] = str(user["_id"])
    doc["user_name"] = user.get("name", "Customer")
    doc["created_at"] = iso(now_utc())
    res = await db.reviews.insert_one(doc)
    # update product aggregate rating
    pipeline = [
        {"$match": {"product_id": payload.product_id}},
        {"$group": {"_id": "$product_id", "avg": {"$avg": "$rating"}, "count": {"$sum": 1}}},
    ]
    agg = await db.reviews.aggregate(pipeline).to_list(1)
    if agg:
        await db.products.update_one(
            {"_id": ObjectId(payload.product_id)},
            {"$set": {"rating": round(agg[0]["avg"], 2), "review_count": agg[0]["count"]}},
        )
    doc["_id"] = res.inserted_id
    return serialize_doc(doc)


# ---------- Admin ----------
@api.get("/admin/stats")
async def admin_stats(_: dict = Depends(require_admin)):
    total_users = await db.users.count_documents({})
    total_products = await db.products.count_documents({})
    total_orders = await db.orders.count_documents({})
    orders = await db.orders.find({}, {"total": 1, "created_at": 1, "status": 1}).to_list(1000)
    revenue = sum(float(o.get("total", 0)) for o in orders)

    # Revenue by day (last 14 days)
    today = now_utc().date()
    buckets = {}
    for i in range(13, -1, -1):
        d = today - timedelta(days=i)
        buckets[d.isoformat()] = 0.0
    for o in orders:
        try:
            d = datetime.fromisoformat(o["created_at"]).date().isoformat()
            if d in buckets:
                buckets[d] += float(o.get("total", 0))
        except Exception:
            pass
    revenue_series = [{"date": k, "value": round(v, 2)} for k, v in buckets.items()]

    # Category breakdown
    cat_agg = await db.products.aggregate([
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]).to_list(20)
    categories = [{"name": c["_id"] or "Other", "count": c["count"]} for c in cat_agg]

    recent_orders = await db.orders.find({}).sort([("_id", -1)]).limit(5).to_list(5)
    return {
        "total_users": total_users,
        "total_products": total_products,
        "total_orders": total_orders,
        "revenue": round(revenue, 2),
        "revenue_series": revenue_series,
        "categories": categories,
        "recent_orders": [serialize_doc(o) for o in recent_orders],
    }


@api.get("/admin/orders")
async def admin_orders(_: dict = Depends(require_admin)):
    docs = await db.orders.find({}).sort([("_id", -1)]).to_list(200)
    return [serialize_doc(d) for d in docs]


@api.put("/admin/orders/{order_id}/status")
async def admin_update_order(order_id: str, status: str = Query(...), _: dict = Depends(require_admin)):
    if status not in ("processing", "shipped", "delivered", "cancelled"):
        raise HTTPException(400, "Invalid status")
    await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"status": status, "updated_at": iso(now_utc())}},
    )
    return {"ok": True}


@api.get("/admin/users")
async def admin_users(_: dict = Depends(require_admin)):
    docs = await db.users.find({}, {"password_hash": 0}).to_list(500)
    return [serialize_doc(d) for d in docs]


@api.get("/admin/orders/export.csv")
async def admin_export_orders_csv(_: dict = Depends(require_admin)):
    docs = await db.orders.find({}).sort([("_id", -1)]).to_list(5000)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "tracking_code", "user_email", "items_count", "subtotal", "tax",
        "shipping", "total", "status", "payment_status", "created_at",
    ])
    for o in docs:
        writer.writerow([
            o.get("tracking_code", ""),
            o.get("user_email", ""),
            len(o.get("items", [])),
            o.get("subtotal", 0),
            o.get("tax", 0),
            o.get("shipping", 0),
            o.get("total", 0),
            o.get("status", ""),
            o.get("payment_status", ""),
            o.get("created_at", ""),
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=orders-{now_utc().date().isoformat()}.csv"},
    )


@api.get("/admin/products/export.csv")
async def admin_export_products_csv(_: dict = Depends(require_admin)):
    docs = await db.products.find({}).to_list(5000)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["id", "name", "category", "price", "stock", "featured", "rating", "review_count"])
    for p in docs:
        writer.writerow([
            str(p["_id"]), p.get("name", ""), p.get("category", ""),
            p.get("price", 0), p.get("stock", 0), p.get("featured", False),
            p.get("rating", 0), p.get("review_count", 0),
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=products-{now_utc().date().isoformat()}.csv"},
    )


# ---------- Object Storage (Emergent) ----------
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
APP_NAME = os.environ.get("APP_NAME", "shopflow")
_storage_key: Optional[str] = None


def init_storage() -> Optional[str]:
    global _storage_key
    if _storage_key:
        return _storage_key
    em_key = os.environ.get("EMERGENT_LLM_KEY")
    if not em_key:
        logger.warning("EMERGENT_LLM_KEY not set — object storage disabled")
        return None
    try:
        resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": em_key}, timeout=30)
        resp.raise_for_status()
        _storage_key = resp.json().get("storage_key")
        logger.info("Object storage initialised")
        return _storage_key
    except Exception as e:
        logger.error("Storage init failed: %s", e)
        return None


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    if not key:
        raise HTTPException(500, "Object storage unavailable")
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120,
    )
    if resp.status_code == 403:
        # Re-init once on auth failure
        global _storage_key
        _storage_key = None
        key = init_storage()
        if not key:
            raise HTTPException(500, "Storage auth failed")
        resp = requests.put(
            f"{STORAGE_URL}/objects/{path}",
            headers={"X-Storage-Key": key, "Content-Type": content_type},
            data=data, timeout=120,
        )
    resp.raise_for_status()
    return resp.json()


def get_object(path: str) -> tuple[bytes, str]:
    key = init_storage()
    if not key:
        raise HTTPException(500, "Object storage unavailable")
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60,
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


MIME_BY_EXT = {
    "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
    "gif": "image/gif", "webp": "image/webp",
}


@api.post("/uploads/image")
async def upload_image(file: UploadFile = File(...), user: dict = Depends(require_admin)):
    """Admin-only image upload. Returns a public-style URL that can be embedded directly."""
    name = file.filename or "upload"
    ext = (name.rsplit(".", 1)[-1] if "." in name else "bin").lower()
    if ext not in MIME_BY_EXT:
        raise HTTPException(400, "Unsupported file type")
    content_type = MIME_BY_EXT[ext]
    file_id = str(uuid.uuid4())
    path = f"{APP_NAME}/uploads/{str(user['_id'])}/{file_id}.{ext}"
    data = await file.read()
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(400, "File too large (10MB max)")
    result = put_object(path, data, content_type)
    record = {
        "file_id": file_id,
        "storage_path": result["path"],
        "original_filename": name,
        "content_type": content_type,
        "size": result.get("size", len(data)),
        "user_id": str(user["_id"]),
        "is_deleted": False,
        "created_at": iso(now_utc()),
    }
    await db.files.insert_one(record)
    # Build the public-style URL pointing at our own /api/files endpoint
    return {"id": file_id, "url": f"/api/files/{file_id}.{ext}", "size": record["size"]}


@api.get("/files/{file_ref}")
async def serve_file(file_ref: str):
    """Public file streaming endpoint. file_ref = '{file_id}.{ext}'."""
    file_id = file_ref.split(".", 1)[0]
    record = await db.files.find_one({"file_id": file_id, "is_deleted": False})
    if not record:
        raise HTTPException(404, "File not found")
    data, content_type = get_object(record["storage_path"])
    return Response(
        content=data,
        media_type=record.get("content_type", content_type),
        headers={"Cache-Control": "public, max-age=86400"},
    )


# ---------- Blog ----------
def _slugify(text: str) -> str:
    s = "".join(c if c.isalnum() or c == "-" else "-" for c in text.lower().strip())
    while "--" in s:
        s = s.replace("--", "-")
    return s.strip("-")[:80] or secrets.token_hex(4)


@api.get("/blog")
async def list_blog_posts(limit: int = Query(50, ge=1, le=100)):
    docs = await db.blog_posts.find({"published": True}).sort([("_id", -1)]).limit(limit).to_list(limit)
    return [serialize_doc(d) for d in docs]


@api.get("/blog/{slug}")
async def get_blog_post(slug: str):
    doc = await db.blog_posts.find_one({"slug": slug, "published": True})
    if not doc:
        raise HTTPException(404, "Post not found")
    return serialize_doc(doc)


@api.get("/admin/blog")
async def admin_list_blog(_: dict = Depends(require_admin)):
    docs = await db.blog_posts.find({}).sort([("_id", -1)]).to_list(200)
    return [serialize_doc(d) for d in docs]


@api.post("/admin/blog")
async def admin_create_blog(payload: BlogPostIn, user: dict = Depends(require_admin)):
    doc = payload.model_dump()
    doc["slug"] = payload.slug or _slugify(payload.title)
    # ensure slug unique
    if await db.blog_posts.find_one({"slug": doc["slug"]}):
        doc["slug"] = f"{doc['slug']}-{secrets.token_hex(3)}"
    doc["author_name"] = user.get("name", "Admin")
    doc["created_at"] = iso(now_utc())
    doc["updated_at"] = doc["created_at"]
    res = await db.blog_posts.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_doc(doc)


@api.put("/admin/blog/{post_id}")
async def admin_update_blog(post_id: str, payload: BlogPostIn, _: dict = Depends(require_admin)):
    update = payload.model_dump()
    update["slug"] = payload.slug or _slugify(payload.title)
    update["updated_at"] = iso(now_utc())
    await db.blog_posts.update_one({"_id": ObjectId(post_id)}, {"$set": update})
    doc = await db.blog_posts.find_one({"_id": ObjectId(post_id)})
    return serialize_doc(doc)


@api.delete("/admin/blog/{post_id}")
async def admin_delete_blog(post_id: str, _: dict = Depends(require_admin)):
    await db.blog_posts.delete_one({"_id": ObjectId(post_id)})
    return {"ok": True}


# ---------- Seed ----------
SEED_CATEGORIES = [
    {"name": "Apparel", "slug": "apparel", "description": "Modern minimal clothing"},
    {"name": "Home", "slug": "home", "description": "Objects for everyday rituals"},
    {"name": "Tech", "slug": "tech", "description": "Precision tools and electronics"},
    {"name": "Accessories", "slug": "accessories", "description": "Refined essentials"},
]

SEED_PRODUCTS = [
    {
        "name": "Atelier Ceramic Vase",
        "description": "Hand-thrown matte ceramic vase with sculptural silhouette. Made by independent ceramicists in Portugal.",
        "price": 89.0,
        "compare_at_price": 110.0,
        "category": "Home",
        "images": [
            "https://images.unsplash.com/photo-1655657874630-2da5679ef515?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDR8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwcHJvZHVjdHxlbnwwfHx8fDE3ODE4MDM3NTJ8MA&ixlib=rb-4.1.0&q=85",
        ],
        "stock": 24,
        "featured": True,
        "rating": 4.7,
        "review_count": 32,
    },
    {
        "name": "Obsidian Storage Container",
        "description": "Architectural stoneware container with a removable cork lid. Minimal forms for contemporary kitchens.",
        "price": 64.0,
        "category": "Home",
        "images": [
            "https://images.unsplash.com/photo-1617214922084-5db8d3c3df5a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDR8MHwxfHNlYXJjaHwyfHxtb2Rlcm4lMjBtaW5pbWFsaXN0JTIwcHJvZHVjdHxlbnwwfHx8fDE3ODE4MDM3NTJ8MA&ixlib=rb-4.1.0&q=85",
        ],
        "stock": 18,
        "featured": True,
        "rating": 4.6,
        "review_count": 21,
    },
    {
        "name": "Studio Field Notebook",
        "description": "A5 hardcover notebook, 192 pages of 100gsm dot-grid paper. Lay-flat binding.",
        "price": 24.0,
        "category": "Accessories",
        "images": [
            "https://images.pexels.com/photos/14973938/pexels-photo-14973938.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        ],
        "stock": 120,
        "featured": True,
        "rating": 4.8,
        "review_count": 87,
    },
    {
        "name": "Linen Overshirt — Ink",
        "description": "Heavyweight 280gsm linen overshirt. Garment-washed for a relaxed, lived-in finish.",
        "price": 165.0,
        "compare_at_price": 195.0,
        "category": "Apparel",
        "images": [
            "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=940&q=80",
        ],
        "stock": 32,
        "featured": True,
        "rating": 4.5,
        "review_count": 48,
    },
    {
        "name": "Merino Crew — Charcoal",
        "description": "Featherweight 16.5 micron Australian merino wool. Naturally temperature regulating.",
        "price": 128.0,
        "category": "Apparel",
        "images": [
            "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=940&q=80",
        ],
        "stock": 45,
        "featured": False,
        "rating": 4.4,
        "review_count": 19,
    },
    {
        "name": "Precision Desk Lamp",
        "description": "Counter-weighted aluminum task lamp with stepless brightness and CRI 95 LED module.",
        "price": 245.0,
        "category": "Tech",
        "images": [
            "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=940&q=80",
        ],
        "stock": 14,
        "featured": True,
        "rating": 4.9,
        "review_count": 66,
    },
    {
        "name": "Mechanical Keyboard 65%",
        "description": "Aluminum chassis, hot-swappable switches, PBT keycaps. Built for serious typists.",
        "price": 189.0,
        "category": "Tech",
        "images": [
            "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=940&q=80",
        ],
        "stock": 22,
        "featured": False,
        "rating": 4.7,
        "review_count": 41,
    },
    {
        "name": "Canvas Field Tote",
        "description": "16oz waxed canvas tote with bridle leather handles. Made to last decades.",
        "price": 145.0,
        "category": "Accessories",
        "images": [
            "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=940&q=80",
        ],
        "stock": 38,
        "featured": False,
        "rating": 4.6,
        "review_count": 27,
    },
    {
        "name": "Stoneware Pour-Over Set",
        "description": "Single-origin coffee deserves single-origin tools. Includes dripper, server, and filters.",
        "price": 98.0,
        "category": "Home",
        "images": [
            "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=940&q=80",
        ],
        "stock": 26,
        "featured": False,
        "rating": 4.8,
        "review_count": 52,
    },
    {
        "name": "Leather Card Wallet",
        "description": "Vegetable-tanned full-grain leather, edge-painted. Fits 6 cards plus folded notes.",
        "price": 78.0,
        "category": "Accessories",
        "images": [
            "https://images.unsplash.com/photo-1559563458-527698bf5295?auto=format&fit=crop&w=940&q=80",
        ],
        "stock": 60,
        "featured": False,
        "rating": 4.5,
        "review_count": 33,
    },
    {
        "name": "Heritage Chambray Shirt",
        "description": "8oz Japanese chambray, double-needle felled seams, corozo nut buttons.",
        "price": 138.0,
        "category": "Apparel",
        "images": [
            "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=940&q=80",
        ],
        "stock": 41,
        "featured": False,
        "rating": 4.6,
        "review_count": 22,
    },
    {
        "name": "USB-C Hub — Graphite",
        "description": "7-in-1 hub with 4K HDMI, 100W passthrough, and gigabit ethernet. Aerospace-grade aluminum.",
        "price": 89.0,
        "category": "Tech",
        "images": [
            "https://images.unsplash.com/photo-1625948515291-69613efd103f?auto=format&fit=crop&w=940&q=80",
        ],
        "stock": 53,
        "featured": False,
        "rating": 4.3,
        "review_count": 14,
    },
]


async def seed_admin_and_data():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.products.create_index("name")
    await db.products.create_index("category")
    await db.orders.create_index("user_id")
    await db.login_attempts.create_index("identifier")

    # Admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@shopflow.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Store Admin",
            "role": "admin",
            "created_at": iso(now_utc()),
        })
        logger.info("Seeded admin user")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password), "role": "admin"}},
        )

    # Test user
    test_email = os.environ.get("TEST_USER_EMAIL", "user@shopflow.com")
    test_password = os.environ.get("TEST_USER_PASSWORD", "User@123")
    test_existing = await db.users.find_one({"email": test_email})
    if not test_existing:
        await db.users.insert_one({
            "email": test_email,
            "password_hash": hash_password(test_password),
            "name": "Test Customer",
            "role": "user",
            "created_at": iso(now_utc()),
        })

    # Categories
    if await db.categories.count_documents({}) == 0:
        await db.categories.insert_many([{**c, "created_at": iso(now_utc())} for c in SEED_CATEGORIES])
        logger.info("Seeded categories")

    # Products
    if await db.products.count_documents({}) == 0:
        await db.products.insert_many([{**p, "created_at": iso(now_utc())} for p in SEED_PRODUCTS])
        logger.info("Seeded products")

    # One-time price migration: USD-range seed values → INR (~×80, rounded to 99 endings)
    if not await db.settings.find_one({"_id": "prices_inr_v1"}):
        async for prod in db.products.find({"price": {"$lt": 1000}}):
            new_price = round(float(prod["price"]) * 80 / 10) * 10 - 1  # ends in 9
            new_cmp = prod.get("compare_at_price")
            update = {"price": new_price}
            if new_cmp and new_cmp < 1000:
                update["compare_at_price"] = round(float(new_cmp) * 80 / 10) * 10 - 1
            await db.products.update_one({"_id": prod["_id"]}, {"$set": update})
        await db.settings.insert_one({"_id": "prices_inr_v1", "applied_at": iso(now_utc())})
        logger.info("Migrated product prices to INR")

    # Blog posts
    if await db.blog_posts.count_documents({}) == 0:
        seed_posts = [
            {
                "title": "Why we believe in objects that last",
                "slug": "objects-that-last",
                "excerpt": "A short manifesto on quality, repairability, and the long arc of a well-made thing.",
                "content": "Every object on Shopflow is chosen because it has the bones to outlast trends, ownership, and even the original buyer. We work with makers who repair, restore, and stand behind what they create. This is our small attempt at making consumption a little more deliberate.",
                "cover_image": "https://images.pexels.com/photos/14973938/pexels-photo-14973938.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
                "tags": ["philosophy", "quality"],
                "author_name": "Store Admin",
                "published": True,
                "created_at": iso(now_utc()),
                "updated_at": iso(now_utc()),
            },
            {
                "title": "A field guide to mechanical keyboards",
                "slug": "field-guide-mechanical-keyboards",
                "excerpt": "From switch feel to keycap profiles — the language of clack, decoded.",
                "content": "Mechanical keyboards are a rabbit hole. Start with the switch: linear feels smooth, tactile gives feedback, clicky is auditory. Then comes the profile (cherry, OEM, SA), the keycap material (PBT lasts longer than ABS), and the chassis. Our 65% layout uses hot-swappable sockets so you can experiment without soldering.",
                "cover_image": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=940&q=80",
                "tags": ["tech", "guides"],
                "author_name": "Store Admin",
                "published": True,
                "created_at": iso(now_utc()),
                "updated_at": iso(now_utc()),
            },
            {
                "title": "Care guide: linen, every season",
                "slug": "care-guide-linen",
                "excerpt": "Wash cold, dry flat, embrace the wrinkles. A short ritual for long-lived linen.",
                "content": "Linen rewards care. Wash cold on a gentle cycle, lay flat to dry, and skip the iron — wrinkles are part of the appeal. With every wash, the fibres soften, and the garment becomes more uniquely yours.",
                "cover_image": "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=940&q=80",
                "tags": ["apparel", "care"],
                "author_name": "Store Admin",
                "published": True,
                "created_at": iso(now_utc()),
                "updated_at": iso(now_utc()),
            },
        ]
        await db.blog_posts.insert_many(seed_posts)
        logger.info("Seeded blog posts")


# ---------- App wiring ----------
app.include_router(api)

cors_origins_env = os.environ.get("CORS_ORIGINS", "*")
if cors_origins_env.strip() == "*":
    allow_origins = ["*"]
    allow_credentials = False
else:
    allow_origins = [o.strip() for o in cors_origins_env.split(",") if o.strip()]
    allow_credentials = True

app.add_middleware(
    CORSMiddleware,
    allow_credentials=allow_credentials,
    allow_origins=allow_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    await seed_admin_and_data()
    init_storage()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
