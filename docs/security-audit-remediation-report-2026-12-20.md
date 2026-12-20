# QuizliAI Web App & iOS Backend — Security Audit Remediation Report

**Date:** 2026-12-20
**Repository:** `quizlia_landing` (`main` @ `efbbb4f`, pushed to `origin/main`)
**Firebase Project:** `quailizy` (`firestore.rules` compiled and released to Cloud Firestore)
**Source Audit:** Fullstack / Security / Product Audit (`#1–#14`, dated 2026-12-20)

---

## Executive Summary

All 14 findings from the security and product audit were verified directly against `quizlia_landing` `main`. Six items were already remediated in earlier commits (`b83de30` and `0d76101`). The seven remaining actionable items (`#4`, `#6`, `#7`, `#8`, `#9`, `#10`, `#12`) were implemented, unit-tested, built cleanly, pushed to `origin/main` in commit `efbbb4f`, and released to Cloud Firestore (`quailizy`).

- **Code & Rules Status:** Complete and deployed (`129/129` unit tests passing, `0` TypeScript errors, `0` ESLint errors, `87/87` production routes built).
- **Only Manual Action Remaining:** Flip `APP_CHECK_ENFORCE=1` in Netlify environment variables once live iOS App Attest tokens show clean traffic in Firebase Console (Finding `#1`).
- **Backlog:** Two-tab checkout race (Finding `#14`), already mitigated for rapid double-taps by a 30-second Stripe idempotency key.

---

## Findings Matrix (`#1–#14`)

| # | Finding | Severity | Status | Commit | Key Files |
|---|---------|----------|--------|--------|-----------|
| 1 | App Check log-only + unmetered Gemini uploads | Critical | **Partial (Config)** | `0d76101` | [upload/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/upload/route.ts), [caller.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/caller.ts) |
| 2 | `/api/generate` called paid transcript API before auth | Critical | **Already Fixed** | `0d76101` | [generate/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/generate/route.ts) |
| 3 | Signed-in users could list all `promoCodes` | Critical | **Already Fixed** | `b83de30` | [firestore.rules](file:///Users/apphubusa/Documents/quizlia_landing/firestore.rules) |
| 4 | Lapsed iOS subscription stayed paid-tier forever | High | **Fixed Now** | `efbbb4f` | [quota.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.ts), [budget.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/budget.ts), [checkout/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/stripe/checkout/route.ts), [ios/entitlements/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/entitlements/route.ts), [firebaseSubscription.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/firebaseSubscription.ts) |
| 5 | Free-tier lifetime `chatTotal` cap client-resettable | High | **Already Fixed** | `b83de30` | [firestore.rules](file:///Users/apphubusa/Documents/quizlia_landing/firestore.rules) |
| 6 | Promo "1 month of Pro" ignored by server meters | High | **Fixed Now** | `efbbb4f` | [quota.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.ts), [exam-lens/rank/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/exam-lens/rank/route.ts) |
| 7 | Failed AI calls burned credits for signed-in accounts | Medium | **Fixed Now** | `efbbb4f` | [quota.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.ts), [generate/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/generate/route.ts), [chat/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/chat/route.ts), [ios/gemini/[purpose]/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/gemini/%5Bpurpose%5D/route.ts), [ios/study-from-video/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/study-from-video/route.ts) |
| 8 | Google JWKS key rotation could cause 24h login outage | Medium | **Fixed Now** | `efbbb4f` | [token-verify.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/token-verify.ts), [token-verify.test.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/token-verify.test.ts) |
| 9 | Users could drop `subscriptions` / promo fields | Medium | **Fixed & Deployed** | `efbbb4f` | [firestore.rules](file:///Users/apphubusa/Documents/quizlia_landing/firestore.rules) |
| 10 | Dead client-side subscription write code | Low | **Fixed Now** | `efbbb4f` | [firebaseSubscription.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/firebaseSubscription.ts) |
| 11 | Missing HTTP security headers | Low | **Already Fixed** | `b83de30` | [next.config.js](file:///Users/apphubusa/Documents/quizlia_landing/next.config.js) |
| 12 | "Resets at midnight" resets at UTC midnight | Low | **Fixed Wording** | `efbbb4f` | [quota.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.ts), [devices.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/devices.ts), [budget.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/budget.ts), [exam-lens/rank/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/exam-lens/rank/route.ts) |
| 13 | Promo `usersUsed` read-then-write race | Low | **Already Fixed** | `b83de30` | [promo/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/promo/route.ts) |
| 14 | Two-tab double-subscribe race | Low | **Backlog** | — | [checkout/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/stripe/checkout/route.ts) |

---

## Remediations Implemented in `efbbb4f`

### #4 — Entitlement Expiry Enforcement (Strict Policy)
- Added `parseTimestampMs(...)` and `isSubscriptionEntryActive(sub, nowMs)` in [quota.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.ts) handling ISO strings, `Date`, Firestore `Timestamp` (`toDate()`, `{ seconds }`, `{ _seconds }`), and Firestore REST `{ stringValue, timestampValue }` payloads.
- Updated `planFromSubscriptions` to ignore any entry marked `active: true` once `renewalDate <= now`.
- Updated [ios/entitlements/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/entitlements/route.ts) so every synced iOS account subscription always writes `renewalDate: entitlement.renewalDate ?? entitlement.expiresAt`.
- Updated [budget.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/budget.ts) (`resolveAccountBudget`) and [firebaseSubscription.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/firebaseSubscription.ts) (`getFirebaseSubscription`) to enforce the same expiry gate.
- Updated [checkout/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/stripe/checkout/route.ts) so `hasActive` checks `isSubscriptionEntryActive(...)` (allowing lapsed iOS/Android subscribers to resubscribe on web without hitting `409`), while keeping trial dedupe intact (`Object.values(subs).some((s) => s != null)`).

### #6 — Server-Side Promo Tier Recognition
- Added `isPromoActive(freePlanActive, freePlanExpiresAt, nowMs)` and `planFromUserRecord(user, nowMs)` in [quota.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.ts).
- Active paid subscriptions always win (`family` > `individual`); otherwise, an unexpired server-written promo (`freePlanActive === true` and `freePlanExpiresAt > now`) resolves to `individual` tier:
  - **5** generations/day
  - **100** chat messages/day
  - **50** Exam Lens scans/day
- Updated `readUser(...)` in [quota.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.ts) and `accountPlan(uid)` in [exam-lens/rank/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/exam-lens/rank/route.ts) to use `planFromUserRecord(...)`.

### #7 — Account-Side Meter Refunds on Failed AI Calls
- Extended `QuotaResult` ok branch in [quota.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.ts) with optional `{ plan?: PlanKind; charged?: boolean }` so admin bypasses and same-day `setId` dedupe hits never trigger bogus refunds.
- Added pure, unit-tested builders `buildAccountGenerationRefund` and `buildAccountChatRefund` (anchored to `doc.date === today()`).
- Added server-only Admin SDK wrappers `refundAccountGeneration(uid, plan)` and `refundAccountChat(uid, plan)` executing inside Firestore transactions — preserving strictly monotonic client [firestore.rules](file:///Users/apphubusa/Documents/quizlia_landing/firestore.rules).
- Wired refunds into all account generation/chat failure paths:
  - [generate/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/generate/route.ts) (budget rejection, missing inputs, `!result.ok`, AI error payload, invalid JSON structure)
  - [chat/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/chat/route.ts) (`!result.ok`)
  - [ios/gemini/[purpose]/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/gemini/%5Bpurpose%5D/route.ts) (unified `refundMetered` for both device and account callers across budget `429`, stream transcript/generation errors, `!result.ok`, and legacy proxy `>= 400`)
  - [ios/study-from-video/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/study-from-video/route.ts) (budget `429` and model `502`)

### #8 — Google JWKS Rotation Recovery
- Updated [token-verify.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/token-verify.ts) so an unknown JWT `kid` triggers **one** cache-bypassing refetch of Google's public JWK set with a 60-second cooldown (`JWK_FORCE_REFRESH_COOLDOWN_MS`) to prevent refetch spam on forged tokens.
- Added unit tests in [token-verify.test.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/token-verify.test.ts) confirming both seamless rotation and cooldown enforcement.

### #9 — Firestore Entitlement/Promo Field-Drop Protection
- Replaced default-fallback equality checks in `isValidUserUpdate` inside [firestore.rules](file:///Users/apphubusa/Documents/quizlia_landing/firestore.rules) with strict helpers:
  - `subscriptionsUnchanged(oldData, newData)`
  - `protectedFieldUnchanged(oldData, newData, key)`
- Covers `subscriptions`, `freePlanActive`, `freePlanExpiresAt`, `promoApplied`, `promoAppliedAt`, and `promoExpiresAt`. Clients can no longer drop any pre-existing entitlement or promo field to wipe trial history or active-subscription guards.
- Preserved `allow delete: if isOwner(userId);` so Settings → Delete Account continues working cleanly.
- Compiled and released live to `quailizy`.

### #10 — Removal of Dead Client Subscription Writes
- Removed the always-denied `updateFirebaseSubscription` Firestore write from [firebaseSubscription.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/firebaseSubscription.ts).
- Kept `saveSubscriptionToFirebase` updating `localStorage` only for local `demo_` checkout flows (eliminating spurious permission-denied console errors).

### #12 — Accurate UTC Reset Copy
- Clarified `"Resets at midnight."` → `"Resets at midnight UTC."` in server 429 responses across [quota.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.ts), [devices.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/devices.ts), [budget.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/budget.ts), and [exam-lens/rank/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/exam-lens/rank/route.ts).

---

## Items Already Fixed Before This Audit Pass

- **#1 (Upload Route Cap):** [upload/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/ios/upload/route.ts) already enforces a `6MB` upload limit (`413`) and read-only quota pre-flight (`canGenerate` / `canDeviceGenerate`) before touching the Gemini Files API (`0d76101`).
- **#2 (Web Generate Auth Order):** [generate/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/generate/route.ts) already verifies the Firebase ID token (`401`) and runs read-only `canGenerate` (`429`) before any paid Supadata/TranscriptAPI or web-page fetch (`0d76101`).
- **#3 (`promoCodes` Rules):** `match /promoCodes/{code}` already sets `allow read, write: if false;` (`b83de30`).
- **#5 (`chatTotal` Rules):** `isValidQuotaCreate` and `isValidQuotaUpdate` already enforce integer bounds `[0, 1]` on create and strict monotonicity (`oldChatTotal <= newChatTotal <= oldChatTotal + 1`) across both same-day and rollover updates (`b83de30`).
- **#11 (HTTP Security Headers):** [next.config.js](file:///Users/apphubusa/Documents/quizlia_landing/next.config.js) already emits `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy: strict-origin-when-cross-origin` (`b83de30`).
- **#13 (Promo `usersUsed` Race):** [promo/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/promo/route.ts) already wraps redemption in `db.runTransaction` and uses `FieldValue.arrayUnion(caller.uid)` (`b83de30`).

---

## Verification Evidence

| Check | Result |
|-------|--------|
| `npx tsc --noEmit` | Exit `0` (`0` errors) |
| `npm test` | `129/129` passed (`0` failures; includes expanded [quota.test.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota.test.ts), updated [quota-meter.test.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/quota-meter.test.ts), and new [token-verify.test.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/token-verify.test.ts)) |
| `npm run lint` | Exit `0` (`0` errors, `28` pre-existing warnings) |
| `npm run build` | Exit `0` (`87/87` static + dynamic routes built cleanly) |
| `git push origin main` | Pushed `f22f942..efbbb4f` cleanly to GitHub |
| `firebase-tools deploy --only firestore:rules --project quailizy` | Compiled and released live to Cloud Firestore (`Deploy complete!`) |

---

## Remaining Manual / Backlog Items

1. **Enable App Check Enforcement (`#1` — Config Only):**
   - Check Firebase Console → **App Check** → **Metrics** to confirm live iOS builds are sending verified App Attest tokens with low unverified volume.
   - Set `APP_CHECK_ENFORCE=1` in Netlify environment variables and redeploy. (Note: `verifyAppCheck` in [caller.ts](file:///Users/apphubusa/Documents/quizlia_landing/lib/caller.ts) already fails closed with `401` on missing tokens and `403` on invalid tokens once enabled.)
2. **Two-Tab Double-Subscribe Race (`#14` — Backlog):**
   - Low risk at current volume; rapid double-clicks are already prevented by the 30-second Stripe idempotency key in [checkout/route.ts](file:///Users/apphubusa/Documents/quizlia_landing/app/api/stripe/checkout/route.ts).

---

## Second-Sweep Follow-Up (2026-12-20)

Independent code-level re-review confirmed all 14 original items closed in code (`129/129` tests, `0` TS errors) and cleared previously unchecked surfaces: stored XSS (`react-markdown` with raw HTML disabled, zero `dangerouslySetInnerHTML`), production 404 on dev fixtures, admin-gated public notes publishing, hardcoded post-login redirects, PII-free logs, DNS-rebinding-safe web fetch proxy, and authoritative Google Play receipt verification.

Actions closed from the second sweep:
- **Promo-code entropy:** Updated [create-promocodes.mjs](file:///Users/apphubusa/Documents/quizlia_landing/scripts/create-promocodes.mjs) to use `crypto.randomBytes(8)` mapped cleanly with `& 31` across the 32-character unambiguous alphabet (`32^8 ≈ 1.1T` combinations, zero modulo bias).
- **Report-only CSP header:** Added `Content-Security-Policy-Report-Only` in [next.config.js](file:///Users/apphubusa/Documents/quizlia_landing/next.config.js) covering `'self'`, Firebase/Google Auth, reCAPTCHA Enterprise, Stripe, and YouTube embeds/thumbnails (`frame-ancestors 'self'`, `base-uri 'self'`, `form-action 'self' https://checkout.stripe.com`) so violations can be observed safely before enforcing.
- **Shared study-pack cache:** Accepted as designed (model-written from source page content, zero script/HTML risk, avoids redundant model spend).
- **Report committed:** Saved and committed at `docs/security-audit-remediation-report-2026-12-20.md`.
