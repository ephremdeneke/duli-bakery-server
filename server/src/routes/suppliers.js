import express from 'express'
import Supplier from '../models/Supplier.js'
import { requireRole } from '../middleware/auth.js'
import { getPagination, buildPagination } from '../utils/paginate.js'

const router = express.Router()

router.get('/', requireRole(['admin']), async (req, res) => {
  const pagination = getPagination(req)

  let suppliers
  let total
  if (pagination) {
    total = await Supplier.countDocuments()
    suppliers = await Supplier.find().sort('name').skip(pagination.skip).limit(pagination.limit)
  } else {
    suppliers = await Supplier.find().sort('name')
  }

  return res.json({
    success: true,
    data: suppliers,
    ...(pagination ? { pagination: buildPagination(pagination, total) } : {})
  })
})

router.get('/:id', requireRole(['admin']), async (req, res) => {
  const supplier = await Supplier.findById(req.params.id)
  if (!supplier) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Supplier not found' })
  }
  return res.json({ success: true, data: supplier })
})

router.post('/', requireRole(['admin']), async (req, res) => {
  const { name, contact, phone, ingredientsSupplied = [] } = req.body

  if (!name || !contact || !phone) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'name, contact, and phone are required' })
  }

  const existing = await Supplier.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } })
  if (existing) {
    return res.status(409).json({ success: false, error: 'supplierExists', message: 'A supplier with this name already exists' })
  }

  const supplier = await Supplier.create({
    name: name.trim(),
    contact,
    phone,
    ingredientsSupplied
  })

  return res.status(201).json({ success: true, data: supplier })
})

router.put('/:id', requireRole(['admin']), async (req, res) => {
  const allowed = ['name', 'contact', 'phone', 'ingredientsSupplied']
  const updates = {}
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = req.body[key]
    }
  }
  if (updates.name) {
    updates.name = updates.name.trim()
  }

  const supplier = await Supplier.findById(req.params.id)
  if (!supplier) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Supplier not found' })
  }

  Object.assign(supplier, updates)
  await supplier.save()

  return res.json({ success: true, data: supplier })
})

router.delete('/:id', requireRole(['admin']), async (req, res) => {
  const supplier = await Supplier.findById(req.params.id)
  if (!supplier) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Supplier not found' })
  }

  await supplier.deleteOne()
  return res.json({ success: true, message: 'Supplier deleted successfully' })
})

export default router
