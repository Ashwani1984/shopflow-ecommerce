# Shopflow — Production-Grade E-Commerce Platform

## Original Problem Statement
Build a production-ready, enterprise-grade web application originally specified as ASP.NET Core 8 MVC + React 19 + MongoDB. Because the Emergent runtime only supports FastAPI + React + MongoDB, the backend was implemented in FastAPI while preserving every functional, security, and UX requirement from the spec.

User selected:
- **App Type:** Option A — E-Commerce Platform
- **Stack:** FastAPI + React + MongoDB (Bootstrap → shadcn/ui + Tailwind)
- **Auth:** JWT with roles (SuperAdmin/Admin/Manager/User)
- **Currency:** Indian Rupees (₹) — added in iteration 3

## Architecture
- **Backend:** FastAPI, Motor (async MongoDB), bcrypt + PyJWT, httpOnly cookies + Bearer fallback, Stripe Checkout via emergentintegrations, Emergent object storage
- **Database:** MongoDB — users, products, categories, carts, wishlists, orders, reviews, login_attempts, payment_transactions, password_reset_tokens, files, blog_posts, settings
- **Frontend:** React 19, react-router-dom v7, axios, framer-motion, Recharts, shadcn/ui, Tailwind 3
- **Design system:** Swiss & High-Contrast (Stripe/Linear inspired). Cabinet Grotesk headings + Inter body. Klein Blue (#002FA7) accent. Light + Dark themes.

## Personas
1. **Shopper** — browses storefront, manages cart/wishlist, checks out via Stripe, reads journal.
2. **Store Admin** — manages catalog (with image uploads), processes orders, exports reports, publishes journal posts.

## Implemented (2026-02-18)

### Iteration 1 — MVP foundation
- ✅ Auth: register/login/logout/me/refresh with httpOnly cookies + brute-force lockout
- ✅ Seeded admin + test user + 4 categories + 12 products on startup
- ✅ Product catalog (search/category/price/sort/featured)
- ✅ Product details + reviews with rating aggregate
- ✅ Cart, Wishlist, Checkout (mock), Orders with tracking
- ✅ Admin dashboard with revenue chart, KPI cards, recent orders, category chart
- ✅ Admin Products/Categories/Orders/Users management

### Iteration 2 — Production hardening (today)
- ✅ **Stripe Checkout** — real redirect flow with `payment_transactions` collection, idempotent finalisation via `/checkout/status/{id}` polling + `/webhook/stripe`. Test mode (`STRIPE_API_KEY=sk_test_emergent`).
- ✅ **Password reset** — `/auth/forgot-password` + `/auth/reset-password` + admin dev helper. Anti-enumeration. Token logged to console (Resend skipped per user choice).
- ✅ **Multi-image gallery** — `ProductGallery` with thumbnail strip on PDP.
- ✅ **Image uploads** — Emergent object storage via `/uploads/image` (admin) + `/files/{ref}` (public serving). Admin product form uses `ImageUploader` (drag/click + paste URL).
- ✅ **Dark mode** — system-wide toggle, CSS-variable driven, surface utility overrides for hardcoded zinc.
- ✅ **SEO per-route** — lightweight `<SEO />` component setting `document.title`, description, og:* tags.
- ✅ **Admin CSV exports** — orders + products exports via streamed CSV.
- ✅ **Blog/Journal** — public `/blog` list + `/blog/:slug` detail; admin CRUD at `/admin/blog`; 3 seeded posts.
- ✅ **24/24 backend tests** + 100% frontend flows verified.

### Iteration 3 — Localisation
- ✅ **Indian Rupees (₹)** — `money()` uses `en-IN` INR; Stripe checkout in INR; free-shipping threshold ₹999; one-time DB migration multiplies seed prices ×80 (USD→INR rounded to .99 endings).

## Backlog (P1/P2)
- **P1** Real transactional emails via Resend / SendGrid (API key required)
- **P2** Abandoned-cart reminder cron + discount-code engine
- **P2** Refresh token rotation, CSRF tokens for cookie auth
- **P2** Split server.py into auth/products/checkout/blog/uploads modules (>1300 lines)
- **P2** Password-reset-tokens TTL index for auto-cleanup
- **P2** GST configuration per region (currently flat 8% — Indian GST is 18%)
- **P2** Hindi/multi-language i18n with locale selector

## Test Credentials
See `/app/memory/test_credentials.md`
- Admin: `admin@shopflow.com` / `Admin@123`
- User: `user@shopflow.com` / `User@123`

## Test Cards (Stripe Test Mode)
- Success: `4242 4242 4242 4242` · any future expiry · any CVC
- Declined: `4000 0000 0000 0002`
