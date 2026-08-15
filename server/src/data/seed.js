import dotenv from 'dotenv'
dotenv.config()

import { connectDatabase } from '../config/db.js'
import User from '../models/User.js'
import Ingredient from '../models/Ingredient.js'
import Supplier from '../models/Supplier.js'
import Product from '../models/Product.js'
import ShopInventory from '../models/ShopInventory.js'
import Sale from '../models/Sale.js'
import Production from '../models/Production.js'
import Transfer from '../models/Transfer.js'
import IngredientTransaction from '../models/IngredientTransaction.js'
import Shop from '../models/Shop.js'
import bcrypt from 'bcryptjs'

async function seed() {
  await connectDatabase()

  console.log('Seeding bakery MS database...')

  await Promise.all([
    User.deleteMany(),
    Ingredient.deleteMany(),
    Supplier.deleteMany(),
    Product.deleteMany(),
    ShopInventory.deleteMany(),
    Sale.deleteMany(),
    Production.deleteMany(),
    Transfer.deleteMany(),
    IngredientTransaction.deleteMany(),
    Shop.deleteMany()
  ])

  const passwordHash = await bcrypt.hash('password123', 10)

  const users = await User.create([
    { fullName: 'System Admin', username: 'admin', passwordHash, role: 'admin', shopId: null },
    { fullName: 'shop one', username: 'shop_one', passwordHash, role: 'seller', shopId: 'shop_a' },
    { fullName: 'shop two', username: 'shop_two', passwordHash, role: 'seller', shopId: 'shop_b' }
  ])

  await Shop.create([
    { shopId: 'shop_a', name: 'shop one', displayName: 'Shop One', nameAm: 'ቅርንጫፍ አንድ' },
    { shopId: 'shop_b', name: 'Kazanchis Shop', displayName: 'Kazanchis Shop', nameAm: 'ቅርንጫፍ ሁለት' },
    { shopId: 'shop_c', name: 'External Retail', displayName: 'External Retail', nameAm: 'የውጪ ሽያጭ' }
  ])

  const ingredients = await Ingredient.create([
    { name: 'Flour', quantity: 500, unit: 'kg', unitCost: 2.5, supplier: 'GrainCo', lastPurchase: new Date('2024-01-15'), reorderThreshold: 100 },
    { name: 'Sugar', quantity: 200, unit: 'kg', unitCost: 1.8, supplier: 'SweetSupplies', lastPurchase: new Date('2024-01-10'), reorderThreshold: 50 },
    { name: 'Eggs', quantity: 150, unit: 'dozen', unitCost: 3.0, supplier: 'FarmFresh', lastPurchase: new Date('2024-01-12'), reorderThreshold: 30 },
    { name: 'Butter', quantity: 80, unit: 'kg', unitCost: 8.0, supplier: 'DairyPlus', lastPurchase: new Date('2024-01-14'), reorderThreshold: 20 },
    { name: 'Yeast', quantity: 15, unit: 'kg', unitCost: 12.0, supplier: 'GrainCo', lastPurchase: new Date('2024-01-08'), reorderThreshold: 10 },
    { name: 'Milk', quantity: 45, unit: 'liters', unitCost: 1.2, supplier: 'DairyPlus', lastPurchase: new Date('2024-01-13'), reorderThreshold: 20 }
  ])

  await Supplier.create([
    { name: 'GrainCo', contact: 'john@grainco.com', phone: '555-0101', ingredientsSupplied: ['Flour', 'Yeast'] },
    { name: 'SweetSupplies', contact: 'sarah@sweetsupplies.com', phone: '555-0102', ingredientsSupplied: ['Sugar'] },
    { name: 'FarmFresh', contact: 'mike@farmfresh.com', phone: '555-0103', ingredientsSupplied: ['Eggs'] },
    { name: 'DairyPlus', contact: 'lISA@dairyplus.com', phone: '555-0104', ingredientsSupplied: ['Butter', 'Milk'] }
  ])

  const products = await Product.create([
    { name: 'Sourdough Bread', quantity: 45, unit: 'loaves', price: 5.0 },
    { name: 'Croissant', quantity: 120, unit: 'pieces', price: 2.5 },
    { name: 'Chocolate Cake', quantity: 8, unit: 'whole cakes', price: 35.0 },
    { name: 'Blueberry Muffin', quantity: 60, unit: 'pieces', price: 3.0 },
    { name: 'Baguette', quantity: 30, unit: 'loaves', price: 4.0 }
  ])

  await ShopInventory.create([
    { productId: products[0].id, shopId: 'shop_a', quantity: 10 },
    { productId: products[1].id, shopId: 'shop_a', quantity: 25 },
    { productId: products[3].id, shopId: 'shop_a', quantity: 15 },
    { productId: products[0].id, shopId: 'shop_b', quantity: 5 },
    { productId: products[1].id, shopId: 'shop_b', quantity: 20 },
    { productId: products[4].id, shopId: 'shop_b', quantity: 10 }
  ])

  await Sale.create([
    { productId: products[0].id, productName: products[0].name, quantity: 20, price: 5.0, revenue: 100, date: new Date('2024-01-20'), shopId: 'shop_a', createdBy: users[1].id },
    { productId: products[1].id, productName: products[1].name, quantity: 50, price: 2.5, revenue: 125, date: new Date('2024-01-20'), shopId: 'shop_a', createdBy: users[1].id },
    { productId: products[3].id, productName: products[3].name, quantity: 30, price: 3.0, revenue: 90, date: new Date('2024-01-20'), shopId: 'shop_b', createdBy: users[2].id },
    { productId: products[0].id, productName: products[0].name, quantity: 15, price: 5.0, revenue: 75, date: new Date('2024-01-19'), shopId: 'shop_b', createdBy: users[2].id }
  ])

  await Production.create([
    { productId: products[0].id, productName: products[0].name, quantity: 50, date: new Date('2024-01-20'), ingredientsUsed: [{ name: 'Flour', quantity: 25 }, { name: 'Yeast', quantity: 1 }] },
    { productId: products[1].id, productName: products[1].name, quantity: 60, date: new Date('2024-01-20'), ingredientsUsed: [{ name: 'Flour', quantity: 20 }, { name: 'Butter', quantity: 15 }] },
    { productId: products[3].id, productName: products[3].name, quantity: 40, date: new Date('2024-01-19'), ingredientsUsed: [{ name: 'Flour', quantity: 12 }, { name: 'Sugar', quantity: 8 }, { name: 'Eggs', quantity: 4 }] }
  ])

  await Transfer.create([
    { productId: products[0].id, productName: products[0].name, fromShopId: 'warehouse', toShopId: 'shop_a', quantity: 10, date: new Date('2024-01-18') },
    { productId: products[1].id, productName: products[1].name, fromShopId: 'warehouse', toShopId: 'shop_a', quantity: 25, date: new Date('2024-01-18') },
    { productId: products[0].id, productName: products[0].name, fromShopId: 'warehouse', toShopId: 'shop_b', quantity: 5, date: new Date('2024-01-19') }
  ])

  await IngredientTransaction.create([
    { type: 'purchase', ingredientId: ingredients[0].id, ingredientName: ingredients[0].name, quantity: 200, unitCost: 2.5, totalCost: 500, date: new Date('2024-01-15'), supplier: 'GrainCo', reason: null },
    { type: 'usage', ingredientId: ingredients[0].id, ingredientName: ingredients[0].name, quantity: 25, unitCost: 2.5, totalCost: 62.5, date: new Date('2024-01-20'), supplier: null, reason: 'Production Batch 1' },
    { type: 'purchase', ingredientId: ingredients[1].id, ingredientName: ingredients[1].name, quantity: 100, unitCost: 1.8, totalCost: 180, date: new Date('2024-01-10'), supplier: 'SweetSupplies', reason: null },
    { type: 'usage', ingredientId: ingredients[0].id, ingredientName: ingredients[0].name, quantity: 20, unitCost: 2.5, totalCost: 50, date: new Date('2024-01-20'), supplier: null, reason: 'Production Batch 2' },
    { type: 'purchase', ingredientId: ingredients[2].id, ingredientName: ingredients[2].name, quantity: 50, unitCost: 3.0, totalCost: 150, date: new Date('2024-01-12'), supplier: 'FarmFresh', reason: null },
    { type: 'usage', ingredientId: ingredients[2].id, ingredientName: ingredients[2].name, quantity: 12, unitCost: 3.0, totalCost: 36, date: new Date('2024-01-19'), supplier: null, reason: 'Production Batch 3' }
  ])

  console.log('Seeding complete')
  console.log('Default seeded credentials:')
  console.log('  Admin: username=admin | password=password123')
  console.log('  Shop A seller: username=shop_one | password=password123')
  console.log('  Shop B seller: username=shop_two | password=password123')
  console.log('These values are for local seed data only and should be changed before production.')
  process.exit(0)
}

seed().catch((error) => {
  console.error('Seed failed:', error)
  process.exit(1)
})
