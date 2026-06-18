# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/) and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.2.0] — 2026-02-18

### Added
- 🇮🇳 **Currency switched to Indian Rupees (₹)** — `money()` uses `en-IN` INR locale; Stripe checkout in `inr`; free-shipping threshold ₹999
- One-time DB migration scales legacy USD seed prices ×80 to realistic INR amounts (rounded to .99 endings)

### Changed
- Cart math thresholds updated to INR (`shipping = 99 if subtotal < 999`)
- All UI references to `$75` replaced with `₹999`

## [1.1.0] — 2026-02-18

### Added
- 💳 **Real Stripe Checkout** — replaces mock payment with redirect flow, idempotent finalisation via `/checkout/status/{id}` polling + `/webhook/stripe`
- 🔐 **Password reset** — `/auth/forgot-password` + `/auth/reset-password` with anti-enumeration, admin dev helper
- 🖼️ **Multi-image product gallery** + admin `ImageUploader` backed by Emergent object storage
- 🌙 **Dark mode** — full system-wide toggle with CSS-variable theme tokens
- 🔍 **SEO** — `<SEO />` component sets `document.title`, description, og:* meta per route
- 📊 **Admin CSV exports** — orders + products
- 📝 **Blog/Journal** — public list/detail + full admin CMS (3 seeded posts)
- `/api/uploads/image` and `/api/files/{ref}` endpoints

### Database
- New collections: `payment_transactions`, `password_reset_tokens`, `files`, `blog_posts`, `settings`

## [1.0.0] — 2026-02-18

### Added — Initial MVP
- JWT auth (cookie + Bearer) with role-based access control (`superadmin`/`admin`/`manager`/`user`)
- Brute-force lockout (5 fails → 15 min)
- Seeded admin + test user + 4 categories + 12 products on first boot
- Product catalog with search / category / price / sort / featured filter
- Product detail page with reviews and rating aggregate
- Cart with hydrated line items, tax (8%) and shipping math
- Wishlist
- Checkout (mock at launch — superseded by Stripe in 1.1.0)
- Order history + detail page with progress tracker
- User account dashboard
- Admin dashboard with Recharts revenue line, KPI cards, recent orders, category chart
- Admin CRUD: Products, Categories, Orders (status updates), Users (read-only)
- Header glassmorphism + bento hero + Cabinet Grotesk display font
- `data-testid` coverage across all interactive elements
