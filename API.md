# 📡 Shopflow REST API Reference

Base URL: `${REACT_APP_BACKEND_URL}/api`

All authenticated endpoints accept either an **httpOnly cookie** (`access_token`) **or** an `Authorization: Bearer <token>` header. Responses are JSON unless noted.

---

## Auth

### `POST /api/auth/register`
Create a new account. Sets httpOnly auth cookies.
```json
// request
{ "email": "you@example.com", "password": "secret123", "name": "Jane Doe" }
// response 200
{ "user": { "id", "email", "name", "role": "user" }, "access_token": "<jwt>" }
```

### `POST /api/auth/login`
Locks out after **5 failed attempts** for **15 minutes** per `IP:email`.
```json
// request
{ "email": "admin@shopflow.com", "password": "Admin@123" }
// response 200
{ "user": { ... }, "access_token": "<jwt>" }
```

### `GET /api/auth/me`
Returns the current user (requires auth).

### `POST /api/auth/logout`
Clears auth cookies.

### `POST /api/auth/refresh`
Issues a new access token using the refresh-token cookie.

### `POST /api/auth/forgot-password`
Always returns 200 to prevent enumeration. Token printed to backend logs (no email wired by default).
```json
{ "email": "user@example.com" }
```

### `POST /api/auth/reset-password`
```json
{ "token": "<from email/log>", "password": "newsecret" }
```

### `GET /api/auth/dev/reset-link/{email}` 🔒 admin-only
Dev helper to retrieve the latest unused reset token.

---

## Products

### `GET /api/products`
Query params:
| name        | type    | notes                                   |
|-------------|---------|-----------------------------------------|
| `q`         | string  | full-text search on name + description  |
| `category`  | string  | exact category name                     |
| `min_price` | number  | inclusive                               |
| `max_price` | number  | inclusive                               |
| `featured`  | boolean | `true` returns featured-only            |
| `sort`      | enum    | `newest` \| `price_asc` \| `price_desc` \| `rating` |
| `limit`     | int     | default 48, max 100                     |
| `skip`      | int     | default 0                               |

Response: `{ "items": [...], "total": <int> }`

### `GET /api/products/{id}`
Single product detail.

### `POST /api/products` 🔒 admin
### `PUT /api/products/{id}` 🔒 admin
### `DELETE /api/products/{id}` 🔒 admin

```json
// product body
{
  "name": "Atelier Ceramic Vase",
  "description": "Hand-thrown in Portugal",
  "price": 7119,
  "compare_at_price": 8799,
  "category": "Home",
  "images": ["https://..."],
  "stock": 24,
  "featured": true
}
```

---

## Categories
- `GET /api/categories` — public
- `POST /api/categories` 🔒 admin
- `DELETE /api/categories/{id}` 🔒 admin

---

## Cart (auth required)

| Method | Path                            | Body                            |
|--------|---------------------------------|---------------------------------|
| GET    | `/api/cart`                     | —                               |
| POST   | `/api/cart/items`               | `{ product_id, quantity }`      |
| PUT    | `/api/cart/items/{product_id}`  | `{ product_id, quantity }`      |
| DELETE | `/api/cart/items/{product_id}`  | —                               |

All cart endpoints return the fully hydrated cart:
```json
{
  "items": [{ "product_id", "quantity", "name", "price", "image", "line_total" }],
  "subtotal": 14238,
  "tax": 1139,
  "shipping": 0,
  "total": 15377
}
```

---

## Wishlist (auth required)
- `GET /api/wishlist`
- `POST /api/wishlist` — body `{ product_id }`
- `DELETE /api/wishlist/{product_id}`

---

## Checkout & Orders (auth required)

### `POST /api/checkout`
Creates a pending order + Stripe Checkout session.
```json
{
  "origin_url": "https://shop.example.com",
  "shipping": {
    "full_name": "Ashwani Kumar",
    "email": "ashwani@example.com",
    "address_line1": "123 MG Road",
    "city": "Bengaluru",
    "state": "Karnataka",
    "postal_code": "560001",
    "country": "India",
    "phone": "+91 99999 99999",
    "payment_method": "card"
  }
}
// response
{ "checkout_url": "https://checkout.stripe.com/...", "session_id": "cs_...", "order_uid": "uuid" }
```

### `GET /api/checkout/status/{session_id}`
Poll until paid. Idempotently finalises the order and clears the cart on success.

### `POST /api/webhook/stripe`
Stripe webhook receiver. Configure in your Stripe dashboard.

### `GET /api/orders`
Lists the authenticated user's orders.

### `GET /api/orders/{id}`
Single order detail (also accessible by admin).

---

## Reviews
- `GET /api/products/{id}/reviews` — public
- `POST /api/reviews` 🔒 user — `{ product_id, rating: 1-5, title, comment }`
  Auto-updates product aggregate rating + review_count.

---

## Uploads (auth required)

### `POST /api/uploads/image` 🔒 admin
Multipart form upload. Max 10MB, types: png/jpg/jpeg/webp/gif.
```
// response
{ "id": "uuid", "url": "/api/files/<uuid>.png", "size": 12345 }
```

### `GET /api/files/{file_ref}`
Public file serving. `file_ref` = `{file_id}.{ext}`.

---

## Blog
- `GET /api/blog` — public list of published posts
- `GET /api/blog/{slug}` — public detail
- `GET /api/admin/blog` 🔒 admin — list all (including drafts)
- `POST /api/admin/blog` 🔒 admin
- `PUT /api/admin/blog/{id}` 🔒 admin
- `DELETE /api/admin/blog/{id}` 🔒 admin

```json
// blog body
{
  "title": "Why we believe in objects that last",
  "slug": "objects-that-last",       // optional, auto-generated from title
  "excerpt": "Short summary…",
  "content": "Full body…",
  "cover_image": "https://...",
  "tags": ["philosophy", "quality"],
  "published": true
}
```

---

## Admin (🔒 admin / superadmin / manager)

| Method | Path                                       | Returns                     |
|--------|--------------------------------------------|-----------------------------|
| GET    | `/api/admin/stats`                         | dashboard KPI bundle        |
| GET    | `/api/admin/orders`                        | all orders                  |
| PUT    | `/api/admin/orders/{id}/status?status=…`   | update order status         |
| GET    | `/api/admin/users`                         | all users (no password hash)|
| GET    | `/api/admin/orders/export.csv`             | CSV download                |
| GET    | `/api/admin/products/export.csv`           | CSV download                |

`/api/admin/stats` response:
```json
{
  "total_users": 12,
  "total_products": 12,
  "total_orders": 8,
  "revenue": 142387,
  "revenue_series": [{ "date": "2026-02-05", "value": 0 }, ...],
  "categories": [{ "name": "Tech", "count": 3 }, ...],
  "recent_orders": [ ... ]
}
```

---

## Error format
All errors return:
```json
{ "detail": "Human-readable message" }
```
Validation errors (422) include the structured Pydantic error array.
