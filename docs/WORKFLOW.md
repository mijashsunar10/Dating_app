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
| 1 | Login and database | Supabase setup, sign-up and login, saving profiles | Code done; needs a Supabase project (see Setup) |
| 2 | Real profiles | Onboarding screens and photo upload; Discover shows real users | Not started |
| 3 | Likes and matches | Saving swipes, match detection, Matches page | Not started |
| 4 | Chat | Realtime messages between matched users | Not started |
| 5 | Free/paid limits | Daily swipe limit, blurred list, 3-message cap (server-side) | Not started |
| 6 | Payments | Premium page, Khalti and eSewa in test mode, server-side check, Premium turned on | Not started |
| 7 | Coins | Buying coins, Super Like, Boost, unlocking a chat | Not started |
| 8 | Safety and verification | Selfie check, report and block | Not started |
| 8b | G2Bulk supplier | Sell game top-ups / gift cards through G2Bulk's API (purpose still to be decided, see Open decisions) | Not started |
| 9 | Admin panel and going live | Admin pages; real Khalti and eSewa merchant keys (needs a registered business) | Not started |

## 6. Open decisions

- ~~Supabase, or our own server?~~ Supabase (decided 2026-11-29).
- **G2Bulk** (https://g2bulk.com): wholesale game top-ups and gift cards. What is it for in the app: buying our coins, sending gifts to matches, or a separate top-up store? Its API docs are only in the dashboard after signup, so we need those docs (never paste the API key in chat; it goes in `.env.local`). It takes **crypto only**, and Nepal Rastra Bank has declared crypto illegal in Nepal, so check the legal side first. Planned flow: user pays with eSewa → server checks the payment → server orders from G2Bulk with the secret key → G2Bulk webhook marks it done → user gets the code.
- Are Rs 499/month and 3 free messages per match right, or should chat be fully paid after a match?

## 7. Setup (Phase 1)

1. Create a free project at https://supabase.com.
2. In the SQL Editor, run `supabase/migrations/0001_profiles.sql`.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key (Project Settings → API Keys).
4. Authentication → URL Configuration: set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to Redirect URLs.
5. For quicker testing, you can turn off "Confirm email" under Authentication → Sign In / Providers → Email.
6. `npm run dev`, then open `/signup`.

Pages: `/signup`, `/login`, `/profile` (needs login). Code lives in `src/lib/supabase/`, `src/lib/auth.ts`, `src/lib/actions/`, `src/proxy.ts`.
