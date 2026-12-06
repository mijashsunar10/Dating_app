# Amora: Product Workflow & Build Plan

The master plan for the dating app. We build it one phase at a time.
Update the **Status** column as phases finish.

## 1. What we copy from the four apps

| App | Worth copying | Free vs paid |
|---|---|---|
| Tinder | Swipe cards, chat only after a match, Boosts, Super Likes | Free swipes with a daily limit. Paid: see who liked you, unlimited likes, rewind, passport |
| Badoo | Shows who viewed or liked you, coins for single actions | Credits for spotlight and extra visibility, plus a premium plan |
| Milyo (Nepal) | Selfie check with a blue tick, caste and language filters, photos blurred until you like someone, incognito mode | Free with daily limits. Premium can message without matching. Women get some features free |
| Timrai (Nepal) | Request-based: send a request to see the full profile, chat after it's accepted, private by default | Not stated |

**Our approach:** Tinder-style swiping, Milyo-style verification and privacy, and a Badoo-style mix of plans and coins, paid with **Khalti and eSewa**.

## 2. Free vs paid (decided 2026-12-06)

| Feature | Free | Premium (about Rs 499/month, Rs 1,199 for 3 months) |
|---|---|---|
| Browse and swipe | 5 profiles a day (login needed first) | Unlimited |
| Profile list | First 5 profiles, the rest blurred | Full list and all filters (caste, language, city, age) |
| Who liked you | Shown blurred, as a count only | Full list |
| Chat | No chat (unlock one chat with coins, or go Premium) | Unlimited, and can message before matching |
| Rewind, incognito | No | Yes |

**Coins** (anyone can buy): Super Like, Boost (top of the list for 30 minutes), unlocking one chat.

All limits are enforced on the **server**, never only in the UI.

## 3. Tech stack

- **Frontend:** the existing Next.js app (check `node_modules/next/dist/docs/` before writing code, see AGENTS.md). Website pages plus `/discover`, `/matches`, `/chat` and `/premium`.
- **Backend (decided):** our own PostgreSQL (managed in pgAdmin), with our own email/password login, photo uploads saved on the server, and chat that checks for new messages every 3 seconds. Works on cPanel or any Node.js host. (Supabase was tried first and dropped on 2026-11-29.)
- **Payments:** eSewa test mode first (no real money), then Khalti. Every payment is checked server-side with Khalti or eSewa before Premium is turned on.
- **Database tables:** users, profiles, photos, likes, matches, messages, subscriptions, payments, coin balances, reports and blocks.

## 4. User flow

1. Sign up with phone or email.
2. Build a profile: photos, prompts and interests.
3. Selfie check to get the blue tick.
4. Discover: swipe, using the free daily limit.
5. Match: both people like each other.
6. Chat: paid only. Free users see a "Go Premium" prompt (or unlock one chat with coins).
7. Pay with Khalti or eSewa; the server checks the payment and turns Premium on.
8. Safety: report, block and share a date plan with a friend.
9. Admin panel: review reports and verifications, and see payments.

## 5. Build phases

| # | Phase | What it covers | Status |
|---|---|---|---|
| 0 | Website | Home, How it works, Stories, Safety, FAQ, Discover (demo data) | Done |
| 1 | Login and database | Supabase setup, sign-up and login, saving profiles | Done |
| 2 | Real profiles | Onboarding screens and photo upload; Discover shows real users | Done |
| 3 | Likes and matches | Saving swipes, match detection, Matches page | Done |
| 4 | Chat | Realtime messages between matched users | Done |
| 5 | Free/paid limits | Daily swipe limit, blurred list, 3-message cap (server-side) | Done |
| 6 | Payments | Premium page, Khalti and eSewa in test mode, server-side check, Premium turned on | Done (eSewa test mode; Khalti needs a test key) |
| 7 | Coins | Buying coins, Super Like, Boost, unlocking a chat | Done |
| 8 | Safety and verification | Selfie check, report and block | Done (selfie is reviewed by an admin) |
| 9 | Admin panel and going live | Admin pages; real Khalti and eSewa merchant keys (needs a registered business) | Admin done; going live needs real merchant keys |

## 6. Open decisions

- ~~Supabase, or our own server?~~ Our own PostgreSQL (decided 2026-11-29).
- ~~Free messages per match?~~ Chat is fully paid; free users get 5 profiles a day (decided 2026-12-06).

## 7. Setup

1. Make sure PostgreSQL is running (pgAdmin connects to it).
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/amora`.
3. Run `npm run db:setup`. It creates the `amora` database and all tables (safe to run again).
4. `npm run dev`, then sign up at `/signup`.
5. Make yourself admin in pgAdmin's Query Tool:
   `update profiles set is_admin = true where id = (select id from users where email = 'you@example.com');`
   Then open `/admin`.

**eSewa test payment:** works without any keys (eSewa's public test merchant). On the eSewa page use ID 9806800001, password Nepal@123, MPIN 1122, OTP 123456.
**Emails (password reset):** without `SMTP_HOST` the email is printed in the `npm run dev` terminal. For real emails set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM` (Gmail: smtp.gmail.com, port 587, an app password).
**Khalti test payment:** add `KHALTI_SECRET_KEY` from https://test-admin.khalti.com.
**Going live:** set `ESEWA_ENV=production` with your eSewa merchant code and secret, `KHALTI_ENV=production` with the live key, and `NEXT_PUBLIC_SITE_URL` to the real domain. Back up the database and the `uploads` folder.

## 8. Where things are

- Database, limits and prices: `db/schema.sql` (numbers must match `src/lib/catalog.ts`).
- Login and sessions: `src/lib/auth.ts`. Password reset: `/forgot-password` and `/reset-password`, emails sent by `src/lib/mailer.ts`. Database connection: `src/lib/db.ts`.
- Photo uploads: `src/app/api/upload/route.ts`, served by `src/app/media/[...path]/route.ts`, stored in `uploads/`.
- Pages: `/explore` (main header), `/privacy`, `/terms`, `/discover`, `/matches`, `/chat`, `/chat/[id]`, `/premium`, `/profile`, `/admin`.
- Payments: `src/lib/payments/` and `src/app/payment/` (every payment is confirmed with eSewa or Khalti on the server before anything is given).
- Server actions: `src/lib/actions/`.

## 9. Remaining features (after phase 9)

| # | Feature | Status |
|---|---|---|
| 1 | Forgot or reset password | Done |
| 2 | Phone sign-up | To do |
| 3 | Caste and language filters | To do |
| 4 | Share a date plan with a friend | To do |
| 5 | Email verification at sign-up | Done |

| 6 | Privacy and Terms pages, Delete my account | Done |
| 7 | Rate limits on login, sign-up and password reset | Done |
| 8 | Explore page in the main header | Done |
| 9 | cPanel deploy (`server.js`, `docs/DEPLOY-CPANEL.md`) | Done |

Khalti and eSewa stay in test mode for now.

## 10. Going live

Follow `docs/DEPLOY-CPANEL.md`. Never run `db:seed` on the live database (it refuses); `db:clear-demo` removes demo accounts.
