import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

import User from '../models/User.js'
import { authenticate } from '../middleware/auth.js'
import { loginLockout, recordFailure, clearFailures } from '../middleware/loginLockout.js'
import { getJwtSecret } from '../config/security.js'

const router = express.Router()

router.post('/signup', async (req, res) => {
  const { fullName, username, password } = req.body
  const shopId = req.body.shopId || null

  if (!fullName || !username || !password) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'fullName, username, and password are required' })
  }

  // Public signup only creates seller accounts; admin accounts are provisioned via the seed script
  const role = 'seller'

  if (!shopId) {
    return res.status(400).json({ success: false, error: 'missingShop', message: 'shopId is required for seller accounts' })
  }

  const normalizedUsername = username.trim().toLowerCase()

  const existingUser = await User.findOne({ username: normalizedUsername })

  if (existingUser) {
    return res.status(409).json({ success: false, error: 'usernameExists', message: 'A user with this username already exists' })
  }

  const passwordHash = await bcrypt.hash(password, 10)

  const user = await User.create({
    fullName,
    username: normalizedUsername,
    passwordHash,
    role,
    shopId
  })

  const token = jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      shopId: user.shopId
    },
    getJwtSecret(),
    { expiresIn: '8h' }
  )

  return res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    user: { id: user.id, fullName: user.fullName, username: user.username, role: user.role, shopId: user.shopId }
  })
})

router.post('/login', loginLockout(), async (req, res) => {
  const { username, password } = req.body

  if (!username || !password) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'username and password are required' })
  }

  const user = await User.findOne({ username: username.trim().toLowerCase() })

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    recordFailure(req.lockoutKey)
    return res.status(401).json({ success: false, error: 'invalidCredentials', message: 'Invalid username or password' })
  }

  clearFailures(req.lockoutKey)

  const token = jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      shopId: user.shopId
    },
    getJwtSecret(),
    { expiresIn: '8h' }
  )

  return res.json({
    success: true,
    token,
    user: { id: user.id, fullName: user.fullName, username: user.username, role: user.role, shopId: user.shopId }
  })
})

router.get('/me', authenticate, async (req, res) => {
  const user = await User.findById(req.user.id)
  if (!user) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'User not found' })
  }

  return res.json({
    success: true,
    user: { id: user.id, fullName: user.fullName, username: user.username, role: user.role, shopId: user.shopId }
  })
})

export default router
