import express from 'express'
import Product from '../models/Product.js'
import ShopInventory from '../models/ShopInventory.js'
import Transfer from '../models/Transfer.js'
import { requireRole } from '../middleware/auth.js'
import { getPagination, buildPagination } from '../utils/paginate.js'

const router = express.Router()

router.get('/', requireRole(['admin']), async (req, res) => {
  const pagination = getPagination(req)

  let transfers
  let total
  if (pagination) {
    total = await Transfer.countDocuments()
    transfers = await Transfer.find().sort('-date').skip(pagination.skip).limit(pagination.limit)
  } else {
    transfers = await Transfer.find().sort('-date')
  }

  return res.json({
    success: true,
    data: transfers,
    ...(pagination ? { pagination: buildPagination(pagination, total) } : {})
  })
})

router.post('/', requireRole(['admin']), async (req, res) => {
  const { productId, toShopId, quantity, date } = req.body

  if (!productId || !toShopId || quantity == null) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'productId, toShopId, and quantity are required' })
  }

  const product = await Product.findById(productId)
  if (!product) {
    return res.status(404).json({ success: false, error: 'productNotFound', message: 'Product not found' })
  }

  if (product.quantity < Number(quantity)) {
    return res.status(400).json({ success: false, error: 'insufficientStock', message: 'Warehouse does not have enough stock' })
  }

  product.quantity -= Number(quantity)
  await product.save()

  const inventory = await ShopInventory.findOne({ productId: product.id, shopId: toShopId })
  if (inventory) {
    inventory.quantity += Number(quantity)
    await inventory.save()
  } else {
    await ShopInventory.create({ productId: product.id, shopId: toShopId, quantity: Number(quantity) })
  }

  const transferRecord = await Transfer.create({
    productId: product.id,
    productName: product.name,
    fromShopId: 'warehouse',
    toShopId,
    quantity: Number(quantity),
    date: date ? new Date(date) : new Date()
  })

  return res.status(201).json({ success: true, data: transferRecord })
})

router.post('/batch', requireRole(['admin']), async (req, res) => {
  const { toShopId, date, items } = req.body

  if (!toShopId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'toShopId and items are required' })
  }

  const normalizedItems = items.map(item => ({
    productId: item.productId,
    quantity: Number(item.quantity)
  }))

  if (normalizedItems.some(item => !item.productId || !Number.isFinite(item.quantity) || item.quantity <= 0)) {
    return res.status(400).json({ success: false, error: 'invalidItems', message: 'Each item requires a productId and a positive quantity' })
  }

  const products = await Product.find({ _id: { $in: normalizedItems.map(i => i.productId) } })
  const productMap = new Map(products.map(p => [p.id, p]))

  for (const item of normalizedItems) {
    const product = productMap.get(item.productId)
    if (!product) {
      return res.status(404).json({ success: false, error: 'productNotFound', message: 'A product in the transfer was not found' })
    }
    if (product.quantity < item.quantity) {
      return res.status(400).json({ success: false, error: 'insufficientStock', message: `Insufficient stock for ${product.name}` })
    }
  }

  const transferDate = date ? new Date(date) : new Date()
  const created = []

  for (const item of normalizedItems) {
    const product = productMap.get(item.productId)

    product.quantity -= item.quantity
    await product.save()

    const inventory = await ShopInventory.findOne({ productId: product.id, shopId: toShopId })
    if (inventory) {
      inventory.quantity += item.quantity
      await inventory.save()
    } else {
      await ShopInventory.create({ productId: product.id, shopId: toShopId, quantity: item.quantity })
    }

    const transferRecord = await Transfer.create({
      productId: product.id,
      productName: product.name,
      fromShopId: 'warehouse',
      toShopId,
      quantity: item.quantity,
      date: transferDate
    })
    created.push(transferRecord)
  }

  return res.status(201).json({ success: true, data: created })
})

export default router
