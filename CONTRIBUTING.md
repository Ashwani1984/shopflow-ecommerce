# Contributing to Shopflow

Thanks for thinking about contributing! Here's how to get going.

## Development setup

```bash
git clone https://github.com/Ashwani1984/<repo-name>.git
cd shopflow

# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn server:app --reload --port 8001

# Frontend (new terminal)
cd ../frontend
yarn install
cp .env.example .env
yarn start
```

## Branching

- `main` — protected, deployable at all times
- Feature branches: `feat/<short-name>` (e.g. `feat/upi-checkout`)
- Bug fixes: `fix/<short-name>`
- Docs: `docs/<short-name>`

## Commit style

Use short, imperative commit subjects:
```
feat(checkout): add UPI option to Stripe session
fix(cart): preserve quantity when product is deleted
docs(api): document /admin/stats response shape
chore(deps): bump motor to 3.5
```

## Pull-request checklist

- [ ] Code passes `ruff check .` (backend) and ESLint (frontend)
- [ ] No new TODOs / `console.log` / `print` statements
- [ ] Added or updated tests when changing logic
- [ ] Updated `README.md` / `API.md` if endpoints changed
- [ ] No secrets / `.env` values in the diff
- [ ] Screenshots for any UI changes

## Code conventions

### Backend (Python / FastAPI)
- All routes under `/api`
- Use Pydantic models for request/response bodies — no raw dicts
- Reach for `Depends(get_current_user)` / `Depends(require_admin)` for auth
- Convert MongoDB documents with `serialize_doc()` before returning

### Frontend (React)
- Named exports for components, default exports for pages
- Use shadcn/ui primitives from `src/components/ui/`
- Currency formatting via `money()` in `lib/api.js`
- Every interactive element needs a `data-testid`

## Reporting bugs

Open an issue with:
- Steps to reproduce
- Expected vs actual behaviour
- Browser / Node / Python versions
- Console logs and network responses if relevant

Happy shipping! 🚀
