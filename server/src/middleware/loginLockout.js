const attempts = new Map()

const MAX_FAILED = 5
const WINDOW_MS = 15 * 60 * 1000

export function isLocked(key) {
  const entry = attempts.get(key)
  if (!entry) return false
  if (entry.resetAt <= Date.now()) {
    attempts.delete(key)
    return false
  }
  return entry.failures >= MAX_FAILED
}

export function recordFailure(key) {
  if (!key) return
  const now = Date.now()
  const entry = attempts.get(key)
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { failures: 1, resetAt: now + WINDOW_MS })
    return
  }
  entry.failures += 1
}

export function clearFailures(key) {
  if (!key) return
  attempts.delete(key)
}

export function clearUserFailures(username) {
  if (!username) return
  const suffix = `:${username.toLowerCase()}`
  for (const key of attempts.keys()) {
    if (key.endsWith(suffix)) {
      attempts.delete(key)
    }
  }
}

export function loginLockout() {
  return (req, res, next) => {
    const username = (req.body && req.body.username) ? String(req.body.username).trim().toLowerCase() : ''
    req.lockoutKey = username ? `${req.ip}:${username}` : null
    if (req.lockoutKey && isLocked(req.lockoutKey)) {
      return res.status(429).json({
        success: false,
        error: 'accountLocked',
        message: 'Too many failed login attempts. Please try again in 15 minutes.'
      })
    }
    return next()
  }
}
