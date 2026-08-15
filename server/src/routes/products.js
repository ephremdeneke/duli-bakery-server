import express from 'express'
import Product from '../models/Product.js'
import Production from '../models/Production.js'
import Ingredient from '../models/Ingredient.js'
import IngredientTransaction from '../models/IngredientTransaction.js'
import { requireRole } from '../middleware/auth.js'
import { getPagination, buildPagination } from '../utils/paginate.js'

const router = express.Router()

router.get('/', async (req, res) => {
  const pagination = getPagination(req)

  let products
  let total
  if (pagination) {
    total = await Product.countDocuments()
    products = await Product.find().sort('name').skip(pagination.skip).limit(pagination.limit)
  } else {
    products = await Product.find().sort('name')
  }

  return res.json({
    success: true,
    data: products,
    ...(pagination ? { pagination: buildPagination(pagination, total) } : {})
  })
})

router.post('/', requireRole(['admin']), async (req, res) => {
  const { name, quantity = 0, price, unit = 'units', category = 'bakery' } = req.body

  if (!name || price == null) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'name and price are required' })
  }

  const existing = await Product.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } })
  if (existing) {
    return res.status(409).json({ success: false, error: 'productExists', message: 'A product with this name already exists' })
  }

  const product = await Product.create({
    name: name.trim(),
    quantity: Number(quantity),
    price: Number(price),
    unit,
    category
  })

  return res.status(201).json({ success: true, data: product })
})

router.put('/:id', requireRole(['admin']), async (req, res) => {
  const allowed = ['name', 'quantity', 'unit', 'price', 'category']
  const updates = {}
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = req.body[key]
    }
  }
  if (updates.name) {
    updates.name = updates.name.trim()
  }

  const product = await Product.findById(req.params.id)
  if (!product) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Product not found' })
  }

  Object.assign(product, updates)
  await product.save()

  return res.json({ success: true, data: product })
})

router.delete('/:id', requireRole(['admin']), async (req, res) => {
  const product = await Product.findById(req.params.id)
  if (!product) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Product not found' })
  }

  await product.deleteOne()
  return res.json({ success: true, message: 'Product deleted successfully' })
})

router.get('/production', requireRole(['admin']), async (req, res) => {
  const pagination = getPagination(req)

  let productionLogs
  let total
  if (pagination) {
    total = await Production.countDocuments()
    productionLogs = await Production.find().sort('-date').skip(pagination.skip).limit(pagination.limit)
  } else {
    productionLogs = await Production.find().sort('-date')
  }

  return res.json({
    success: true,
    data: productionLogs,
    ...(pagination ? { pagination: buildPagination(pagination, total) } : {})
  })
})

router.post('/production', requireRole(['admin']), async (req, res) => {
  const { productId, quantity, date, ingredientsUsed = [] } = req.body

  if (!productId || quantity == null) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'productId and quantity are required' })
  }

  const product = await Product.findById(productId)
  if (!product) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Product not found' })
  }

  const batchQty = Number(quantity)
  if (!(batchQty > 0)) {
    return res.status(400).json({ success: false, error: 'invalidQuantity', message: 'quantity must be greater than zero' })
  }

  const used = (Array.isArray(ingredientsUsed) ? ingredientsUsed : [])
    .filter((item) => item && item.ingredientId != null && Number(item.quantity) > 0)
    .map((item) => ({ ingredientId: item.ingredientId, quantity: Number(item.quantity) }))

  const ingredientDocs = new Map()
  for (const item of used) {
    if (ingredientDocs.has(item.ingredientId)) continue
    const ingredient = await Ingredient.findById(item.ingredientId)
    if (!ingredient) {
      return res.status(404).json({ success: false, error: 'ingredientNotFound', message: `Ingredient not found: ${item.ingredientId}` })
    }
    ingredientDocs.set(item.ingredientId, ingredient)
  }

  const insufficient = used.find((item) => (ingredientDocs.get(item.ingredientId)?.quantity || 0) < item.quantity)
  if (insufficient) {
    const ingredient = ingredientDocs.get(insufficient.ingredientId)
    return res.status(400).json({
      success: false,
      error: 'insufficientIngredientStock',
      message: `Insufficient stock for ${ingredient ? ingredient.name : insufficient.ingredientId}. Available: ${ingredient ? ingredient.quantity : 0}`
    })
  }

  const productionDate = date ? new Date(date) : new Date()
  const enrichedUsed = []

  for (const item of used) {
    const ingredient = ingredientDocs.get(item.ingredientId)
    const totalCost = item.quantity * ingredient.unitCost
    enrichedUsed.push({
      ingredientId: ingredient.id,
      name: ingredient.name,
      ingredientName: ingredient.name,
      quantity: item.quantity,
      unitCost: ingredient.unitCost,
      totalCost
    })
  }

  // Validate the production record before mutating any stock
  await new Production({
    productId: product.id,
    productName: product.name,
    quantity: batchQty,
    date: productionDate,
    ingredientsUsed: enrichedUsed
  }).validate()

  product.quantity += batchQty
  await product.save()

  for (const item of used) {
    const ingredient = ingredientDocs.get(item.ingredientId)
    ingredient.quantity -= item.quantity
    await ingredient.save()

    await IngredientTransaction.create({
      type: 'usage',
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      quantity: item.quantity,
      unitCost: ingredient.unitCost,
      totalCost: item.quantity * ingredient.unitCost,
      date: productionDate,
      supplier: null,
      reason: `Production - ${product.name}`
    })
  }

  const productionRecord = await Production.create({
    productId: product.id,
    productName: product.name,
    quantity: batchQty,
    date: productionDate,
    ingredientsUsed: enrichedUsed
  })

  return res.status(201).json({ success: true, data: productionRecord })
})

router.delete('/production/:id', requireRole(['admin']), async (req, res) => {
  const productionRecord = await Production.findById(req.params.id)
  if (!productionRecord) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Production record not found' })
  }

  const product = await Product.findById(productionRecord.productId)
  if (product) {
    product.quantity = Math.max(0, product.quantity - Number(productionRecord.quantity))
    await product.save()
  }

  if (Array.isArray(productionRecord.ingredientsUsed)) {
    for (const item of productionRecord.ingredientsUsed) {
      if (!item.ingredientId) continue
      const ingredient = await Ingredient.findById(item.ingredientId)
      if (ingredient) {
        ingredient.quantity += Number(item.quantity) || 0
        await ingredient.save()

        await IngredientTransaction.create({
          type: 'usage',
          ingredientId: ingredient.id,
          ingredientName: ingredient.name,
          quantity: -1 * (Number(item.quantity) || 0),
          unitCost: item.unitCost || ingredient.unitCost,
          totalCost: -1 * (Number(item.totalCost) || 0),
          date: new Date(),
          supplier: null,
          reason: `Production reverted - ${productionRecord.productName}`
        })
      }
    }
  }

  await productionRecord.deleteOne()
  return res.json({ success: true, message: 'Production record deleted successfully' })
})

export default router
