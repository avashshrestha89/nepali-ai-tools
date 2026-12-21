// Pure helper for the admin "Remove credits" tool. Never goes below zero credits.
// resetPlan drops a Creator plan back to Starter so Creator perks (voice changer,
// 20 Auto tag tries a day) go with the credits. Founders are never downgraded here.
export function removeCredits(user, amount, resetPlan) {
  const n = Math.floor(Number(amount))
  if (!Number.isFinite(n) || n < 1) {
    return { error: 'Enter a whole number of credits to remove (1 or more).' }
  }
  const oldCredits = Math.max(0, Number(user.credits) || 0)
  const removed = Math.min(n, oldCredits)
  const next = { ...user, credits: oldCredits - removed }
  let planReset = false
  if (resetPlan && !user.isFounder && user.plan === 'creator') {
    next.plan = 'starter'
    planReset = true
  }
  return { user: next, oldCredits, removed, newCredits: oldCredits - removed, planReset }
}
