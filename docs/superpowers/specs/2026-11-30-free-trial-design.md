# Free trial and upgrade flow (design, approved 2026-11-30)

Status: approved by Avash in chat. Plan comes next.

## Intent and why
New signups get 0 credits and see "pay first", so they leave. About 1 in 10
signups ever pays (82 paid vs 712 free) and about 649 free accounts never
generated anything. The only free try today is the homepage demo. Goal: let a
verified visitor hear Swor AI on their own text, then make buying one clear step.

## Goals
- A verified visitor gets 500 trial credits (about one full short script, from
  the site's own "3,500 credits = ~7 TikToks" estimate). Cost to us about NPR 6.
- When the trial ends, show one recommended pack (Starter, NPR 499) with a
  WhatsApp button that pre-fills plan and signup email.
- Measure trial started, trial used up, WhatsApp click, paid.

## Non-goals
- No bulk grant or email to existing accounts. (Existing unpaid accounts become
  eligible only when they next load a verified session.)
- No auto-applied SWOR-BONUS for trial users. Both were offered; Avash did not
  pick them, so they stay off.
- No automated payments. Activation stays manual in /admin-balance.
- No API or MCP access for trial users.

## Anti-goals (failure even if it works)
- Trial abuse that costs real money (repeat emails, scripts, expensive features).
- Trial credits expiring paid credits, or paid users losing credits.
- Any change that lets a trial user reach Voice Changer, music, transcription or
  the public API.

## Constraints found in the code
- Accounts are created at send-otp and send-link, BEFORE email verification, with
  credits 0, generationsLimit 0, isPendingPayment true. Grant must happen only after
  verification, so it hooks the first verified session read (pages/api/auth/session.js)
  through one shared helper, not account creation.
- isPendingPayment blocks generation in pages/api/voiceover.js (~line 237), auto-tag,
  voice-changer convert and lib/voiceChanger.js. Trial users get isPendingPayment=false
  with plan 'trial'. canUseVoiceChanger already rejects plan 'trial' (only creator/founders).
- add-balance.js sets isPendingPayment=false, adds credits, upgrades plan by PLAN_RANK.
  It must also clear trialExpiresAt so paid credits never expire.
- Credits are shared across features. Every credit-spending endpoint other than
  standard voiceover (music, transcribe/subtitles, auto-tag, voice changer) must
  reject plan 'trial' with an upgrade message. Builder: list them all first.
- Redis user JSON has no native expiry, so trial expiry is enforced lazily where the
  user is read: session.js (display) and before deduction in api/voiceover.js and
  use-credit.js.

## Approaches considered
1. Free credits after verification (chosen). Captures a verified email, shows the
   product on the visitor's own text, bounded cost.
2. Longer anonymous demo, no signup. Lowest friction but no email and no reason to
   come back. Rejected.
3. Pay after use. Puts the money risk on us. Rejected.

## Design
Shared helper `lib/trial.js`:
- `canonicalEmail(email)`: lowercase; for gmail.com/googlemail.com strip dots and
  "+tag". Used only for trial dedupe, never for the account key.
- `maybeGrantTrial(redis, email, user, ip)` returns the updated user or the same user.
  Eligible when: not isLegacy, not isFounder, tier !== 'paid', credits === 0, no
  trialGranted flag, isPendingPayment true.
  Guards, all atomic in Redis, checked in this order:
  1. `trial:email:<canonical>` SET NX (one per person).
  2. `trial:ip:<ip>:<utc date>` INCR, max 5 per day (CGNAT in Nepal shares IPs, so not 1).
  3. `trial:day:<utc date>` INCR, max 50 grants per day (worst case about NPR 300/day).
  If a later guard fails, release the earlier ones. If the daily cap is hit, return
  a `trialUnavailable: 'daily_cap'` hint so the UI says "Today's free trials are
  used up. Come back tomorrow or buy a pack."
  On success set credits=500, isPendingPayment=false, plan='trial', trialGranted=true,
  trialExpiresAt = now + 7 days, trialGrantedAt.
- `applyTrialExpiry(user)`: if plan==='trial' and trialExpiresAt is past, set credits=0
  and mark trialExpired=true. Never touches users whose plan is not 'trial'.

UI (pages/voiceover.js):
- Trial users see remaining credits and expiry date.
- When trial credits are 0 or expired, show one panel: Starter NPR 499 recommended,
  other packs below. The WhatsApp link pre-fills: plan, price and the signup email.
- The existing "Confirm Payment on WhatsApp" button (pending accounts) also carries the
  signup email.
- Copy is plain and consistent: "Start free trial", "Trial credits", "Buy Starter".

Tracking: use lib/track.js for `trial_started`, `trial_exhausted`, plus the existing
whatsapp_click events. Add trial_granted and trial_expires columns to admin-export.

## Test plan
Run against the fake Redis harness (see /home/claude/export-test/fake.js idea): grant once,
second grant blocked (including gmail dot and plus variants), IP cap, daily cap,
expiry zeroes only trial users, add-balance clears expiry, trial user blocked from
every non-voiceover credit endpoint, existing paid and legacy users untouched.
Then a build. Show the diff and test output to Avash BEFORE merging (credits code).

## Left to the builder
Exact placement of the lazy-expiry checks, copy wording, how the daily-cap message is
shown, and the list of credit-spending endpoints to restrict.

## My calls (not Avash's)
500 credits (was 300), 7-day expiry, 5 per IP per day, 50 per day, UTC day boundary,
gmail canonicalisation, trial limited to standard voiceover.
