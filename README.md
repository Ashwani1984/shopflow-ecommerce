# 🛍️ Shopflow — Production E-Commerce Platform

> A curated commerce platform with storefront, Stripe checkout, admin CMS, journal, and real-time analytics dashboard.
>
> **Stack:** FastAPI + React 19 + MongoDB · **Currency:** ₹ (INR) · **Auth:** JWT + role-based access · **Payments:** Stripe Checkout

[![Built with Emergent](https://img.shields.io/badge/Built%20with-Emergent-002FA7?style=flat-square)](https://emergent.sh)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?style=flat-square&logo=mongodb)](https://mongodb.com)
[![License](https://img.shields.io/badge/License-MIT-black?style=flat-square)](LICENSE)

---

## ✨ Features

### 🛒 Storefront
- Bento-grid hero with Cabinet Grotesk display type
- Product catalog with search, filters (category / price), sort options
- Multi-image product gallery on the PDP
- Product reviews with rating aggregation
- Wishlist + cart with tax & shipping math
- Journal (blog) module with public list + detail pages
- SEO meta tags per route
- **Dark mode** toggle across the entire app

### 💳 Checkout
- **Real Stripe Checkout** in INR (test mode by default)
- Idempotent payment finalisation via webhook + polling
- Order tracking with `processing → shipped → delivered` status flow
- Free shipping over ₹999

### 🔐 Auth
- JWT with httpOnly cookies + Bearer fallback
- Roles: `superadmin`, `admin`, `manager`, `user`
- Brute-force lockout (5 fails → 15 min)
- Password reset flow (forgot + reset with token)
- Anti-enumeration responses

### 📊 Admin Console
- Revenue dashboard with 14-day line chart (Recharts)
- KPI cards: orders, products, customers, AOV
- Category distribution bar chart
- Product CRUD with multi-image **upload via Emergent object storage**
- Category, Order, User, Blog management
- CSV exports for orders & products

---

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 20+ and Yarn
- MongoDB 7 (local or Atlas)

### Local development

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # edit values
uvicorn server:app --reload --port 8001

# Frontend (separate terminal)
cd frontend
yarn install
yarn start
```

Visit **http://localhost:3000** — the seed routine creates an admin + test user + 12 products + 3 blog posts on first boot.

### Seeded credentials

| Role  | Email                  | Password   |
|-------|------------------------|------------|
| Admin | `admin@shopflow.com`   | `Admin@123` |
| User  | `user@shopflow.com`    | `User@123`  |

> ⚠️ Change these immediately in any production deployment.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│            React 19 SPA  (port 3000)            │
│  shadcn/ui · Tailwind · Recharts · Framer       │
└──────────────────┬──────────────────────────────┘
                   │ httpOnly cookie + JSON access token
                   ▼
┌─────────────────────────────────────────────────┐
│         FastAPI · /api/*  (port 8001)           │
│  Auth · Products · Cart · Orders · Stripe       │
│  Object Storage · Blog · CSV exports            │
└──────┬───────────────────────┬──────────────────┘
       │                       │
       ▼                       ▼
  MongoDB 7              Emergent Services
  ┌─────────┐            ┌─────────────────┐
  │ users   │            │ Stripe Checkout │
  │ products│            │ Object Storage  │
  │ orders  │            └─────────────────┘
  │ ...     │
  └─────────┘
```

### Folder layout

```
/app
├── backend/
│   ├── server.py            # FastAPI app (all routes)
│   ├── requirements.txt
│   └── .env                 # (not committed)
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── pages/           # Home, Shop, PDP, Cart, ..., Blog, Admin/*
│   │   ├── components/      # ProductCard, ProductGallery, ImageUploader, ...
│   │   ├── components/ui/   # shadcn primitives
│   │   ├── context/         # AuthContext, CartContext, ThemeContext
│   │   ├── routes/          # ProtectedRoute
│   │   └── lib/api.js       # axios + currency helper
│   ├── package.json
│   ├── tailwind.config.js
│   └── .env                 # (not committed)
├── memory/
│   ├── PRD.md               # product requirements / changelog
│   └── test_credentials.md
└── README.md                # this file
```

---

## 📡 API Reference

See [`API.md`](./API.md) for the full endpoint catalogue. Highlights:

| Method | Path                                | Auth     | Purpose                          |
|--------|-------------------------------------|----------|----------------------------------|
| POST   | `/api/auth/register`                | —        | Create account                   |
| POST   | `/api/auth/login`                   | —        | Email + password login           |
| POST   | `/api/auth/forgot-password`         | —        | Send reset token (logged)        |
| POST   | `/api/auth/reset-password`          | —        | Set new password with token      |
| GET    | `/api/products`                     | —        | Filter / sort / paginate         |
| POST   | `/api/cart/items`                   | user     | Add item                         |
| POST   | `/api/checkout`                     | user     | Create Stripe session            |
| GET    | `/api/checkout/status/{session_id}` | user     | Poll + finalise order            |
| POST   | `/api/webhook/stripe`               | webhook  | Stripe webhook receiver          |
| POST   | `/api/uploads/image`                | admin    | Upload product image             |
| GET    | `/api/files/{ref}`                  | —        | Public file serving              |
| GET    | `/api/admin/stats`                  | admin    | Dashboard metrics                |
| GET    | `/api/admin/orders/export.csv`      | admin    | CSV download                     |

All backend routes are prefixed with `/api`.

---

## 🔑 Environment variables

### Backend (`backend/.env`)

```ini
MONGO_URL="mongodb://localhost:27017"
DB_NAME="shopflow"
CORS_ORIGINS="https://your-frontend.example.com"
JWT_SECRET="generate-a-64-char-hex-string"
ADMIN_EMAIL="admin@shopflow.com"
ADMIN_PASSWORD="change-me-immediately"
TEST_USER_EMAIL="user@shopflow.com"
TEST_USER_PASSWORD="change-me-too"
STRIPE_API_KEY="sk_test_xxx_or_sk_live_xxx"
EMERGENT_LLM_KEY="sk-emergent-..."      # for object storage
APP_NAME="shopflow"
```

### Frontend (`frontend/.env`)

```ini
REACT_APP_BACKEND_URL=https://api.your-domain.example.com
```

---

## 🚢 Deployment

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for full guides covering:
- Railway · Render · Fly.io
- Vercel (frontend) + Render/Railway (backend)
- Docker / docker-compose self-hosted
- Azure App Service
- AWS (Elastic Beanstalk + S3 + CloudFront)

A `Dockerfile` and `docker-compose.yml` ship in the repo for one-command spin-up.

---

## 🧪 Testing

```bash
cd backend
pytest -v               # 24/24 backend tests
```

Backend tests in `backend/tests/` cover auth, products, cart, wishlist, checkout, reviews, admin guards, Stripe redirect, password reset, image uploads, blog CRUD, and CSV exports.

---

## 🛣️ Roadmap

- [ ] Resend / SendGrid integration for real transactional emails
- [ ] UPI as a payment option (Stripe India)
- [ ] Hindi / multi-language i18n
- [ ] Refresh-token rotation + CSRF for cross-origin cookies
- [ ] Split `server.py` into modular routers (auth / checkout / catalog / blog / uploads)
- [ ] Configurable GST per region (currently flat 8%)
- [ ] Abandoned-cart reminder cron + discount-code engine

---

## 📄 License

MIT © 2026 — Ashwani Kumar
Built with ❤️ on [Emergent](https://emergent.sh)
>>>>>>> 8c76de6 (auto-commit for a39d5dd1-f83c-436e-85ab-d0822cb54c39)
