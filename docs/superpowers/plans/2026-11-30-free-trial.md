# Free Trial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A verified visitor gets 500 trial credits for standard voiceover, and a clear Starter upgrade step when the trial ends.

**Architecture:** One new module `lib/trial.js` holds all trial rules and takes a Redis client as an argument, so it is unit-tested with an in-memory fake. `pages/api/auth/session.js` (the first verified read) calls it to grant and expire. Other endpoints call small helpers from it. The UI reads new fields from the session JSON.

**Tech Stack:** Next.js 13.5 Pages Router, plain JS (ESM syntax), Upstash Redis REST client, `node --test` for tests (no test suite exists today; this adds `tests/`).

**Spec:** `docs/superpowers/specs/2026-11-30-free-trial-design.md`

## Global Constraints
- Trial credits 500. Expiry 7 days. Plan value on trial users: `'trial'`.
- Guards in order: `trial:email:<canonicalEmail>` SET NX (no TTL); `trial:ip:<ip>:<YYYY-MM-DD UTC>` max 5; `trial:day:<YYYY-MM-DD UTC>` max 50. Day keys expire after 2 days. Release earlier guards if a later one fails.
- Eligible user: not `isLegacy`, not `isFounder`, `tier !== 'paid'`, `credits === 0`, no `trialGranted`, `isPendingPayment === true`.
- `canonicalEmail`: lowercase; for `gmail.com` and `googlemail.com` strip dots and any `+tag` in the local part. Used only for trial dedupe, never as the account key.
- Trial credits are for standard voiceover only. Music, Auto tag and Voice Changer reject plan `'trial'`.
- A purchase through `add-balance` clears `trialExpiresAt` so paid credits never expire.
- User-facing copy: plain English, sentence case, no em dashes. Credit-handling changes are shown to Avash with test output before any merge.
- Fail closed: if Redis errors during a grant, no trial is granted and the session response still returns normally.

## Review Focus
1. Two tabs load the session at once: exactly one grant (email NX guard). Test in Task 2.
2. A user buys Starter before the trial ends: credits merge, plan becomes starter, nothing expires. Test in Task 4.
3. An expired trial user signs in again: no second trial, credits stay 0, `trialExpired` true. Test in Task 3.
4. `John.Doe+x@Gmail.com` and `johndoe@googlemail.com` count as one person. Test in Task 1.
5. Missing `x-forwarded-for` or a Redis error: no crash, no grant. Test in Task 2.

---

### Task 1: Pure trial rules
**Files:** Create `lib/trial.js`, `tests/trial.test.mjs`
**Interfaces:**
- Produces: `TRIAL_CREDITS`, `TRIAL_DAYS`, `TRIAL_IP_DAILY_MAX`, `TRIAL_DAILY_MAX`; `canonicalEmail(email: string): string`; `isTrialEligible(user: object): boolean`; `applyTrialExpiry(user: object, now?: Date): object` (returns a new object; sets `credits: 0` and `trialExpired: true` only when `plan === 'trial'` and `trialExpiresAt` is past); `trialBlocksFeature(user: object): boolean` (true when `plan === 'trial'`); `clearTrialOnPurchase(user: object): object` (removes `trialExpiresAt`, `trialExpired`).
- [ ] **Step 1:** Write tests: `canonicalEmail` maps `John.Doe+x@Gmail.com` and `johndoe@googlemail.com` to `johndoe@gmail.com` and leaves `a.b@yahoo.com` unchanged; `isTrialEligible` is false for each of legacy, founder, paid, credits 5, already granted, not pending, and true for a fresh pending user; `applyTrialExpiry` zeroes an expired trial user and leaves a starter user with an old `trialExpiresAt` untouched; `trialBlocksFeature` true only for plan `trial`.
- [ ] **Step 2:** Run `node --test tests/` and confirm the tests fail (module missing).
- [ ] **Step 3:** Implement the functions above in `lib/trial.js`. Ignore the Node typeless-package warning if it appears.
- [ ] **Step 4:** Run `node --test tests/` and confirm all pass.
- [ ] **Step 5:** Commit `feat(trial): pure trial rules`.

### Task 2: Grant with guards
**Files:** Modify `lib/trial.js`; Create `tests/helpers/fakeRedis.mjs` (in-memory `get`, `set` with `{nx, ex}`, `incr`, `decr`, `expire`, `del`); Modify `tests/trial.test.mjs`
**Interfaces:**
- Consumes: Task 1 exports.
- Produces: `maybeGrantTrial(redis, email: string, user: object, ip: string, now?: Date): Promise<{ user: object, granted: boolean, unavailable: null | 'already_used' | 'ip_cap' | 'daily_cap' }>`. On grant sets `credits: 500`, `isPendingPayment: false`, `plan: 'trial'`, `trialGranted: true`, `trialGrantedAt`, `trialExpiresAt`. Ineligible users are returned unchanged with `unavailable: null`.
- [ ] **Step 1:** Write tests: fresh user is granted; second call for the same canonical email returns `already_used`; `Promise.all` of two calls grants exactly one; sixth grant from one IP returns `ip_cap` and leaves the email key free again; 51st grant of a day returns `daily_cap` and releases the email and IP guards; an ineligible user is untouched and uses no guards; `ip` of `''` or `undefined` does not throw; a redis stub that throws returns `granted: false` without throwing.
- [ ] **Step 2:** Run `node --test tests/`, confirm failures.
- [ ] **Step 3:** Implement `maybeGrantTrial` per the Global Constraints guard order and rollback. Catch Redis errors and fail closed.
- [ ] **Step 4:** Run tests, confirm pass.
- [ ] **Step 5:** Commit `feat(trial): grant with abuse guards`.

### Task 3: Session wiring and expiry enforcement
**Files:** Modify `lib/trial.js`, `pages/api/auth/session.js`, `pages/api/voiceover.js` (user read near line 228, before the pending check), `pages/api/auth/use-credit.js` (after the user read); Modify `tests/trial.test.mjs`
**Interfaces:**
- Produces: `resolveTrialState(redis, email: string, user: object, ip: string, now?: Date): Promise<{ user: object, granted: boolean, unavailable: string | null }>`: applies expiry, then tries a grant, and persists `user:<email>` once if anything changed.
- Session JSON gains: `plan`, `isTrial` (`plan === 'trial'`), `trialExpiresAt`, `trialExpired`, `trialUnavailable`.
- [ ] **Step 1:** Write tests for `resolveTrialState`: grants and persists; an expired trial user is zeroed, persisted, and gets no second trial (Review Focus 3); a normal paid user is not written at all.
- [ ] **Step 2:** Run tests, confirm failures.
- [ ] **Step 3:** Implement `resolveTrialState`. In `session.js` call it with the first value of `x-forwarded-for` (fallback `''`) and return the new fields. In `api/voiceover.js` and `use-credit.js` call `applyTrialExpiry` on the loaded user and persist if it changed, before any deduction.
- [ ] **Step 4:** Run tests, then `npx next build` and confirm exit 0.
- [ ] **Step 5:** Commit `feat(trial): grant and expire from session, enforce expiry before deduction`.

### Task 4: Purchase clears expiry
**Files:** Modify `pages/api/add-balance.js` (existing-user branch near line 74); Modify `tests/trial.test.mjs`
**Interfaces:** Consumes `clearTrialOnPurchase`.
- [ ] **Step 1:** Write a test that a trial user (plan `trial`, 120 credits, expiry in 3 days) run through `clearTrialOnPurchase` has no `trialExpiresAt`, and that expiry applied afterward leaves the credits alone (Review Focus 2).
- [ ] **Step 2:** Run, confirm fail, then call `clearTrialOnPurchase(user)` in `add-balance.js` before the save. Confirm `PLAN_RANK` gives `starter` a higher rank than `trial` (undefined counts as 0) so the plan upgrades.
- [ ] **Step 3:** Run tests and build. Commit `feat(trial): purchase clears trial expiry`.

### Task 5: Restrict features for trial users
**Files:** Modify `pages/api/auth/use-credit.js` (reject `type === 'music'`), `pages/api/auto-tag.js` (after the pending check at line 53), `pages/api/voice-changer/convert.js` (already blocked by `canUseVoiceChanger`; add a test only)
**Interfaces:** Consumes `trialBlocksFeature`.
- [ ] **Step 1:** Add a test that `canUseVoiceChanger({plan:'trial', isPendingPayment:false})` is false.
- [ ] **Step 2:** In `use-credit.js` and `auto-tag.js` return 403 with `{ error: 'Free trial covers voiceover only. Buy a pack to use this.' }` when `trialBlocksFeature(user)` for music and Auto tag.
- [ ] **Step 3:** Build, commit `feat(trial): trial credits cover voiceover only`.
- Out of scope, report to Avash: `pages/api/music.js` and `pages/api/transcribe.js` do no server-side session or credit check at all.

### Task 6: UI
**Files:** Modify `pages/voiceover.js` (pending banner near line 1290; the no-credits area near line 1254), `components/LinkTracker.js` (intent detection near line 20)
- [ ] **Step 1:** Add a trial banner: "Free trial: {credits} credits, valid until {date}". Shown when `session.isTrial` and credits above 0.
- [ ] **Step 2:** Add the upgrade panel for `session.isTrial` or `session.trialExpired` with 0 credits: "Your free trial has ended. Buy Starter to keep going." with a "Buy Starter on WhatsApp" link whose text is `Namaste Avash! I want to buy the Swor AI Starter Pack (NPR 499). My account email: <email>` (URL-encoded). When `trialUnavailable === 'daily_cap'` show "Today's free trials are used up. Come back tomorrow or buy a pack."
- [ ] **Step 3:** Append `My account email: <email>` to the existing "Confirm Payment on WhatsApp" link text. Teach `LinkTracker` that "want to buy" maps to a purchase intent and "completed my payment" still maps to `payment_done`. Do not add any `<style>{`...`}</style>` text (hydration issue).
- [ ] **Step 4:** Verify with a Playwright script that mocks `/api/auth/session` for four states (new trial, expired trial, daily cap, pending) and checks the visible text, the WhatsApp href contains the email, and the console has no new errors. Build and commit `feat(trial): trial and upgrade UI`.

### Task 7: Tracking and admin
**Files:** Modify `lib/track.js` callers in `pages/voiceover.js` (events `trial_started`, `trial_exhausted`), `pages/api/admin-export.js` (columns `trial_granted`, `trial_expires`)
- [ ] **Step 1:** Fire `trial_started` once when a session first returns `isTrial` (guard with sessionStorage in try/catch), and `trial_exhausted` when trial credits reach 0.
- [ ] **Step 2:** Add the two export columns. Verify with the fake REST server from the original export test (`/home/claude/export-test/fake.js` with a trial user added) that the CSV header and row contain them.
- [ ] **Step 3:** Build, commit `feat(trial): tracking events and export columns`.

### Task 8: Final verification
- [ ] **Step 1:** Run `node --test tests/` and `npx next build`; record pass counts and exit codes.
- [ ] **Step 2:** Run the Playwright hydration check on `/`, `/voiceover` and one SEO page. The count must not exceed what is on main.
- [ ] **Step 3:** Show Avash the diff, test output and the Review Focus mapping. Do not merge until he approves.
