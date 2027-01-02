# CareCircle

CareCircle is a charity and donations platform with a public React app, an
Express API, and a separate administrator dashboard.

## Project structure

- `frontend/` - public React app built with Vite
- `backend/` - Express API using Sequelize and MySQL
- `admin-dashboard/` - standalone React admin app

## Run locally

Use Node.js and npm. Start each app in its own terminal.

### 1. Configure and start the backend

Create `backend/.env` with your local MySQL or reachable RDS settings:

```env
PORT=3000
DB_NAME=care_circle
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_HOST=localhost
DB_DIALECT=mysql
JWT_SECRET_KEY=replace_with_a_long_random_secret
CORS_ORIGINS=http://localhost:5173,http://localhost:5174
```

The database named by `DB_NAME` must already exist. Keep `.env` and all real
credentials out of source control. For RDS, set `DB_HOST` to the RDS endpoint
without a scheme or port. A private RDS instance must be reachable from the
backend host; allow MySQL/TCP 3306 from the backend's security group, not from
the public internet.

```powershell
cd backend
npm install
npm start
```

### 2. Start the public app

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 3. Start the admin dashboard

```powershell
cd admin-dashboard
npm install
npm run dev
```

Open `http://localhost:5174`. The admin app uses
`http://localhost:3000` as its default API URL; set `VITE_API_URL` to override
it. The backend allows both local app origins by default. Set `CORS_ORIGINS`
to a comma-separated list when using different origins.

To grant administrator access, create an account through the normal
registration flow, then update that account in the database:

```sql
UPDATE Users SET admin = 1 WHERE email = 'admin@example.com';
```

## Integrations

### Razorpay donations

Add test-mode credentials to `backend/.env` and restart the backend:

```env
RAZORPAY_KEY_ID=rzp_test_replace_with_your_key_id
RAZORPAY_KEY_SECRET=replace_with_your_key_secret
```

Keep the secret on the backend; the frontend receives only the key ID. The
backend verifies the payment signature before recording a donation. Payments
are collected by the CareCircle merchant account; the app does not
automatically distribute funds to charities.

### Charity image storage

Charity applications accept one JPG, PNG, or WEBP image up to 5 MB. The
backend stores images in a private S3 bucket under the `charities/` prefix.
The database stores each object key, and API responses include a presigned
image URL that expires after one hour. Existing local `/uploads` images remain
supported.

Configure:

```env
AWS_S3_BUCKET=your-bucket-name
AWS_REGION=your-bucket-region-code
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
```

Use the bucket's exact region code. In production, prefer an instance or task
IAM role over long-lived access keys. Keep the bucket private and grant the
backend identity `s3:PutObject`, `s3:GetObject`, and `s3:DeleteObject` on
`arn:aws:s3:::YOUR_BUCKET_NAME/charities/*`. No S3 CORS rule is required for
this backend-mediated upload flow.

### Email notifications

Brevo sends donation confirmations, charity-approval emails, and notifications
when a charity publishes an impact update. Delivery failures do not remove the
corresponding donation, approval, or update record. Automated reminders are
not enabled.

Configure a Brevo API key and a verified sender:

```env
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=your-verified-sender@example.com
BREVO_SENDER_NAME=CareCircle
FRONTEND_BASE_URL=http://localhost:5173
```

`BREVO_SENDER_NAME` and `FRONTEND_BASE_URL` are optional; the defaults are
`CareCircle` and `http://localhost:5173`.

## Deployment note

The public frontend currently contains API URLs pointing to
`http://localhost:3000`. Update those URLs to the deployed API before
deploying the frontend. The admin dashboard already supports `VITE_API_URL`.
