import jwt from 'jsonwebtoken'
import { getJwtSecret } from '../config/security.js'

export function authenticate(req, res, next) {
  const authorization = req.headers.authorization

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'unauthorized', message: 'Missing authorization header' })
  }

  const token = authorization.split(' ')[1]

  try {
    const payload = jwt.verify(token, getJwtSecret())
    req.user = {
      id: payload.id,
      username: payload.username,
      role: payload.role,
      shopId: payload.shopId
    }
    return next()
  } catch (error) {
    return res.status(401).json({ success: false, error: 'invalidToken', message: 'Invalid or expired token' })
  }
}

export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'forbidden', message: 'You do not have permission to perform this action' })
    }
    return next()
  }
}
