# Luxonixstacks IT Solutions — Corporate Website & Managing Director Portal

A complete, production-structured website for **Luxonixstacks LLP** with a premium public site, certificate verification, careers and internship applications, an approval-based document room, and an individual managing-director portal.

The design is original and built for Luxonixstacks. It is not affiliated with, or copied from, HCL, Zoho, Infosys or Wipro.

---

## 1. What is included

| Area | What works |
| --- | --- |
| Public website | Home, Services, Software solutions, About, Certifications, Leadership, Google reviews/Maps, Contact, Careers, Document access, Certificate verification, 404 |
| Branding | Logo supplied by you, processed into header mark, full logo, favicon and social cover |
| Contact details | Mallur, Salem, Tamil Nadu 636203 · luxonixstacks@gmail.com · +91 93423 20225 |
| Certifications | MCA, MSME, ISO 9001:2015 (Non-IAF) and Startup India — each with a public verification code |
| Managing Director portal | Individual logins for Raguram SK, Logeshwaran M and Jeevika K |
| Enquiries | Contact form saved to SQL, emailed to luxonixstacks@gmail.com, manageable in the portal |
| Careers | Job openings, job/internship applications, resume upload, saved to SQL, emailed to luxonixstacks@gmail.com |
| Visitors | Server-side page-view recording with unique visitor cookie, charts, top pages, CSV export |
| Certificates | Add/edit/delete records, change status; public verification updates immediately |
| Team profiles | Edit names, titles, bios and upload/remove partner photos; shown on the website |
| Website content | Edit hero copy, about, stats, why-us cards, services, software cards, reviews/Maps links and SEO from the portal |
| Document room | MDs upload files; external users request access; only MDs can approve/reject; approved users receive a secure, expiring, download-limited link |
| Emails | All notifications are generated and stored; sent through Gmail SMTP when an App Password is configured |
| Data exports | CSV for enquiries, applications, visitors and download requests; full JSON backup (MD only) |
| Security | Scrypt-hashed passwords, HTTP-only session cookies, login/form rate limits, role checks, upload type validation, CSP, audit log |
| Database | SQLite by default (zero setup) and MySQL 8 support through `DB_CLIENT=mysql` |
| Storage | Local disk by default and S3-compatible cloud storage (AWS S3, Cloudflare R2, MinIO) through environment settings |

---

## 2. Run it locally

### Requirements

- **Node.js 22.5 or newer** (Node.js 24 LTS recommended). The local database uses Node's built-in `node:sqlite`, so **no `npm install` is needed for SQLite mode**.
- No MySQL server is needed for the default local mode.

### Start

```bash
# from the project folder
cp .env.example .env        # Windows: copy .env.example .env
node server.js
```

Or use the helper:

```bash
./start-local.sh            # macOS / Linux
start-local.bat             # Windows
```

Open:

- Website: <http://localhost:3000>
- Certificate verification: <http://localhost:3000/verify>
- Careers: <http://localhost:3000/careers>
- Document access: <http://localhost:3000/documents>
- Managing Director portal: <http://localhost:3000/portal>

The first start creates `data/luxonix.sqlite`, seeds the three managing directors, four certificate records, three job openings, default website content and a company profile PDF in the document room.

### Managing Director logins

| Partner | Name | Login ID | Initial password |
| --- | --- | --- | --- |
| Partner 1 | Raguram SK | `partner1` (or `raguram`) | `Anu25@` |
| Partner 2 | Logeshwaran M | `partner2` (or `logeshwaran`) | `Logesh21@` |
| Partner 3 | Jeevika K | `partner3` (or `jeevika`) | `Jeevika17@` |

You can also type the full name (for example `Logeshwaran M` or `Raguram SK`).

> **Change these initial passwords after your first login** from **Password** in the portal header. Passwords are stored only as scrypt hashes. The plain-text values above exist only in the seed script so the first run can create the accounts.

### Certificate verification codes

| Certificate / registration | Verification code |
| --- | --- |
| MCA registration | `LXS-MCA` |
| MSME registration | `LXS-MSME` |
| ISO 9001:2015 (Non-IAF) | `LXS-ISO-9001-2015` |
| Startup India recognition | `LXS-STARTUP-INDIA` |

The codes are public registry identifiers, not secret credentials. Add the actual certificate/registration numbers, issue dates and validity dates in **Portal → Certificates** whenever you want them displayed.

### Partner photos

No partner photographs were supplied with the brief, so the website shows premium monogram avatars (`RS`, `LM`, `JK`) instead of inventing faces. Each managing director can upload their own photo from **Portal → Managing directors → Edit profile & photo**. It appears in the Leadership section immediately.

---

## 3. Email delivery (Gmail SMTP)

By default `SMTP_PASS` is empty, so the app runs in **outbox mode**:

- Every email is saved in the `mails` table and shown under **Portal → Email outbox**.
- A copy is written to `storage/outbox/*.eml` (or the configured S3 bucket).
- Nothing is sent to real recipients until SMTP is configured.

To send real email from `luxonixstacks@gmail.com`:

1. Enable 2-Step Verification on the Google account.
2. Create a Google **App Password** (Google Account → Security → App passwords).
3. Put it in `.env` (never use your normal Gmail password):

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=luxonixstacks@gmail.com
SMTP_PASS=your_16_character_app_password
# Or use SMTP_PASS_NEW=your_16_character_app_password if that is the secret name in hosting.
MAIL_FROM=Luxonixstacks Website <luxonixstacks@gmail.com>
MAIL_TO=luxonixstacks@gmail.com
```

4. Restart the server.

Emails generated:

- New enquiry → `luxonixstacks@gmail.com`
- New job/internship application → `luxonixstacks@gmail.com`
- New document download request → `luxonixstacks@gmail.com`
- Request received → requester
- Request approved (with secure download link) → requester
- Request rejected (with reason) → requester

If SMTP fails, the email is kept in the outbox with its error so a managing director can retry it from the portal.

---

## 4. MySQL and cloud storage

### Option A — MySQL on your machine

```bash
npm install                 # installs mysql2
```

Create a database and user, then set in `.env`:

```env
DB_CLIENT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=luxonix
DB_PASSWORD=your_database_password
DB_NAME=luxonixstacks
```

Start normally with `node server.js`. Tables are created automatically on first start, and the same seed data is inserted. All timestamps are stored as ISO strings and all IDs are integers, so both SQLite and MySQL behave the same.

### Option B — Docker Compose (app + MySQL 8)

```bash
cp .env.example .env
# set DB_PASSWORD and any other values in .env
docker compose up --build
```

The site is available at <http://localhost:3000>. MySQL data is kept in the `db_data` volume; uploads are kept in `./storage`.

### Cloud storage (S3-compatible)

Uploaded resumes, partner photos, documents and outbox `.eml` copies use the storage adapter in `lib/storage.js`. To use a cloud bucket instead of local disk:

```env
STORAGE_DRIVER=s3
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=luxonixstacks-storage
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_FORCE_PATH_STYLE=false
```

Works with Cloudflare R2, AWS S3 and MinIO. The adapter signs requests with AWS Signature Version 4 using Node's built-in crypto and fetch — no extra SDK is required. With `STORAGE_DRIVER=local` (default), files live in `./storage`.

The database stores metadata and file keys; files themselves live in storage. A **Full JSON backup** from **Portal → Audit & backup** contains database records but not the binary files, so back up your storage folder/bucket separately.

### Reset local data

Stop the server, delete `data/luxonix.sqlite` (and the generated `storage` files if you want a clean document room), then start again. The seed runs again with the initial passwords.

---

## 5. Google Maps reviews

The website embeds a Google Map for Mallur, Salem and links to Google Maps for reviews. It **does not invent ratings or testimonials**.

To show live rating and reviews from your Google Business Profile:

1. Create a Google Cloud project and enable **Places API (New)**.
2. Create an API key and restrict it to the Places API.
3. Find your Place ID with Google's Place ID Finder.
4. Set in `.env`:

```env
GOOGLE_MAPS_API_KEY=...
GOOGLE_PLACE_ID=ChIJ...
```

Alternatively, a managing director can paste the Place ID in **Portal → Website content → Reviews & SEO**. When both values exist, the site fetches the live rating and up to six reviews (cached for 30 minutes). Without them, the site shows a clean “Read reviews on Google” card with the Maps link. The Google Maps link and embed URL are editable in the portal.

---

## 6. How the document approval workflow works

1. A managing director uploads a file in **Portal → Document room** and sets it to **Requestable** (or **Private**, which hides it from the public list).
2. A visitor opens `/documents`, selects **Request download**, and submits their name, email, phone, organisation and purpose.
3. The request is stored as `pending`. A notification is emailed to `luxonixstacks@gmail.com` and a confirmation is emailed to the requester.
4. A managing director reviews it under **Portal → Download approvals** and selects **Approve** or **Reject**.
5. On approval, the backend generates a random token, stores only its SHA-256 hash for verification, sets a 7-day expiry (download limit is chosen by the MD, default 3) and emails the link to the requester. The requester can also see the link on `/documents` by entering the reference and email.
6. Each download increments counters on the request and document. Once expired or exhausted, the link stops working.
7. Managing directors can always download documents directly from the portal. Deleting a document also removes its pending/completed requests and stored file.

---

## 7. Portal guide

| Section | What a managing director can do |
| --- | --- |
| Overview | KPIs, 14-day visitor chart, recent enquiries/applications/requests, quick actions |
| Enquiries | Search/filter, view full requirement, change status, add internal notes, delete, export CSV |
| Applications | Filter by job/internship/status, view candidate details and cover note, download resume, update status, add notes, delete, export CSV |
| Visitor insights | 7/30/90-day views and unique visitors, daily chart, top pages, recent visits, export CSV |
| Job openings | Add/edit/delete roles and open/close them; changes publish to `/careers` immediately |
| Certificates | Add/edit/delete verification records and change status; `/verify` updates immediately |
| Managing directors | Edit each partner’s name, title, bio, email, order, active flag and photo; change own password |
| Document room | Upload up to 20 MB, edit metadata/visibility, replace file, download, delete |
| Download approvals | Approve with a download limit, reject with a reason, copy the secure link, view request history, export CSV |
| Website content | Edit brand/contact details, homepage, stats, why-us cards, services, software, reviews/Maps, SEO; publish live |
| Email outbox | See every generated email, read it, resend it, see SMTP configuration status |
| Audit & backup | Download CSV exports and full JSON backup; view the latest 200 audit events |

All portal APIs require a valid managing-director session. Role checks are enforced server-side, not just in the UI.

---

## 8. Project structure

```
.
├── server.js                 HTTP server, static files, security headers, sitemap/robots
├── lib/
│   ├── config.js             .env loader and configuration
│   ├── db.js                 SQLite / MySQL adapter
│   ├── schema.js             Table definitions for both databases
│   ├── defaults.js           Default website content, certificates, team, jobs
│   ├── seed.js               First-run seed
│   ├── auth.js               Sessions, scrypt passwords, rate limits, audit
│   ├── storage.js            Local and S3-compatible storage adapter
│   ├── mailer.js             SMTP delivery + outbox fallback
│   ├── content.js            Website content merge/save
│   ├── http.js               JSON/multipart parsing and response helpers
│   └── utils.js              References, hashing, CSV, sanitising helpers
├── routes/
│   ├── public.js             Public API, contact, applications, tracking, downloads, verification
│   ├── auth.js               Login, logout, profile, password
│   └── admin.js              All managing-director portal APIs
├── public/
│   ├── index.html            Homepage
│   ├── verify.html           Certificate verification page
│   ├── careers.html          Careers and application form
│   ├── documents.html        Public document room and status tracking
│   ├── portal.html           Managing Director portal
│   ├── 404.html
│   ├── css/site.css, portal.css
│   ├── js/main.js, verify.js, careers.js, documents.js, portal.js
│   └── assets/               Logo mark, full logo, favicon, social cover
├── scripts/
│   ├── seed.js               Manual seed command
│   ├── smoke-test.js         End-to-end test suite
│   └── generate-profile.py   Rebuilds the seeded company profile PDF
├── seed-assets/              Luxonixstacks-Company-Profile.pdf
├── data/                     SQLite database (created at runtime)
├── storage/                  Uploads, resumes, team photos, outbox (created at runtime)
├── Dockerfile, docker-compose.yml
├── .env.example
└── package.json
```

---

## 9. Testing

```bash
node scripts/smoke-test.js
```

This starts an isolated server on a random port with a temporary database and storage directory, then exercises 72 checks covering public pages, verification, contact, applications, visitor tracking, all three partner logins, lead/application management, certificate/job/team/content editing, document upload, approval, rejection, secure download, exports, backup, outbox emails, password change and logout. It does not touch your real database.

For verbose server output:

```bash
SMOKE_VERBOSE=1 node scripts/smoke-test.js
```

---

## 11. Real SMS OTP for internship certificate verification

The public verification page uses a two-step flow:

1. Candidate enters the internship certificate number.
2. A 6-digit OTP is sent to the mobile number registered on that certificate.
3. After the OTP is verified, the internship details are shown.

Without an SMS provider the app runs in **demo mode**: the OTP is shown on screen as “Demo OTP (SMS gateway not configured)” so the flow can be tested. No real SMS is sent in demo mode.

### Option A — MSG91 (recommended for India)

1. Create an account at https://msg91.com and complete KYC / DLT registration for transactional SMS in India.
2. Create an OTP/transactional SMS template containing the variable `{{otp}}` (for example: `{{otp}} is your Luxonixstacks internship certificate verification OTP. Valid for 10 minutes.`).
3. Copy your **Auth Key** from the MSG91 dashboard.
4. Set these values in `.env`:

```env
SMS_PROVIDER=msg91
MSG91_AUTH_KEY=your_msg91_auth_key
MSG91_SENDER_ID=LUXONX
MSG91_TEMPLATE_ID=your_template_id
```

5. Restart the server: `node server.js`.
6. Open `/verify`, enter `LXS-INT-2026-0001` and confirm the SMS arrives on the registered mobile number.

### Option B — Twilio

1. Create a Twilio account at https://www.twilio.com and buy/verify a sender number (or use a Messaging Service).
2. For Indian recipients, complete DLT registration in Twilio (required by Indian telecom rules for SMS to +91 numbers).
3. Set these values in `.env`:

```env
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_FROM=+1XXXXXXXXXX
# Or use a Messaging Service instead of TWILIO_FROM:
# TWILIO_MESSAGING_SERVICE_SID=MGXXXXXXXX
```

4. Restart the server and test the same way.

### Notes

- The OTP is valid for 10 minutes, can be used once, and allows a maximum of 5 incorrect attempts.
- The full mobile number is never shown before OTP verification; only the last 4 digits are shown.
- If the SMS provider returns an error, the verification page shows the error and the server logs it. Check the provider dashboard for DLT/template/sender approval status.
- To force demo mode even if credentials are present, set `SMS_PROVIDER=demo`.

---

## 10. Going live — checklist

1. Set `NODE_ENV=production` and `SITE_URL=https://your-domain`.
2. Put the app behind HTTPS (Nginx, Caddy, Traefik or your hosting provider). Session cookies are marked `Secure` in production.
3. If behind a reverse proxy, set `TRUST_PROXY=1` so rate limits and visitor IPs use `X-Forwarded-For`.
4. Change all three initial managing-director passwords.
5. Configure `SMTP_PASS` and send a test enquiry.
6. Configure MySQL (`DB_CLIENT=mysql`) and S3-compatible storage for a multi-instance deployment; SQLite + local storage is fine for a single small server.
7. Set `GOOGLE_MAPS_API_KEY` and `GOOGLE_PLACE_ID` for live Google reviews.
8. Schedule regular backups of the database and the storage folder/bucket (the portal JSON backup is manual and excludes binary files).
9. Update certificate numbers, dates and partner photos from the portal.
10. Keep `.env`, `data/` and `storage/` out of source control (see `.gitignore`).

### Known limits

- Real email requires a Gmail App Password; without it the outbox mode is used by design.
- Live Google reviews require a Places API key and Place ID; without them the site links to Google Maps and shows no invented ratings.
- Cloud storage requires bucket credentials; local storage is the default.
- There is no payment gateway or public customer login in this scope — the portal is for managing directors, and external parties use document-request tracking and OTP-based internship certificate verification without an account.
- This is a single-server Node application; for horizontal scaling use MySQL and S3-compatible storage, and run a shared rate-limit store if needed.

---

## 11. Deployment

### Vercel

The repository includes `vercel.json` and `api/index.js` for Vercel. Import `skraguram927-glitch/luxonixstacks-website` at https://vercel.com/new, choose **Framework Preset: Other**, add the environment variables, and deploy. Full step-by-step instructions are in [`HOSTING-GUIDE.md`](HOSTING-GUIDE.md).

Vercel uses an ephemeral `/tmp` filesystem, so SQLite and uploaded files reset on redeploy/restart. For permanent data, configure external MySQL and S3-compatible storage.

### Render

`render.yaml` and `Dockerfile` support a Render Docker web service with a persistent disk. See [`HOSTING-GUIDE.md`](HOSTING-GUIDE.md) for the Render steps.
