# CareCircle Admin Dashboard

This is a standalone admin app; it is not part of the public `frontend` app.

## Run locally

1. Start the backend.
2. From this folder, run `npm install` once and then `npm run dev`.
3. Open `http://localhost:5174` and sign in with an administrator account.

The dashboard uses `http://localhost:3000` by default. Set `VITE_API_URL` to
override the backend URL. The backend accepts `http://localhost:5174` in its
CORS configuration by default; use `CORS_ORIGINS` to configure other origins.

## Grant administrator access

Create the account through the normal registration flow, then grant it admin
access directly in the database. For the default Sequelize `Users` table:

```sql
UPDATE Users SET admin = 1 WHERE email = 'admin@example.com';
```

The backend adds the `isActive` column with active-by-default values on startup
when it is missing. Administrators can search users, suspend or reactivate
non-admin accounts, and approve or reject pending charity applications.
