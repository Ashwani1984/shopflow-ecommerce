# 🚢 Deployment Guide — Shopflow

Shopflow is a three-tier app: **React frontend** + **FastAPI backend** + **MongoDB**. Below are battle-tested recipes for the most common targets.

> All examples assume you've pushed the repo to GitHub. Replace `<repo-url>` and domain names with your own.

---

## 1 · Railway (recommended — single-platform, free tier)

Railway hosts the backend, frontend, and database in one project.

1. Sign in at [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**
2. Select your `shopflow` repo. Railway will detect two services if you add a `railway.toml`; otherwise create them manually:
   - **Service 1: `backend`**
     - Root directory: `backend`
     - Start command: `uvicorn server:app --host 0.0.0.0 --port $PORT`
     - Add **MongoDB** plugin → it provisions `MONGO_URL`
   - **Service 2: `frontend`**
     - Root directory: `frontend`
     - Build command: `yarn install && yarn build`
     - Start command: `npx serve -s build -l $PORT`
3. **Environment variables** — under the backend service:
   ```
   DB_NAME=shopflow
   JWT_SECRET=<64-char hex>
   ADMIN_EMAIL=admin@shopflow.com
   ADMIN_PASSWORD=<strong-pass>
   STRIPE_API_KEY=sk_test_xxx
   CORS_ORIGINS=https://your-frontend.up.railway.app
   APP_NAME=shopflow
   EMERGENT_LLM_KEY=<optional, for object storage>
   ```
   Under frontend service:
   ```
   REACT_APP_BACKEND_URL=https://your-backend.up.railway.app
   ```
4. **Custom domain** (optional) → Settings → Domains.
5. Set the **Stripe webhook** in your Stripe dashboard to `https://<your-backend>/api/webhook/stripe` and add the secret to backend env if you enable signature verification.

---

## 2 · Vercel (frontend) + Render (backend)

### Backend on Render
1. [render.com](https://render.com) → **New Web Service** → connect your repo
2. **Root Directory:** `backend`
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn server:app --host 0.0.0.0 --port $PORT`
5. Add environment variables (same list as Railway above)
6. Add a **MongoDB** add-on or use **MongoDB Atlas** free tier and paste the connection string into `MONGO_URL`

### Frontend on Vercel
1. [vercel.com](https://vercel.com) → **Import Git Repository**
2. **Root Directory:** `frontend`
3. **Framework Preset:** Create React App
4. **Environment Variables:** `REACT_APP_BACKEND_URL=https://shopflow-api.onrender.com`
5. Deploy. CORS on backend must list the Vercel domain in `CORS_ORIGINS`.

---

## 3 · Docker / docker-compose (self-hosted)

A complete `docker-compose.yml` is included. On any VPS:

```bash
git clone <repo-url> && cd shopflow
cp backend/.env.example backend/.env   # fill in real values
cp frontend/.env.example frontend/.env
docker compose up -d
```

This brings up:
- `mongodb` on port `27017`
- `backend` on port `8001`
- `frontend` on port `3000`

Behind Nginx / Caddy, route `/api/*` → backend and everything else → frontend.

---

## 4 · Azure App Service

1. Create an **Azure App Service** (Linux, Python 3.11) for backend.
2. **Deployment Center** → connect GitHub.
3. **Application setting** `SCM_DO_BUILD_DURING_DEPLOYMENT=true` and add startup command:
   ```
   uvicorn server:app --host 0.0.0.0 --port 8000
   ```
4. Create a second App Service (Node 20) or **Static Web Apps** for the React frontend.
5. Use **Azure Cosmos DB for MongoDB** as the database — paste connection string as `MONGO_URL`.

---

## 5 · AWS (Elastic Beanstalk + Amplify)

- **Frontend:** AWS Amplify → connect repo → root `frontend`
- **Backend:** Elastic Beanstalk Python 3.11 platform → upload zip of `backend/` or use EB CLI
- **Database:** Amazon DocumentDB or MongoDB Atlas on AWS
- **Object Storage:** swap the Emergent storage helper in `server.py` for an S3 client if leaving Emergent

---

## 🔒 Production checklist

Before going live:

- [ ] Replace all default passwords (`ADMIN_PASSWORD`, `TEST_USER_PASSWORD`)
- [ ] Set `CORS_ORIGINS` to your real frontend domain (NOT `*`)
- [ ] Generate a fresh 64-char `JWT_SECRET`
- [ ] Swap Stripe to **live keys** (`sk_live_*`) and update webhook endpoint in Stripe dashboard
- [ ] Enable HTTPS everywhere — cookies will switch to `secure=true` automatically when behind TLS
- [ ] Set up daily MongoDB backups
- [ ] Configure log aggregation (Datadog, Logtail, or platform-native)
- [ ] Add monitoring (UptimeRobot, BetterStack)
- [ ] Remove or feature-flag `/api/auth/dev/reset-link/{email}` endpoint
- [ ] Set up email provider (Resend / SendGrid) and wire to password reset + order confirmations

---

## 🧰 Common operations

| Task | Command |
|------|---------|
| Tail backend logs (Docker) | `docker compose logs -f backend` |
| Reseed database | Drop the `products`/`categories` collections — they auto-seed on boot |
| Promote a user to admin | `db.users.updateOne({email:'x@y.com'}, {$set:{role:'admin'}})` |
| Backup MongoDB | `mongodump --uri="$MONGO_URL" --out=./backup-$(date +%F)` |
| Restore MongoDB | `mongorestore --uri="$MONGO_URL" ./backup-2026-02-18` |

---

## 🆘 Troubleshooting

**“CORS error in browser console.”**
→ Backend `CORS_ORIGINS` must include the exact frontend URL (no trailing slash). Restart backend after change.

**“Stripe redirect comes back unpaid.”**
→ Test mode card is `4242 4242 4242 4242`. Production needs a live Stripe key and verified business profile.

**“Object storage 500 errors.”**
→ Confirm `EMERGENT_LLM_KEY` is set OR swap `put_object` / `get_object` in `server.py` to your own S3-compatible client.

**“Cookies not being set on cross-domain frontend.”**
→ Cross-origin cookies need `SameSite=None; Secure` and CORS `allow_credentials=true` with a non-wildcard origin. Update both `CORS_ORIGINS` and the `set_cookie` call in `server.py`.
