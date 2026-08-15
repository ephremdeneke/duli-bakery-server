import express from 'express'
import Product from '../models/Product.js'
import ShopInventory from '../models/ShopInventory.js'
import Sale from '../models/Sale.js'
import { requireRole } from '../middleware/auth.js'
import { getPagination, buildPagination } from '../utils/paginate.js'

const router = express.Router()

router.get('/', requireRole(['admin', 'seller']), async (req, res) => {
  const { shopId, startDate, endDate } = req.query
  const query = {}

  if (req.user.role === 'seller') {
    query.shopId = req.user.shopId
  } else if (shopId && shopId !== 'all') {
    query.shopId = shopId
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

  let sales
  let total
  if (pagination) {
    total = await Sale.countDocuments(query)
    sales = await Sale.find(query).sort('-date').skip(pagination.skip).limit(pagination.limit)
  } else {
    sales = await Sale.find(query).sort('-date')
  }

  return res.json({
    success: true,
    data: sales,
    ...(pagination ? { pagination: buildPagination(pagination, total) } : {})
  })
})

router.post('/', requireRole(['admin', 'seller']), async (req, res) => {
  const { productId, shopId, quantity, price, date } = req.body
  const resolvedShopId = req.user.role === 'seller' ? req.user.shopId : shopId

  if (!productId || !resolvedShopId || quantity == null || price == null) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'productId, shopId, quantity, and price are required' })
  }

  const inventory = await ShopInventory.findOne({ productId, shopId: resolvedShopId })
  if (!inventory || inventory.quantity < Number(quantity)) {
    return res.status(400).json({ success: false, error: 'insufficientInventory', message: 'Shop inventory does not have enough quantity' })
  }

  const product = await Product.findById(productId)
  if (!product) {
    return res.status(404).json({ success: false, error: 'productNotFound', message: 'Product not found' })
  }

  inventory.quantity -= Number(quantity)
  await inventory.save()

  const saleRecord = await Sale.create({
    productId: product.id,
    productName: product.name,
    quantity: Number(quantity),
    price: Number(price),
    revenue: Number(quantity) * Number(price),
    date: date ? new Date(date) : new Date(),
    shopId: resolvedShopId,
    createdBy: req.user.id
  })

  return res.status(201).json({ success: true, data: saleRecord })
})

router.post('/daily-report', requireRole(['admin', 'seller']), async (req, res) => {
  const { shopId, date, items } = req.body
  const resolvedShopId = req.user.role === 'seller' ? req.user.shopId : shopId

  if (!resolvedShopId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'shopId, date, and items are required' })
  }

  const normalized = items
    .filter((item) => item && item.productId != null && Number(item.quantity) > 0)
    .map((item) => ({ productId: item.productId, quantity: Number(item.quantity), price: item.price }))

  if (normalized.length === 0) {
    return res.status(400).json({ success: false, error: 'noItems', message: 'No items with quantity provided' })
  }

  for (const item of normalized) {
    const inventory = await ShopInventory.findOne({ productId: item.productId, shopId: resolvedShopId })
    if (!inventory || inventory.quantity < item.quantity) {
      const product = await Product.findById(item.productId)
      return res.status(400).json({
        success: false,
        error: 'insufficientInventory',
        message: `Insufficient stock for ${product ? product.name : item.productId}`
      })
    }
  }

  const saleDate = date ? new Date(date) : new Date()
  const created = []

  for (const item of normalized) {
    const product = await Product.findById(item.productId)
    if (!product) {
      return res.status(404).json({ success: false, error: 'productNotFound', message: 'Product not found' })
    }

    const inventory = await ShopInventory.findOne({ productId: item.productId, shopId: resolvedShopId })
    inventory.quantity -= item.quantity
    await inventory.save()

    const unitPrice = Number(item.price) > 0 ? Number(item.price) : product.price

    const saleRecord = await Sale.create({
      productId: product.id,
      productName: product.name,
      quantity: item.quantity,
      price: unitPrice,
      revenue: item.quantity * unitPrice,
      date: saleDate,
      shopId: resolvedShopId,
      createdBy: req.user.id
    })
    created.push(saleRecord)
  }

  return res.status(201).json({ success: true, data: created })
})

router.put('/:id', requireRole(['admin', 'seller']), async (req, res) => {
  const sale = await Sale.findById(req.params.id)
  if (!sale) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Sale record not found' })
  }

  if (req.user.role === 'seller' && sale.shopId !== req.user.shopId) {
    return res.status(403).json({ success: false, error: 'forbidden', message: 'You may only update sales for your own shop' })
  }

  const allowed = ['quantity', 'price', 'date']
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      sale[key] = req.body[key]
    }
  }
  sale.revenue = Number(sale.quantity) * Number(sale.price)
  await sale.save()

  return res.json({ success: true, data: sale })
})

router.delete('/:id', requireRole(['admin', 'seller']), async (req, res) => {
  const sale = await Sale.findById(req.params.id)
  if (!sale) {
    return res.status(404).json({ success: false, error: 'notFound', message: 'Sale record not found' })
  }

  if (req.user.role === 'seller' && sale.shopId !== req.user.shopId) {
    return res.status(403).json({ success: false, error: 'forbidden', message: 'You may only void sales for your own shop' })
  }

  const inventory = await ShopInventory.findOne({ productId: sale.productId, shopId: sale.shopId })
  if (inventory) {
    inventory.quantity += sale.quantity
    await inventory.save()
  } else {
    await ShopInventory.create({ productId: sale.productId, shopId: sale.shopId, quantity: sale.quantity })
  }

  await sale.deleteOne()
  return res.json({ success: true, message: 'Sale voided successfully' })
})

export default router
