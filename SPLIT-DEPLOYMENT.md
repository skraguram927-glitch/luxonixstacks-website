# Separate deployment: frontend, backend, database

The project is split into three folders so each part can be deployed on its own.

```text
frontend/   Static website and MD portal UI — deploy on Vercel
backend/    Node.js API server — deploy on Render
database/   MySQL schema and database setup — deploy separately
```

## 1. Database first

Create a MySQL database on a managed service (Railway, Aiven, PlanetScale, or a VPS MySQL server).

Load the schema:

```bash
mysql -h YOUR_DB_HOST -P 3306 -u YOUR_DB_USER -p YOUR_DB_NAME < database/schema.sql
```

Note these values for the backend:

```text
DB_HOST
DB_PORT
DB_USER
DB_PASSWORD
DB_NAME
```

## 2. Backend on Render

1. In Render, create a new Blueprint and point it to `backend/render.yaml`.
2. Set the database variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
3. Set `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, and `SMTP_PASS_NEW`.
4. Deploy and wait for `https://YOUR-BACKEND.onrender.com/api/health` to return `"service":"luxonixstacks-website"`.

Do not set `CANONICAL_HOST` on the backend when it is on a different domain from the frontend.

For permanent uploaded files, configure S3-compatible storage on the backend:
`STORAGE_DRIVER=s3`, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.

## 3. Frontend on Vercel

1. Open `frontend/vercel.json` and replace `https://YOUR-BACKEND.onrender.com` with your real backend URL.
2. Import `skraguram927-glitch/luxonixstacks-website` in Vercel.
3. Set **Root Directory** to `frontend`.
4. Framework Preset: **Other**.
5. Deploy.
6. Add `www.luxonixstacks.in` and `luxonixstacks.in` under **Domains** and make `www` primary.

The frontend proxies every `/api/...` request to the backend URL in `frontend/vercel.json`, so no email, SMS or database secrets are stored in the frontend.

## Domain DNS

In GoDaddy, use the exact DNS records Vercel shows for the frontend project. The backend stays on its own `onrender.com` address and is reached through the frontend proxy.
