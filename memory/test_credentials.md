# Test Credentials

## Admin Account
- **Email:** `admin@shopflow.com`
- **Password:** `Admin@123`
- **Role:** `admin`

## Test User Account
- **Email:** `user@shopflow.com`
- **Password:** `User@123`
- **Role:** `user`

## Auth Endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/refresh`

## Notes
- JWT access token: 15 min, refresh token: 7 days
- Tokens set as httpOnly cookies + returned in JSON for clients
