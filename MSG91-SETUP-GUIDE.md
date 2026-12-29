# MSG91 Setup Guide — Real SMS OTP for Internship Certificate Verification

This guide explains how to create a MSG91 account, get your **Auth Key** and **Template ID**, and paste them into the website's `.env` file so OTP SMS is sent to the candidate's registered mobile number.

---

## Before you start

You need:

- A valid email address and mobile number for MSG91 signup.
- Business details for MSG91 KYC.
- For SMS to Indian mobile numbers: DLT registration (TRAI / telecom requirement). MSG91 guides you through this in the dashboard.
- Access to the website folder on the computer/server where the site runs.

---

## Step 1 — Create a MSG91 account

1. Open **https://msg91.com**.
2. Click **Sign Up** / **Get Started**.
3. Enter your name, email address and mobile number.
4. Verify your email and mobile number with the OTP sent by MSG91.
5. Log in to the MSG91 dashboard.

---

## Step 2 — Complete KYC and DLT registration

1. In the MSG91 dashboard, open **KYC** / **Account Verification**.
2. Submit the required business details and documents for Luxonixstacks LLP.
3. For Indian SMS, open the **DLT** section in MSG91.
4. Complete:
   - **Entity registration** for Luxonixstacks LLP.
   - **Sender ID** registration (6 characters, for example `LUXONX`).
   - **Template registration** (done in Step 4 below).
5. Wait for approval. Indian SMS delivery will not work until DLT is approved.

> Note: The exact menu names in MSG91 may change slightly. Look for **KYC**, **DLT**, **SMS**, **Templates**, **API Keys** or **Auth Key** in the left menu.

---

## Step 3 — Get your MSG91 Auth Key

1. In the MSG91 dashboard, open **Settings** → **API Keys** (or **Auth Key**).
2. Create a new key if needed, for example: `Luxonixstacks Website OTP`.
3. Copy the **Auth Key**.
4. Keep it private. Do not share it on WhatsApp, email or chat.

This value goes into `.env` as `MSG91_AUTH_KEY`.

---

## Step 4 — Create the OTP template and get the Template ID

1. In the MSG91 dashboard, open **SMS** → **Templates** (or **OTP** → **Templates**).
2. Click **Create Template** / **Add Template**.
3. Choose **Transactional** or **OTP** template type.
4. Select or enter the sender ID approved in DLT (for example `LUXONX`).
5. Use this template content, keeping `{{otp}}` exactly as the variable:

```text
{{otp}} is your Luxonixstacks internship certificate verification OTP. Valid for 10 minutes. Do not share it with anyone.
```

6. Submit the template for approval.
7. After approval, open the template and copy the **Template ID**.
8. Keep the Template ID safe.

This value goes into `.env` as `MSG91_TEMPLATE_ID`.

---

## Step 5 — Paste the values into the `.env` file

1. Open the website folder:

```text
luxonixstacks-website/
```

2. Find the file named `.env`.
   - If `.env` does not exist, copy `.env.example` and rename the copy to `.env`.
3. Open `.env` in Notepad (Windows) or any text editor.
4. Find the SMS section and paste your values:

```env
SMS_PROVIDER=msg91
MSG91_AUTH_KEY=paste_your_auth_key_here
MSG91_SENDER_ID=LUXONX
MSG91_TEMPLATE_ID=paste_your_template_id_here
```

Replace:

- `paste_your_auth_key_here` with the Auth Key from Step 3.
- `LUXONX` with your approved 6-character DLT sender ID.
- `paste_your_template_id_here` with the Template ID from Step 4.

5. Save the file.

> Security: never share `.env` or commit it to GitHub. It contains private keys.

---

## Step 6 — Restart the website

Stop the running server (press `Ctrl + C` in the server window), then start it again:

```bash
node server.js
```

Or on Windows, double-click `start-local.bat`.

---

## Step 7 — Test the OTP

1. Open the website and go to **Verify** (`/verify`).
2. Enter the internship certificate number, for example:

```text
LXS-INT-2026-0001
```

3. Click **Send OTP**.
4. The OTP should be sent by SMS to the mobile number saved on that certificate.
5. Enter the 6-digit OTP and click **Verify OTP**.
6. The internship details should appear.

---

## If SMS does not arrive

Check these in order:

1. **MSG91 dashboard → SMS logs / Delivery reports** — see whether MSG91 accepted the message.
2. **DLT approval** — sender ID and template must be approved for Indian numbers.
3. **Template variable** — the template must contain `{{otp}}`.
4. **Sender ID** — `MSG91_SENDER_ID` must match the approved 6-character sender ID.
5. **Mobile number format** — the certificate record must have a valid 10-digit Indian mobile number.
6. **Auth Key** — confirm there are no extra spaces when pasting into `.env`.
7. **Server restart** — restart the server after changing `.env`.
8. **MSG91 balance** — check that your MSG91 account has sufficient balance.

If the website shows an SMS error, the error message from MSG91 is also written to the server log window.

---

## Demo mode

If `SMS_PROVIDER=demo`, or if MSG91 values are missing, the website shows a **Demo OTP** on the verification page. No real SMS is sent in demo mode. This is only for preview and testing.
