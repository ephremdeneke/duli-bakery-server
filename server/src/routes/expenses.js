import express from 'express'
import Expense, { EXPENSE_CATEGORIES } from '../models/Expense.js'
import { requireRole } from '../middleware/auth.js'
import { getPagination, buildPagination } from '../utils/paginate.js'

const router = express.Router()

router.get('/', requireRole(['admin', 'seller']), async (req, res) => {
  const { shopId, category, startDate, endDate } = req.query
  const query = {}

  if (req.user.role === 'seller') {
    query.$or = [{ shopId: req.user.shopId }, { shopId: null }]
  } else if (shopId && shopId !== 'all') {
    query.shopId = shopId === 'warehouse' ? null : shopId
  }

  if (category && EXPENSE_CATEGORIES.includes(category)) {
    query.category = category
  }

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

  let expenses
  let total
  if (pagination) {
    total = await Expense.countDocuments(query)
    expenses = await Expense.find(query).sort('-date').skip(pagination.skip).limit(pagination.limit)
  } else {
    expenses = await Expense.find(query).sort('-date')
  }

  return res.json({
    success: true,
    data: expenses,
    ...(pagination ? { pagination: buildPagination(pagination, total) } : {})
  })
})

router.post('/', requireRole(['admin', 'seller']), async (req, res) => {
  const { category, title, amount, description, date, shopId } = req.body

  if (!category || !title || amount == null || Number(amount) <= 0) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'category, title, and a positive amount are required' })
  }

  if (!EXPENSE_CATEGORIES.includes(category)) {
    return res.status(400).json({ success: false, error: 'invalidCategory', message: `Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}` })
  }

  let resolvedShopId
  if (req.user.role === 'seller') {
    resolvedShopId = req.user.shopId
  } else {
    resolvedShopId = shopId && shopId !== 'all' ? shopId : null
  }

  const expense = await Expense.create({
    category,
    title,
    amount: Number(amount),
    description: description || '',
    date: date ? new Date(date) : new Date(),
    shopId: resolvedShopId,
    createdBy: req.user.id
  })

  return res.status(201).json({ success: true, data: expense })
})

router.put('/:id', requireRole(['admin', 'seller']), async (req, res) => {
  const expense = await Expense.findById(req.params.id)
  if (!expense) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Expense record not found' })
  }

  if (req.user.role === 'seller' && expense.shopId && expense.shopId !== req.user.shopId) {
    return res.status(403).json({ success: false, error: 'forbidden', message: 'You may only update expenses for your own shop' })
  }

  if (req.body.category !== undefined) {
    if (!EXPENSE_CATEGORIES.includes(req.body.category)) {
      return res.status(400).json({ success: false, error: 'invalidCategory', message: `Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}` })
    }
    expense.category = req.body.category
  }
  for (const key of ['title', 'description']) {
    if (req.body[key] !== undefined) {
      expense[key] = req.body[key]
    }
  }
  if (req.body.amount !== undefined) {
    if (Number(req.body.amount) <= 0) {
      return res.status(400).json({ success: false, error: 'invalidAmount', message: 'Amount must be positive' })
    }
    expense.amount = Number(req.body.amount)
  }
  if (req.body.date !== undefined) {
    expense.date = new Date(req.body.date)
  }

  await expense.save()
  return res.json({ success: true, data: expense })
})

router.delete('/:id', requireRole(['admin', 'seller']), async (req, res) => {
  const expense = await Expense.findById(req.params.id)
  if (!expense) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Expense record not found' })
  }

  if (req.user.role === 'seller' && expense.shopId && expense.shopId !== req.user.shopId) {
    return res.status(403).json({ success: false, error: 'forbidden', message: 'You may only delete expenses for your own shop' })
  }

  await expense.deleteOne()
  return res.json({ success: true, message: 'Expense deleted successfully' })
})

export default router
