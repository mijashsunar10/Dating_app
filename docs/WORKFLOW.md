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

## 2. Free vs paid (draft, to be confirmed)

| Feature | Free | Premium (about Rs 499/month, Rs 1,199 for 3 months) |
|---|---|---|
| Browse and swipe | 25 profiles a day | Unlimited |
| Profile list | First 10 profiles, the rest blurred | Full list and all filters (caste, language, city, age) |
| Who liked you | Shown blurred, as a count only | Full list |
| Chat | Only after a match, and only the first 3 messages per match | Unlimited, and can message before matching |
| Rewind, incognito | No | Yes |

**Coins** (anyone can buy): Super Like, Boost (top of the list for 30 minutes), unlocking one chat.

All limits are enforced on the **server**, never only in the UI.

## 3. Tech stack

- **Frontend:** the existing Next.js app (check `node_modules/next/dist/docs/` before writing code, see AGENTS.md). Website pages plus `/discover`, `/matches`, `/chat` and `/premium`.
- **Backend (decided):** Supabase for the Postgres database, login, photo storage and realtime chat. Next.js API routes handle payments and the free/paid limits.
- **Payments:** eSewa test mode first (no real money), then Khalti. Every payment is checked server-side with Khalti or eSewa before Premium is turned on.
- **Database tables:** users, profiles, photos, likes, matches, messages, subscriptions, payments, coin balances, reports and blocks.

## 4. User flow

1. Sign up with phone or email.
2. Build a profile: photos, prompts and interests.
3. Selfie check to get the blue tick.
4. Discover: swipe, using the free daily limit.
5. Match: both people like each other.
6. Chat: the first 3 messages are free, then a "Go Premium" prompt.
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

- ~~Supabase, or our own server?~~ Supabase (decided 2026-11-29).
- Are Rs 499/month and 3 free messages per match right, or should chat be fully paid after a match?

## 7. Setup

1. Create a free project at https://supabase.com.
2. In the SQL Editor, run `supabase/migrations/0001_profiles.sql`, then `0002_app.sql`.
3. Copy `.env.example` to `.env.local` and fill in the URL, publishable key and secret key (Project Settings → API Keys).
4. Authentication → URL Configuration: Site URL `http://localhost:3000`, and add `http://localhost:3000/auth/callback` to Redirect URLs.
5. For quicker testing, turn off "Confirm email" (Authentication → Sign In / Providers → Email).
6. `npm run dev`, then sign up at `/signup`.
7. Make yourself admin: run the `update public.profiles set is_admin = true ...` line at the bottom of `0002_app.sql` with your email. Then open `/admin`.

**eSewa test payment:** works without any keys (eSewa's public test merchant). On the eSewa page use ID 9806800001, password Nepal@123, MPIN 1122, OTP 123456.
**Khalti test payment:** add `KHALTI_SECRET_KEY` from https://test-admin.khalti.com.
**Going live:** set `ESEWA_ENV=production` with your eSewa merchant code and secret, `KHALTI_ENV=production` with the live key, and `NEXT_PUBLIC_SITE_URL` to the real domain.

## 8. Where things are

- Database, limits and prices: `supabase/migrations/0002_app.sql` (numbers must match `src/lib/catalog.ts`).
- Pages: `/discover`, `/matches`, `/chat`, `/chat/[id]`, `/premium`, `/profile`, `/admin`.
- Payments: `src/lib/payments/` and `src/app/payment/` (every payment is confirmed with eSewa or Khalti on the server before anything is given).
- Server actions: `src/lib/actions/`.
