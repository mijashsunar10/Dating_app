# Going live on cPanel

Amora runs on any cPanel host that has **Setup Node.js App** (Node 20.9 or newer) and **PostgreSQL Databases**.
Ask the host first if you are not sure; MySQL-only hosts will not work.

## 1. Before you start (on your computer)

1. `npm run build`: it must finish with no errors.
2. Get these ready:
   - Your domain, with SSL (cPanel → SSL/TLS Status → run AutoSSL). The site must open on `https://`.
   - An email account for the site, for example `noreply@yourdomain.com` (cPanel → Email Accounts). Its SMTP details are shown under "Connect Devices".
   - A support email, for example `support@yourdomain.com`.

## 2. Database

1. cPanel → **PostgreSQL Databases**: create a database (for example `amora`) and a user with a strong password, then add the user to the database with **all privileges**.
   cPanel adds your account name in front, so the real names look like `cpuser_amora` and `cpuser_amorauser`.
2. Your connection line is:
   `postgres://cpuser_amorauser:PASSWORD@localhost:5432/cpuser_amora`
   (If the password has symbols like `@` or `#`, replace them: `@` → `%40`, `#` → `%23`.)
3. The host's PostgreSQL must be version 13 or newer (shown in phpPgAdmin). If it is older, ask the host to upgrade.

## 3. Upload the code

Upload everything **except** `node_modules`, `.next`, `uploads` and `.env.local` to a folder **outside** `public_html`, for example `/home/cpuser/amora`.
The easiest way: cPanel → Git Version Control → clone the GitHub repo into `/home/cpuser/amora`.

Make a folder for photos, also outside `public_html`: `/home/cpuser/amora-uploads`.

## 4. Create the Node.js app

cPanel → **Setup Node.js App** → Create Application:

| Field | Value |
|---|---|
| Node.js version | 20 or newer (the highest offered) |
| Application mode | Production |
| Application root | `amora` |
| Application URL | your domain |
| Application startup file | `server.js` |

Then add these **environment variables** (same page):

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | the connection line from step 2 |
| `NEXT_PUBLIC_SITE_URL` | `https://yourdomain.com` (no slash at the end) |
| `UPLOAD_DIR` | `/home/cpuser/amora-uploads` |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | `support@yourdomain.com` |
| `SMTP_HOST` | `mail.yourdomain.com` |
| `SMTP_PORT` | `465` (or `587`) |
| `SMTP_USER` | `noreply@yourdomain.com` |
| `SMTP_PASS` | that email account's password |
| `SMTP_FROM` | `Amora <noreply@yourdomain.com>` |
| `ESEWA_ENV` | `test` |
| `KHALTI_ENV` | `test` |
| `KHALTI_SECRET_KEY` | test key from https://test-admin.khalti.com |

Click **Save**, then **Run NPM Install**.

## 5. Build and set up the database

On the Node.js App page, copy the "Enter to the virtual environment" command, open cPanel → **Terminal**, paste it, then run:

```
cd ~/amora
npm run build
npm run db:setup
```

`db:setup` says "Skipping database creation" on cPanel; that is normal (you made the database in step 2).
**Do not run `npm run db:seed` on the live site**: it adds demo people. (It refuses to run there anyway.)
If demo people ever got into the live database: `npm run db:clear-demo`.

If `npm run build` stops with an out-of-memory error, the host is too small to build: build on your computer and upload the `.next` folder into `~/amora`, then continue.

Back on Setup Node.js App, click **Restart**.

## 6. Check it

1. Open `https://yourdomain.com`: the home page loads.
2. Sign up with your own email: the confirmation email arrives (check spam). Click the link.
3. Make yourself admin: cPanel → phpPgAdmin → SQL:
   `update profiles set is_admin = true where id = (select id from users where email = 'you@example.com');`
4. Buy Premium with the eSewa test account (ID 9806800001, password Nepal@123, MPIN 1122, OTP 123456) and check Premium turns on.
5. Test Khalti the same way with a Khalti test wallet.

## 7. After every update

```
cd ~/amora && git pull && npm install && npm run build && npm run db:setup
```
Then **Restart** on the Setup Node.js App page.

## 8. Backups

cPanel → Backup: download a backup of the PostgreSQL database and the `amora-uploads` folder every week.

## Payments

Payments stay in **test mode** (no real money) until you have eSewa and Khalti merchant accounts.
For real money later: `ESEWA_ENV=production` with your merchant code and secret, `KHALTI_ENV=production` with the live key, then Restart.
