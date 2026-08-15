import express from 'express'
import IngredientTransaction from '../models/IngredientTransaction.js'
import { requireRole } from '../middleware/auth.js'
import { getPagination, buildPagination } from '../utils/paginate.js'

const router = express.Router()

router.get('/ingredients', requireRole(['admin']), async (req, res) => {
  const { startDate, endDate } = req.query
  const query = {}

  if (startDate || endDate) {
    query.date = {}
    if (startDate) {
      query.date.$gte = new Date(startDate)
    }
    if (endDate) {
      query.date.$lte = new Date(endDate)
    }
  }

  const pagination = getPagination(req)

  let records
  let total
  if (pagination) {
    total = await IngredientTransaction.countDocuments(query)
    records = await IngredientTransaction.find(query).sort('-date').skip(pagination.skip).limit(pagination.limit)
  } else {
    records = await IngredientTransaction.find(query).sort('-date')
  }

  return res.json({
    success: true,
    data: records,
    ...(pagination ? { pagination: buildPagination(pagination, total) } : {})
  })
})

export default router
