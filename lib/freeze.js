// Account freeze: the customer keeps their credits and can still see them,
// but cannot generate. Set by the admin only. Separate from isPendingPayment,
// which is the "new account, never paid" state tied to the free trial.

export const FROZEN_MESSAGE =
  'Your account is on hold. Your credits are safe. Please contact us on WhatsApp to unlock it.'

export function isFrozen(user) {
  return !!user && user.frozen === true
}

export function setFrozen(user, frozen, now = new Date()) {
  if (frozen) {
    return { ...user, frozen: true, frozenAt: user.frozenAt || now.toISOString() }
  }
  const { frozen: _f, frozenAt: _a, ...rest } = user
  return rest
}
