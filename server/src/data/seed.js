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
import Expense from '../models/Expense.js'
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
    Expense.deleteMany(),
    Shop.deleteMany()
  ])

  const passwordHash = await bcrypt.hash('password123', 10)

  const users = await User.create([
    { fullName: 'System Admin', username: 'admin', passwordHash, role: 'admin', shopId: null },
    { fullName: 'Gombora', username: 'gombora', passwordHash, role: 'seller', shopId: 'shop_a' },
    { fullName: 'Hospital', username: 'hospital', passwordHash, role: 'seller', shopId: 'shop_b' }
  ])

  await Shop.create([
    { shopId: 'shop_a', name: 'Gombora', displayName: 'Gombora', nameAm: 'ጎምቦራ' },
    { shopId: 'shop_b', name: 'Hospital', displayName: 'Hospital', nameAm: 'ሆስፒታል' }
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
    { name: 'Normal Bread 20', nameAm: 'ᓓርማል ዳቦ ባለ 20', quantity: 50, unit: 'pieces', price: 20 },
    { name: 'Normal Bread 30', nameAm: 'ᓓርማል ዳቦ ባለ 30', quantity: 50, unit: 'pieces', price: 30 },
    { name: 'Slice Cake', nameAm: 'ስላይስ ኬክ', quantity: 30, unit: 'pieces', price: 80 },
    { name: 'Sweet Slice', nameAm: 'ስላይስ ጣፋጭ', quantity: 30, unit: 'pieces', price: 80 },
    { name: 'Mini Donut', nameAm: 'ሚኒ ዶናት', quantity: 40, unit: 'pieces', price: 80 },
    { name: 'Muffin', nameAm: 'ሙፊን', quantity: 40, unit: 'pieces', price: 40 },
    { name: 'Donut', nameAm: 'ዶናት', quantity: 40, unit: 'pieces', price: 70 },
    { name: 'Bolbolina', nameAm: 'ቦልቦሊና', quantity: 40, unit: 'pieces', price: 40 },
    { name: 'Biscuit', nameAm: 'ብስኩት', quantity: 50, unit: 'pieces', price: 30 },
    { name: 'Samosa', nameAm: 'ሳንቡሳ', quantity: 50, unit: 'pieces', price: 30 },
    { name: 'Mukhnashnya', nameAm: 'ሙክንሻኛ', quantity: 30, unit: 'pieces', price: 50 },
    { name: 'Tekorach', nameAm: 'ተቆራጭ', quantity: 30, unit: 'pieces', price: 80 },
    { name: 'Brownie', nameAm: 'ብራውኒ', quantity: 30, unit: 'pieces', price: 80 },
    { name: 'Ambash', nameAm: 'አምባሽ', quantity: 20, unit: 'pieces', price: 200 },
    { name: 'Injera', nameAm: 'እንጀራ', quantity: 50, unit: 'pieces', price: 30 },
    { name: 'Mafin', nameAm: 'ማፍን', quantity: 30, unit: 'pieces', price: 80 },
    { name: 'Cup Cake', nameAm: 'ካብ ኬክ', quantity: 30, unit: 'pieces', price: 80 },
    { name: 'Raisin/Zebib', nameAm: 'ዘቢብ', quantity: 30, unit: 'pieces', price: 80 },
    { name: 'Tiramisu', nameAm: 'ቴራሚሱ', quantity: 20, unit: 'pieces', price: 100 },
    { name: 'Ciabatta', nameAm: 'ቻባታ', quantity: 50, unit: 'pieces', price: 10 },
    { name: 'Cake', nameAm: 'ኬክ', quantity: 10, unit: 'pieces', price: 1000 },
    { name: 'Box Cake', nameAm: 'ቦቅስኛ ኬክ', quantity: 20, unit: 'pieces', price: 50 },
    { name: 'Cake Slice', nameAm: 'ተቆራጭ ኬክ', quantity: 30, unit: 'pieces', price: 100 },
    { name: 'Cookies -1', nameAm: 'ኩኪስ -1', quantity: 15, unit: 'pieces', price: 600 },
    { name: 'Cookies -2', nameAm: 'ኩኪስ -2', quantity: 20, unit: 'pieces', price: 350 },
    { name: 'Cookies -3', nameAm: 'ኩኪስ -3', quantity: 25, unit: 'pieces', price: 200 },
    { name: 'Barley Bread', nameAm: 'የገብስ ዳቦ', quantity: 50, unit: 'pieces', price: 20 }
  ])

  await ShopInventory.create([
    { productId: products[0].id, shopId: 'shop_a', quantity: 20 },
    { productId: products[1].id, shopId: 'shop_a', quantity: 15 },
    { productId: products[2].id, shopId: 'shop_a', quantity: 10 },
    { productId: products[0].id, shopId: 'shop_b', quantity: 25 },
    { productId: products[1].id, shopId: 'shop_b', quantity: 20 },
    { productId: products[3].id, shopId: 'shop_b', quantity: 12 }
  ])

  await Sale.create([
    { productId: products[0].id, productName: products[0].name, quantity: 20, price: 20, revenue: 400, date: new Date('2024-01-20'), shopId: 'shop_a', createdBy: users[1].id },
    { productId: products[2].id, productName: products[2].name, quantity: 10, price: 80, revenue: 800, date: new Date('2024-01-20'), shopId: 'shop_a', createdBy: users[1].id },
    { productId: products[5].id, productName: products[5].name, quantity: 15, price: 40, revenue: 600, date: new Date('2024-01-20'), shopId: 'shop_b', createdBy: users[2].id },
    { productId: products[0].id, productName: products[0].name, quantity: 25, price: 20, revenue: 500, date: new Date('2024-01-19'), shopId: 'shop_b', createdBy: users[2].id }
  ])

  await Production.create([
    { productId: products[0].id, productName: products[0].name, quantity: 50, date: new Date('2024-01-20'), ingredientsUsed: [{ name: 'Flour', quantity: 25 }, { name: 'Yeast', quantity: 1 }] },
    { productId: products[1].id, productName: products[1].name, quantity: 40, date: new Date('2024-01-20'), ingredientsUsed: [{ name: 'Flour', quantity: 20 }, { name: 'Butter', quantity: 15 }] },
    { productId: products[5].id, productName: products[5].name, quantity: 30, date: new Date('2024-01-19'), ingredientsUsed: [{ name: 'Flour', quantity: 12 }, { name: 'Sugar', quantity: 8 }, { name: 'Eggs', quantity: 4 }] }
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

  await Expense.create([
    { category: 'salary', title: 'Gombora Staff Salary', amount: 12000, description: 'Monthly salary', date: new Date('2024-01-30'), shopId: 'shop_a', createdBy: users[0].id },
    { category: 'salary', title: 'Hospital Staff Salary', amount: 10000, description: 'Monthly salary', date: new Date('2024-01-30'), shopId: 'shop_b', createdBy: users[0].id },
    { category: 'rental', title: 'Gombora Rent', amount: 15000, description: 'Monthly rent', date: new Date('2024-01-01'), shopId: 'shop_a', createdBy: users[0].id },
    { category: 'rental', title: 'Hospital Rent', amount: 13000, description: 'Monthly rent', date: new Date('2024-01-01'), shopId: 'shop_b', createdBy: users[0].id },
    { category: 'electric', title: 'Electric Bill Gombora', amount: 1800, description: '', date: new Date('2024-01-15'), shopId: 'shop_a', createdBy: users[1].id },
    { category: 'electric', title: 'Electric Bill Hospital', amount: 1500, description: '', date: new Date('2024-01-15'), shopId: 'shop_b', createdBy: users[2].id },
    { category: 'water', title: 'Water Bill Gombora', amount: 400, description: '', date: new Date('2024-01-12'), shopId: 'shop_a', createdBy: users[1].id },
    { category: 'water', title: 'Water Bill Hospital', amount: 350, description: '', date: new Date('2024-01-12'), shopId: 'shop_b', createdBy: users[2].id },
    { category: 'other', title: 'Delivery Motorcycle Fuel', amount: 900, description: 'Fuel for product delivery', date: new Date('2024-01-18'), shopId: null, createdBy: users[0].id }
  ])

  console.log('Seeding complete')
  console.log('Default seeded credentials:')
  console.log('  Admin: username=admin | password=password123')
  console.log('  Gombora seller: username=gombora | password=password123')
  console.log('  Hospital seller: username=hospital | password=password123')
  console.log('These values are for local seed data only and should be changed before production.')
  process.exit(0)
}

seed().catch((error) => {
  console.error('Seed failed:', error)
  process.exit(1)
})
