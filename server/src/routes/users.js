import express from 'express'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { requireRole } from '../middleware/auth.js'
import { clearUserFailures } from '../middleware/loginLockout.js'

const router = express.Router()

router.get('/', requireRole(['admin']), async (req, res) => {
  const users = await User.find().sort('fullName').select('-passwordHash')
  return res.json({ success: true, data: users })
})

router.put('/:id/password', requireRole(['admin']), async (req, res) => {
  const { newPassword } = req.body

  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ success: false, error: 'weakPassword', message: 'New password must be at least 6 characters' })
  }

  const user = await User.findById(req.params.id)
  if (!user) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'User not found' })
  }

  user.passwordHash = await bcrypt.hash(String(newPassword), 10)
  await user.save()

  clearUserFailures(user.username)

  return res.json({ success: true, message: 'Password updated successfully' })
})

export default router
