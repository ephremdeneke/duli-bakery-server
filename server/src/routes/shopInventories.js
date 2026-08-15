import express from 'express'
import Product from '../models/Product.js'
import ShopInventory from '../models/ShopInventory.js'
import { requireRole } from '../middleware/auth.js'

const router = express.Router()

router.get('/', requireRole(['admin', 'seller']), async (req, res) => {
  const query = {}

  if (req.user.role === 'seller') {
    query.shopId = req.user.shopId
  }

  const inventories = await ShopInventory.find(query).populate('productId').sort('shopId')

  const serialized = inventories.map((inventory) => {
    const obj = inventory.toObject()
    const product = obj.productId
    return {
      ...obj,
      productId: product?._id?.toString() || product,
      productName: product?.name || null
    }
  })

  return res.json({ success: true, data: serialized })
})

router.post('/', requireRole(['admin', 'seller']), async (req, res) => {
  const { productId, shopId, quantityChange, quantity } = req.body
  const resolvedShopId = req.user.role === 'seller' ? req.user.shopId : shopId

  if (!productId || !resolvedShopId) {
    return res.status(400).json({ success: false, error: 'missingFields', message: 'productId and shopId are required' })
  }

  const product = await Product.findById(productId)
  if (!product) {
    return res.status(404).json({ success: false, error: 'productNotFound', message: 'Product not found' })
  }

  const delta = Number(quantityChange ?? quantity ?? 0)
  const inventory = await ShopInventory.findOne({ productId, shopId: resolvedShopId })

  if (inventory) {
    inventory.quantity = Math.max(0, inventory.quantity + delta)
    await inventory.save()
    return res.json({ success: true, data: inventory })
  }

  const created = await ShopInventory.create({
    productId,
    shopId: resolvedShopId,
    quantity: Math.max(0, delta)
  })

  return res.status(201).json({ success: true, data: created })
})

export default router
