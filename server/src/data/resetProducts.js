import dotenv from 'dotenv'
dotenv.config()

import fs from 'fs'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/db.js'
import Product from '../models/Product.js'
import ShopInventory from '../models/ShopInventory.js'
import Sale from '../models/Sale.js'
import Production from '../models/Production.js'
import Transfer from '../models/Transfer.js'

const newProducts = [
  { name: 'Normal Bread', quantity: 70, unit: 'piece', price: 10, category: 'Bread' },
  { name: 'Normal Bread', quantity: 120, unit: 'piece', price: 20, category: 'Bread' },
  { name: 'Sesame', quantity: 400, unit: 'piece', price: 80, category: 'Bakery' },
  { name: 'Sweet Pastry', quantity: 400, unit: 'piece', price: 80, category: 'Pastry' },
  { name: 'Muffin', quantity: 400, unit: 'piece', price: 80, category: 'Pastry' },
  { name: 'Cake', quantity: 125, unit: 'piece', price: 40, category: 'Cake' },
  { name: 'Doughnut', quantity: 80, unit: 'piece', price: 70, category: 'Pastry' },
  { name: 'Biscuit', quantity: 80, unit: 'piece', price: 40, category: 'Biscuit' },
  { name: 'Biscuit', quantity: 80, unit: 'piece', price: 30, category: 'Biscuit' },
  { name: 'Sambusa', quantity: 60, unit: 'piece', price: 30, category: 'Pastry' },
  { name: 'Sweet Pastry', quantity: 135, unit: 'piece', price: 50, category: 'Pastry' },
  { name: 'Bread', quantity: 80, unit: 'piece', price: 80, category: 'Bread' },
  { name: 'Zebra Cake', quantity: 80, unit: 'piece', price: 80, category: 'Cake' },
  { name: 'Ambasha', quantity: 1, unit: 'piece', price: 200, category: 'Bread' },
  { name: 'Injera', quantity: 1, unit: 'piece', price: 30, category: 'Traditional Food' },
  { name: 'Muffin', quantity: 80, unit: 'piece', price: 80, category: 'Pastry' },
  { name: 'Cupcake', quantity: 80, unit: 'piece', price: 80, category: 'Cake' },
  { name: 'Raisin', quantity: 80, unit: 'piece', price: 80, category: 'Bakery' },
  { name: 'Rami', quantity: 100, unit: 'piece', price: 100, category: 'Bakery' },
  { name: 'Baga', quantity: 65, unit: 'piece', price: 10, category: 'Bakery' },
  { name: 'Cake', quantity: 1, unit: 'piece', price: 1000, category: 'Cake' },
  { name: 'Decorated Cake', quantity: 1, unit: 'piece', price: 50, category: 'Cake' },
  { name: 'Special Cake', quantity: 1, unit: 'piece', price: 100, category: 'Cake' },
  { name: 'Cake', quantity: 1, unit: 'piece', price: 600, category: 'Cake' },
  { name: 'Cake', quantity: 0.5, unit: 'piece', price: 350, category: 'Cake' },
  { name: 'Cake', quantity: 0.25, unit: 'piece', price: 200, category: 'Cake' },
  { name: 'Barley Bread', quantity: 65, unit: 'piece', price: 20, category: 'Bread' }
]

async function resetProducts() {
  await connectDatabase()

  console.log('Removing old finished-product data...')
  const backupDir = process.env.BACKUP_DIR || 'backup'
  fs.mkdirSync(backupDir, { recursive: true })
  const collections = [
    ['products', Product],
    ['shopInventories', ShopInventory],
    ['sales', Sale],
    ['production', Production],
    ['transfers', Transfer]
  ]
  for (const [label, model] of collections) {
    const docs = await model.find().lean()
    fs.writeFileSync(`${backupDir}/bakeryms_${label}.json`, JSON.stringify(docs, null, 2))
    console.log(`Backed up ${docs.length} ${label} -> ${backupDir}/bakeryms_${label}.json`)
  }

  const deleted = await Promise.all([
    Product.deleteMany(),
    ShopInventory.deleteMany(),
    Sale.deleteMany(),
    Production.deleteMany(),
    Transfer.deleteMany()
  ])
  console.log('Deleted counts:', deleted.map(d => d.deletedCount))

  const indexes = await Product.collection.indexes()
  const uniqueNameIndex = indexes.find(idx => idx.unique && idx.key && idx.key.name === 1)
  if (uniqueNameIndex) {
    await Product.collection.dropIndex(uniqueNameIndex.name)
    console.log(`Dropped unique index on 'name' (${uniqueNameIndex.name}) to allow duplicate names`)
  }

  console.log('Inserting new product list...')
  const inserted = await Product.insertMany(newProducts)
  console.log(`Inserted ${inserted.length} products.`)

  await mongoose.disconnect()
  console.log('Done.')
  process.exit(0)
}

resetProducts().catch((error) => {
  console.error('Reset failed:', error)
  process.exit(1)
})
