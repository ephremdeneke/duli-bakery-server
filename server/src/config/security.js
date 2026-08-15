const DEV_DEFAULT_SECRET = 'dev-secret-change-me-bakeryms'

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (secret && secret.length >= 16 && secret !== DEV_DEFAULT_SECRET && secret !== 'dev-secret-change-me') {
    return secret
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set to a non-default value of at least 16 characters in production')
  }
  return DEV_DEFAULT_SECRET
}
