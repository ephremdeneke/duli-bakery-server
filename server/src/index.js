import dotenv from 'dotenv'
dotenv.config()

import bcrypt from 'bcryptjs'
import app from './app.js'
import { connectDatabase } from './config/db.js'
import Shop from './models/Shop.js'
import User from './models/User.js'

const port = process.env.PORT || 5000

async function ensureDefaultData() {
  const existingShops = await Shop.countDocuments()
  if (existingShops === 0) {
    await Shop.create([
      { shopId: 'shop_a', name: 'shop one', displayName: 'Shop One', nameAm: 'ቅርንጫፍ አንድ' },
      { shopId: 'shop_b', name: 'shop two', displayName: 'Shop Two', nameAm: 'ቅርንጫፍ ሁለት' }
    ])
  }

  const existingUsers = await User.countDocuments()
  if (existingUsers === 0) {
    const passwordHash = await bcrypt.hash('password123', 10)
    await User.create([
      { fullName: 'System Admin', username: 'admin', passwordHash, role: 'admin', shopId: null },
      { fullName: 'shop one', username: 'shop_one', passwordHash, role: 'seller', shopId: 'shop_a' },
      { fullName: 'shop two', username: 'shop_two', passwordHash, role: 'seller', shopId: 'shop_b' }
    ])
  }
}

await connectDatabase()
await ensureDefaultData()

app.listen(port, () => {
  console.log(`BakeryMS server listening on port ${port}`)
})
