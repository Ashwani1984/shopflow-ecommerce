# Shopflow — Production-Grade E-Commerce Platform

## Original Problem Statement
Build a production-ready, enterprise-grade web application originally specified as ASP.NET Core 8 MVC + React 19 + MongoDB. Because the Emergent runtime only supports FastAPI + React + MongoDB, the backend was implemented in FastAPI while preserving every functional, security, and UX requirement from the spec.

User selected:
- **App Type:** Option A — E-Commerce Platform
- **Stack:** FastAPI + React + MongoDB (Bootstrap → shadcn/ui + Tailwind)
- **Auth:** JWT with roles (SuperAdmin/Admin/Manager/User)
- **MVP focus:** end-to-end working flow

## Architecture
- **Backend:** FastAPI, Motor (async MongoDB), bcrypt + PyJWT, httpOnly cookies + Bearer fallback
- **Database:** MongoDB collections — users, products, categories, carts, wishlists, orders, reviews, login_attempts
- **Frontend:** React 19, react-router-dom v7, axios, framer-motion, Recharts, shadcn/ui, Tailwind 3
- **Design system:** Swiss & High-Contrast (Stripe/Linear inspired). Cabinet Grotesk headings + Inter body. Klein Blue (#002FA7) accent.

## Personas
1. **Shopper** — browses storefront, manages cart/wishlist, checks out, tracks orders.
2. **Store Admin** — manages catalog, processes orders, monitors KPIs in dashboard.

## Core Requirements (static)
- Public storefront: home, catalog, product detail, search/filter
- Authenticated shopper: cart, wishlist, checkout, orders & tracking, account, reviews
- Admin console: revenue/order/user metrics, product CRUD, order status updates, category CRUD, user list
- JWT auth with role-based access control + brute-force protection
- Mobile-first responsive UI

## Implemented (2026-02-18)
- ✅ Auth: register, login, logout, me, refresh — httpOnly cookies + Bearer
- ✅ Brute-force lockout (5 fails → 15 min)
- ✅ Seeded admin + test user + 4 categories + 12 products on startup
- ✅ Product catalog with search (q), category, price range, sort (newest/price/rating), featured filter
- ✅ Product details with image, ratings aggregate, reviews (create + list)
- ✅ Cart with hydrated line items, tax (8%), shipping (free over $75)
- ✅ Wishlist (add/list/remove)
- ✅ Checkout creates order, clears cart, returns tracking_code
- ✅ Order history + detail page with progress tracker
- ✅ User account dashboard with quick stats
- ✅ Admin dashboard: hero revenue metric + 14-day Recharts line, orders/products/users/AOV cards, category bar chart, recent orders table
- ✅ Admin Products CRUD with dialog form
- ✅ Admin Orders status update (processing → shipped → delivered → cancelled)
- ✅ Admin Categories CRUD
- ✅ Admin Users list (read-only)
- ✅ Header glassmorphism + bento hero + Cabinet Grotesk display font
- ✅ data-testid coverage on all interactive elements
- ✅ Testing agent: 21/21 backend tests pass, 100% frontend flows verified

## Backlog (P1/P2)
- **P1** Stripe payment integration on checkout (currently mock payment record)
- **P1** Product image gallery (multiple images, thumbnails) — UI ready, needs more seed images
- **P1** Order email confirmation (Resend/SendGrid)
- **P1** Forgot/reset password UI flow (backend endpoints exist)
- **P2** Refresh token rotation, CSRF tokens for cookie auth from cross-origin
- **P2** Admin: export reports CSV, inventory alerts, sales by category chart enhancements
- **P2** Blog/CMS module (Option B carryover) and Testimonials
- **P2** Dark mode toggle and SEO meta tags per route

## Test Credentials
See `/app/memory/test_credentials.md`
- Admin: `admin@shopflow.com` / `Admin@123`
- User: `user@shopflow.com` / `User@123`
