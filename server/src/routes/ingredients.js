import express from 'express'
import Ingredient from '../models/Ingredient.js'
import IngredientTransaction from '../models/IngredientTransaction.js'
import { requireRole } from '../middleware/auth.js'

const router = express.Router()

router.get('/', async (req, res) => {
  const ingredients = await Ingredient.find().sort('name')
  return res.json({ success: true, data: ingredients })
})

router.get('/:id', async (req, res) => {
  const ingredient = await Ingredient.findById(req.params.id)
  if (!ingredient) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Ingredient not found' })
  }
  return res.json({ success: true, data: ingredient })
})

router.put('/:id', requireRole(['admin']), async (req, res) => {
  const allowed = ['name', 'quantity', 'unit', 'unitCost', 'supplier', 'reorderThreshold']
  const updates = {}
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = req.body[key]
    }
  }
  if (updates.name) {
    updates.name = updates.name.trim()
  }

  const ingredient = await Ingredient.findById(req.params.id)
  if (!ingredient) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Ingredient not found' })
  }

  Object.assign(ingredient, updates)
  await ingredient.save()

  return res.json({ success: true, data: ingredient })
})

router.delete('/:id', requireRole(['admin']), async (req, res) => {
  const ingredient = await Ingredient.findById(req.params.id)
  if (!ingredient) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Ingredient not found' })
  }

  await ingredient.deleteOne()
  return res.json({ success: true, message: 'Ingredient deleted successfully' })
})

router.post('/', requireRole(['admin']), async (req, res) => {
  const { name, quantity = 0, unitCost = 0, supplier = '', date, unit = 'kg', reorderThreshold = 0 } = req.body

  if (!name) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'name is required' })
  }

  const normalizedName = name.trim()
  const existing = await Ingredient.findOne({ name: { $regex: new RegExp(`^${normalizedName}$`, 'i') } })
  const purchaseDate = date ? new Date(date) : new Date()

  let ingredient
  if (existing) {
    existing.quantity += Number(quantity)
    existing.unitCost = Number(unitCost)
    existing.supplier = supplier || existing.supplier
    existing.lastPurchase = purchaseDate
    existing.unit = unit || existing.unit
    existing.reorderThreshold = Number(reorderThreshold)
    ingredient = await existing.save()
  } else {
    ingredient = await Ingredient.create({
      name: normalizedName,
      quantity: Number(quantity),
      unit,
      unitCost: Number(unitCost),
      supplier,
      lastPurchase: purchaseDate,
      reorderThreshold: Number(reorderThreshold)
    })
  }

  return res.status(201).json({ success: true, data: ingredient })
})

router.post('/transactions', requireRole(['admin']), async (req, res) => {
  const { type = 'purchase', ingredientId, name, quantity, unitCost, supplier, date, unit = 'kg', reorderThreshold = 0, reason } = req.body

  if (quantity == null) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'quantity is required' })
  }

  if (type === 'purchase') {
    const normalizedName = (name || '').trim()
    if (!normalizedName) {
      return res.status(400).json({ success: false, error: 'missingFields', message: 'name is required' })
    }

    const existing = await Ingredient.findOne({ name: { $regex: new RegExp(`^${normalizedName}$`, 'i') } })
    const purchaseDate = date ? new Date(date) : new Date()

    let ingredient
    if (existing) {
      existing.quantity += Number(quantity)
      existing.unitCost = Number(unitCost)
      existing.supplier = supplier || existing.supplier
      existing.lastPurchase = purchaseDate
      existing.unit = unit || existing.unit
      existing.reorderThreshold = Number(reorderThreshold)
      ingredient = await existing.save()
    } else {
      ingredient = await Ingredient.create({
        name: normalizedName,
        quantity: Number(quantity),
        unit,
        unitCost: Number(unitCost),
        supplier: supplier || '',
        lastPurchase: purchaseDate,
        reorderThreshold: Number(reorderThreshold)
      })
    }

    await IngredientTransaction.create({
      type: 'purchase',
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      quantity: Number(quantity),
      unitCost: Number(unitCost),
      totalCost: Number(quantity) * Number(unitCost),
      date: purchaseDate,
      supplier: supplier || null,
      reason: null
    })

    return res.status(201).json({ success: true, data: ingredient })
  }

  if (type === 'usage') {
    if (!ingredientId) {
      return res.status(400).json({ success: false, error: 'missingFields', message: 'ingredientId is required' })
    }

    const ingredient = await Ingredient.findById(ingredientId)
    if (!ingredient) {
      return res.status(404).json({ success: false, error: 'notFound', message: 'Ingredient not found' })
    }

    if (ingredient.quantity < Number(quantity)) {
      return res.status(400).json({ success: false, error: 'insufficientStock', message: 'There is not enough stock for this usage' })
    }

    ingredient.quantity -= Number(quantity)
    await ingredient.save()

    await IngredientTransaction.create({
      type: 'usage',
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      quantity: Number(quantity),
      unitCost: ingredient.unitCost,
      totalCost: Number(quantity) * ingredient.unitCost,
      date: date ? new Date(date) : new Date(),
      supplier: null,
      reason: reason || null
    })

    return res.status(201).json({ success: true, data: ingredient })
  }

  return res.status(400).json({ success: false, error: 'invalidType', message: 'Unsupported transaction type' })
})

router.post('/purchase', requireRole(['admin']), async (req, res) => {
  const { name, quantity, unitCost, supplier, date, unit = 'kg', reorderThreshold = 0 } = req.body

  if (!name || quantity == null || unitCost == null) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'name, quantity, and unitCost are required' })
  }

  const normalizedName = name.trim()
  const existing = await Ingredient.findOne({ name: { $regex: new RegExp(`^${normalizedName}$`, 'i') } })
  const purchaseDate = date ? new Date(date) : new Date()

  let ingredient
  if (existing) {
    existing.quantity += Number(quantity)
    existing.unitCost = Number(unitCost)
    existing.supplier = supplier || existing.supplier
    existing.lastPurchase = purchaseDate
    existing.unit = unit || existing.unit
    existing.reorderThreshold = Number(reorderThreshold)
    ingredient = await existing.save()
  } else {
    ingredient = await Ingredient.create({
      name: normalizedName,
      quantity: Number(quantity),
      unit,
      unitCost: Number(unitCost),
      supplier: supplier || '',
      lastPurchase: purchaseDate,
      reorderThreshold: Number(reorderThreshold)
    })
  }

  await IngredientTransaction.create({
    type: 'purchase',
    ingredientId: ingredient.id,
    ingredientName: ingredient.name,
    quantity: Number(quantity),
    unitCost: Number(unitCost),
    totalCost: Number(quantity) * Number(unitCost),
    date: purchaseDate,
    supplier: supplier || null,
    reason: null
  })

  return res.status(201).json({ success: true, data: ingredient })
})

router.post('/usage', requireRole(['admin']), async (req, res) => {
  const { ingredientId, quantity, date, reason } = req.body

  if (!ingredientId || quantity == null) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'ingredientId and quantity are required' })
  }

  const ingredient = await Ingredient.findById(ingredientId)
  if (!ingredient) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Ingredient not found' })
  }

  if (ingredient.quantity < Number(quantity)) {
    return res.status(400).json({ success: false, error: 'insufficientStock', message: 'There is not enough stock for this usage' })
  }

  ingredient.quantity -= Number(quantity)
  await ingredient.save()

  await IngredientTransaction.create({
    type: 'usage',
    ingredientId: ingredient.id,
    ingredientName: ingredient.name,
    quantity: Number(quantity),
    unitCost: ingredient.unitCost,
    totalCost: Number(quantity) * ingredient.unitCost,
    date: date ? new Date(date) : new Date(),
    supplier: null,
    reason: reason || null
  })

  return res.status(201).json({ success: true, data: ingredient })
})

export default router
