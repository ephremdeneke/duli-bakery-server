import express from 'express'
import Shop from '../models/Shop.js'
import { requireRole } from '../middleware/auth.js'

const router = express.Router()

router.get('/', requireRole(['admin', 'seller']), async (req, res) => {
  const shops = await Shop.find().sort('name')
  return res.json({ success: true, data: shops })
})

export default router
