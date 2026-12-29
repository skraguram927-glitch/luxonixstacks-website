# Luxonixstacks Frontend

Static website and MD portal UI. Deploy this folder on Vercel with **Root Directory = `frontend`**.

## API connection

Open `frontend/vercel.json` and replace:

```text
https://YOUR-BACKEND.onrender.com
```

with your deployed backend URL. Every `/api/...` request from the frontend is then proxied to the backend.

## Deploy on Vercel

1. Import `skraguram927-glitch/luxonixstacks-website`.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Other**.
4. Deploy.
5. Add `www.luxonixstacks.in` and `luxonixstacks.in` under **Domains**.

The frontend does not contain the database or email/SMS credentials.
