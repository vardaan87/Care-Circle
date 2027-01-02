# Backend configuration

## Razorpay donations

The donation flow uses Razorpay Orders and Checkout. Payments are collected by
the CareCircle merchant account; this app does not automatically distribute
funds to charities.

Add test-mode Razorpay credentials to `backend/.env` and restart the backend:

```env
RAZORPAY_KEY_ID=rzp_test_replace_with_your_key_id
RAZORPAY_KEY_SECRET=replace_with_your_key_secret
```

Keep the key secret on the backend only and do not commit `.env`. The frontend
receives only the key ID. The backend verifies Razorpay’s signature and
confirms/captures the payment before creating the donation history record.

The backend adds the donation payment-reference columns and unique indexes to
the existing table on startup. Enable automatic capture in Razorpay if you
want payments captured without an additional capture step.

## Charity images

Charity applications require one JPG, PNG, or WEBP image up to 5 MB. Images
are uploaded by the backend to a private S3 bucket under the `charities/`
prefix. The database stores each S3 object key; API responses include a
presigned image URL that expires after one hour. The existing `/uploads`
static path remains available for images saved locally before S3 was enabled.

Add these settings to `backend/.env`:

```env
AWS_S3_BUCKET=your-bucket-name
AWS_REGION=your-bucket-region-code
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
```

Use the exact region code from the bucket settings (for example,
`ap-south-1`), not the region display name. The AWS SDK can also use an
instance/task role instead of access-key environment variables. Keep the
bucket private and grant the backend IAM identity `s3:PutObject`,
`s3:GetObject`, and `s3:DeleteObject` on
`arn:aws:s3:::YOUR_BUCKET_NAME/charities/*`. The backend retries transient S3
requests up to four times. No S3 CORS rule or `CHAT_MEDIA_SIGNING_KEY` is
required for this upload flow.

The backend adds the nullable `imagePath` column to an existing charities
table on startup. Restart the backend after setting the S3 environment
variables.

## Email notifications

Transactional emails are sent through Brevo after a donation is verified and
recorded, when an admin approves a charity, and when a charity publishes a new
impact update. Approval emails go to the charity owner. Impact updates are
emailed to users who previously donated to that charity (or to that specific
project when the update is project-specific). Donation, approval, and update
records are kept even if email delivery fails; failures are logged and
surfaced in the API response where applicable. Automated reminders are not
enabled.

Add these settings to `backend/.env`, using an API key from Brevo and a sender
address verified in your Brevo account:

```env
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=your-verified-sender@example.com
BREVO_SENDER_NAME=CareCircle
FRONTEND_BASE_URL=http://localhost:5173
```

`BREVO_SENDER_NAME` and `FRONTEND_BASE_URL` are optional; the defaults are
`CareCircle` and `http://localhost:5173`. Keep the API key private and restart
the backend after configuring it.
