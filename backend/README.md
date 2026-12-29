# Luxonixstacks Backend

Node.js API server for the website, MD portal, enquiry email, internship OTP, certificate verification, billing and document workflows.

Deploy this folder on Render with **Root Directory = `backend`** (or set the Blueprint path to `backend/render.yaml`).

## Environment variables

- Database: `DB_CLIENT=mysql`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- Email: `SMTP_USER`, `SMTP_PASS_NEW`, `MAIL_TO`
- OTP: `SMS_PROVIDER=msg91`, `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`
- Site: `SITE_URL=https://www.luxonixstacks.in`

Do not set `CANONICAL_HOST` on the backend when the frontend is on a separate domain, because the backend must answer API requests without redirecting them.

The database schema is in `../database/schema.sql`.
