# Easiest way to host Luxonixstacks on a public domain

## Deploy on Vercel

This repository includes `vercel.json` and `api/index.js`, so it can be imported directly into Vercel as a serverless Node app.

### Step 1 — Import the repository

1. Open https://vercel.com/new and sign in with GitHub.
2. Find and import `skraguram927-glitch/luxonixstacks-website`.
3. If the repository is not listed, click **Adjust GitHub App Permissions** and grant access.
4. Use these project settings:
   - **Framework Preset:** Other
   - **Root Directory:** `./`
   - **Build Command:** leave empty
   - **Output Directory:** leave empty
   - **Install Command:** leave default

### Step 2 — Add environment variables

Add these in **Environment Variables** for Production, Preview and Development:

```env
SITE_URL=https://www.luxonixstacks.in
CANONICAL_HOST=www.luxonixstacks.in
SMS_PROVIDER=msg91
SMTP_USER=luxonixstacks@gmail.com
SMTP_PASS_NEW=your_16_character_gmail_app_password
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
MAIL_TO=luxonixstacks@gmail.com
MSG91_AUTH_KEY=your_msg91_auth_key
MSG91_TEMPLATE_ID=your_msg91_template_id
```

Do not commit these values to GitHub.

### Step 3 — Deploy and verify

1. Click **Deploy** and wait 1–3 minutes.
2. Open `https://<your-project>.vercel.app/api/health`.
3. The response must contain `"service":"luxonixstacks-website"` and `"ok":true`.
4. Open the MD portal at `https://<your-project>.vercel.app/portal`.

### Step 4 — Connect the custom domain

1. In Vercel, open **Settings → Domains**.
2. Add `www.luxonixstacks.in` first, then `luxonixstacks.in`.
3. Set `www.luxonixstacks.in` as the primary domain.
4. Update GoDaddy DNS to the exact records Vercel shows.
5. Remove the domain from any older Vercel project first if Vercel says it is already in use.

### Important Vercel storage note

Vercel serverless functions use an ephemeral `/tmp` filesystem. The SQLite database and uploaded files will reset when the function restarts or redeploys. The site works for preview and testing, but for permanent MD portal data, certificate uploads and enquiries, configure external MySQL (`DB_CLIENT=mysql`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) and S3-compatible storage (`STORAGE_DRIVER=s3`, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`).

---

## Alternative: Render.com

Render gives you a public HTTPS address like `https://luxonixstacks.onrender.com` and can be opened on any mobile phone.

This folder includes `render.yaml`, which defines the Docker web service, the persistent disk at `/var/data`, the health check, and the environment variables. After pushing the folder to GitHub, choose **New + → Blueprint** in Render and select the repository to apply it.

## Production domain

- Public site: `https://www.luxonixstacks.in`
- Apex domain: `https://luxonixstacks.in` (redirects to `www` because `CANONICAL_HOST=www.luxonixstacks.in`)
- Set `SITE_URL=https://www.luxonixstacks.in` and `CANONICAL_HOST=www.luxonixstacks.in` on the host.

### DNS records

In the domain provider for `luxonixstacks.in`, add the records shown by your hosting provider. For a typical web service:

| Type | Name | Value |
| --- | --- | --- |
| A | `@` | The IP address shown by your hosting provider |
| CNAME | `www` | The host name shown by your hosting provider |

Then add both `luxonixstacks.in` and `www.luxonixstacks.in` as custom domains in the hosting dashboard and wait for HTTPS to become active. The app redirects the apex domain to `www` automatically.

### Important

- The website needs **Node.js 22.5 or newer**.
- The site stores data in SQLite and local files. On Render, attach a **Persistent Disk** so enquiries, bills, certificates and uploads are not lost when the service restarts.
- The free Render instance sleeps after inactivity and does not include a persistent disk. Use a small paid instance + disk for real use.

### Step 1 — Put the project on GitHub

1. Create a GitHub account at https://github.com.
2. Create a new **private** repository, for example `luxonixstacks-website`.
3. Upload the contents of the `luxonixstacks-website` folder to the repository.
   - Do **not** upload `.env`, `data/` or `storage/`.
4. Commit the files.

### Step 2 — Create the Render web service

1. Go to https://render.com and sign up with GitHub.
2. Click **New +** → **Web Service**.
3. Connect your GitHub repository `luxonixstacks-website`.
4. Use these settings:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Starter (paid) for persistent disk, or Free for a temporary demo.

### Step 3 — Add the persistent disk

1. In the Render service, open **Disks** → **Add Disk**.
2. Name: `luxonix-data`
3. Mount path: `/var/data`
4. Size: 1 GB is enough to start.

### Step 4 — Add environment variables

In Render, open **Environment** and add:

```env
NODE_VERSION=22.5.0
NODE_ENV=production
SITE_URL=https://your-service-name.onrender.com
DB_CLIENT=sqlite
SQLITE_FILE=/var/data/luxonix.sqlite
STORAGE_DIR=/var/data/storage
SMS_PROVIDER=msg91
MSG91_AUTH_KEY=your_msg91_auth_key
MSG91_SENDER_ID=LUXONX
MSG91_TEMPLATE_ID=your_msg91_template_id
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=luxonixstacks@gmail.com
SMTP_PASS_NEW=your_16_character_gmail_app_password
MAIL_FROM=Luxonixstacks Website <luxonixstacks@gmail.com>
MAIL_TO=luxonixstacks@gmail.com
```

Replace `your-service-name` after Render shows your address. Replace the MSG91 and Gmail values with your real keys. Never share them.

### Step 5 — Deploy

1. Click **Create Web Service** or **Deploy**.
2. Wait for the build to finish.
3. Open the Render URL on your mobile phone.
4. MD portal: add `/portal` to the URL.

### Step 6 — Optional custom domain

1. Buy a domain, for example `luxonixstacks.com`.
2. In Render, open **Settings** → **Custom Domains** → **Add Custom Domain**.
3. Add the DNS records Render shows at your domain provider.
4. Wait for HTTPS to become active.

---

## If you do not want to use GitHub

Use a VPS such as Hostinger or DigitalOcean:

1. Buy a small Ubuntu VPS.
2. Install Node.js 22 and Docker.
3. Upload the project folder.
4. Run `docker compose up -d` or `node server.js` behind Nginx/Caddy.
5. Point your domain to the VPS IP.

This takes more technical work than Render.
