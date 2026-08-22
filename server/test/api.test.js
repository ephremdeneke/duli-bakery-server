import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

import app from '../src/app.js'
import User from '../src/models/User.js'
import Shop from '../src/models/Shop.js'
import Ingredient from '../src/models/Ingredient.js'
import Product from '../src/models/Product.js'
import ShopInventory from '../src/models/ShopInventory.js'

const TEST_DB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/bakeryms_test'

let server
let base
let adminToken
let sellerToken

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  })
  let json = null
  try {
    json = await res.json()
  } catch {
    // no body
  }
  return { status: res.status, body: json }
}

before(async () => {
  await mongoose.connect(TEST_DB_URI)
  await mongoose.connection.db.dropDatabase()

  await Shop.create({ shopId: 'shop_a', name: 'Shop A', displayName: 'Shop A' })
  await User.create({
    fullName: 'Admin',
    username: 'admin',
    passwordHash: await bcrypt.hash('password123', 10),
    role: 'admin',
    shopId: null
  })
  await User.create({
    fullName: 'Seller A',
    username: 'seller_a',
    passwordHash: await bcrypt.hash('password123', 10),
    role: 'seller',
    shopId: 'shop_a'
  })
  const flour = await Ingredient.create({ name: 'Flour', quantity: 100, unitCost: 20 })
  const bread = await Product.create({ name: 'Bread', quantity: 0, price: 30 })
  await ShopInventory.create({ shopId: 'shop_a', productId: bread.id, quantity: 20 })

  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://127.0.0.1:${server.address().port}`

  const adminLogin = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { username: 'admin', password: 'password123' }
  })
  adminToken = adminLogin.body.token

  const sellerLogin = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { username: 'seller_a', password: 'password123' }
  })
  sellerToken = sellerLogin.body.token
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await mongoose.disconnect()
})

test('health endpoint responds', async () => {
  const res = await api('/api/v1/health')
  assert.equal(res.status, 200)
  assert.equal(res.body.success, true)
})

test('signup requires shopId and always creates a seller', async () => {
  const noShop = await api('/api/v1/auth/signup', {
    method: 'POST',
    body: { fullName: 'X', username: 'newuser', password: 'secret123' }
  })
  assert.equal(noShop.status, 400)

  const ok = await api('/api/v1/auth/signup', {
    method: 'POST',
    body: { fullName: 'New Seller', username: 'newuser', password: 'secret123', shopId: 'shop_a' }
  })
  assert.equal(ok.status, 201)
  assert.equal(ok.body.user.role, 'seller')
  assert.ok(ok.body.token)

  const dup = await api('/api/v1/auth/signup', {
    method: 'POST',
    body: { fullName: 'Dup', username: 'newuser', password: 'secret123', shopId: 'shop_a' }
  })
  assert.equal(dup.status, 409)
})

test('purchase creates or adds to an ingredient with a ledger entry', async () => {
  const res = await api('/api/v1/ingredients/transactions', {
    method: 'POST',
    token: adminToken,
    body: { type: 'purchase', name: 'Sugar', quantity: 50, unitCost: 15 }
  })
  assert.equal(res.status, 201)
  assert.equal(res.body.data.quantity, 50)

  const added = await api('/api/v1/ingredients/transactions', {
    method: 'POST',
    token: adminToken,
    body: { type: 'purchase', name: 'Sugar', quantity: 25, unitCost: 16 }
  })
  assert.equal(added.status, 201)
  assert.equal(added.body.data.quantity, 75)

  const audit = await api('/api/v1/audit/ingredients', { token: adminToken })
  const sugarEntries = audit.body.data.filter((t) => t.ingredientName === 'Sugar')
  assert.equal(sugarEntries.length, 2)
})

test('usage deducts stock and rejects insufficient stock', async () => {
  const malformed = await api('/api/v1/ingredients/transactions', {
    method: 'POST',
    token: adminToken,
    body: { type: 'usage', ingredientId: 'not-an-id', quantity: 1 }
  })
  assert.equal(malformed.status, 400)
  assert.equal(malformed.body.error, 'invalidId')

  const missing = await api('/api/v1/ingredients/transactions', {
    method: 'POST',
    token: adminToken,
    body: { type: 'usage', ingredientId: new mongoose.Types.ObjectId().toString(), quantity: 1 }
  })
  assert.equal(missing.status, 404)

  const flour = await Ingredient.findOne({ name: 'Flour' })
  const ok = await api('/api/v1/ingredients/transactions', {
    method: 'POST',
    token: adminToken,
    body: { type: 'usage', ingredientId: flour.id, quantity: 10, reason: 'test' }
  })
  assert.equal(ok.status, 201)
  assert.equal(ok.body.data.quantity, 90)

  const over = await api('/api/v1/ingredients/transactions', {
    method: 'POST',
    token: adminToken,
    body: { type: 'usage', ingredientId: flour.id, quantity: 999 }
  })
  assert.equal(over.status, 400)
  assert.equal(over.body.error, 'insufficientStock')
})

test('list endpoints support pagination', async () => {
  const res = await api('/api/v1/ingredients?page=1&limit=2', { token: adminToken })
  assert.equal(res.status, 200)
  assert.ok(res.body.data.length <= 2)
  assert.equal(res.body.pagination.page, 1)
  assert.equal(res.body.pagination.limit, 2)
  assert.ok(res.body.pagination.total >= 2)
  assert.ok(res.body.pagination.totalPages >= 1)
})

test('production consumes ingredients and creates a ledger + record', async () => {
  const flour = await Ingredient.findOne({ name: 'Flour' })
  const bread = await Product.findOne({ name: 'Bread' })

  const res = await api('/api/v1/products/production', {
    method: 'POST',
    token: adminToken,
    body: { productId: bread.id, quantity: 10, date: '2026-08-15', ingredientsUsed: [{ ingredientId: flour.id, quantity: 5 }] }
  })
  assert.equal(res.status, 201)
  assert.equal(res.body.data.ingredientsUsed[0].totalCost, 100)
  assert.equal(res.body.data.ingredientsUsed[0].name, 'Flour')

  const flourAfter = await Ingredient.findOne({ name: 'Flour' })
  const breadAfter = await Product.findOne({ name: 'Bread' })
  assert.equal(flourAfter.quantity, 85)
  assert.equal(breadAfter.quantity, 10)

  const audit = await api('/api/v1/audit/ingredients', { token: adminToken })
  assert.ok(audit.body.data.some((t) => t.reason === 'Production - Bread'))

  const del = await api(`/api/v1/products/production/${res.body.data._id}`, {
    method: 'DELETE',
    token: adminToken
  })
  assert.equal(del.status, 200)

  const flourReverted = await Ingredient.findOne({ name: 'Flour' })
  const breadReverted = await Product.findOne({ name: 'Bread' })
  assert.equal(flourReverted.quantity, 90)
  assert.equal(breadReverted.quantity, 0)
})

test('product PUT only allows whitelisted fields', async () => {
  const bread = await Product.findOne({ name: 'Bread' })
  const res = await api(`/api/v1/products/${bread.id}`, {
    method: 'PUT',
    token: adminToken,
    body: { price: 40, hacked: 'nope' }
  })
  assert.equal(res.status, 200)
  assert.equal(res.body.data.price, 40)
  assert.equal(res.body.data.hacked, undefined)
})

test('sales deduct inventory, block oversell, and restore on void', async () => {
  const bread = await Product.findOne({ name: 'Bread' })

  const over = await api('/api/v1/sales', {
    method: 'POST',
    token: adminToken,
    body: { productId: bread.id, shopId: 'shop_a', quantity: 999, price: 30 }
  })
  assert.equal(over.status, 400)
  assert.equal(over.body.error, 'insufficientInventory')

  const ok = await api('/api/v1/sales', {
    method: 'POST',
    token: adminToken,
    body: { productId: bread.id, shopId: 'shop_a', quantity: 5, price: 30 }
  })
  assert.equal(ok.status, 201)
  assert.equal(ok.body.data.revenue, 150)

  const invAfterSale = await ShopInventory.findOne({ shopId: 'shop_a', productId: bread.id })
  assert.equal(invAfterSale.quantity, 15)

  const del = await api(`/api/v1/sales/${ok.body.data._id}`, { method: 'DELETE', token: adminToken })
  assert.equal(del.status, 200)

  const invAfterVoid = await ShopInventory.findOne({ shopId: 'shop_a', productId: bread.id })
  assert.equal(invAfterVoid.quantity, 20)
})

test('sellers are scoped to their own shop', async () => {
  const bread = await Product.findOne({ name: 'Bread' })

  const sale = await api('/api/v1/sales', {
    method: 'POST',
    token: sellerToken,
    body: { productId: bread.id, shopId: 'other_shop', quantity: 2, price: 30 }
  })
  assert.equal(sale.status, 201)
  assert.equal(sale.body.data.shopId, 'shop_a')

  const list = await api('/api/v1/sales', { token: sellerToken })
  assert.ok(list.body.data.every((s) => s.shopId === 'shop_a'))
})

test('admin can list users and reset a password', async () => {
  await User.create({
    fullName: 'Reset Me',
    username: 'reset_me',
    passwordHash: await bcrypt.hash('oldpass123', 10),
    role: 'seller',
    shopId: 'shop_a'
  })

  const forbidden = await api('/api/v1/users', { token: sellerToken })
  assert.equal(forbidden.status, 403)

  const list = await api('/api/v1/users', { token: adminToken })
  assert.equal(list.status, 200)
  const target = list.body.data.find((u) => u.username === 'reset_me')
  assert.ok(target)
  assert.equal(target.passwordHash, undefined)

  const weak = await api(`/api/v1/users/${target.id}/password`, {
    method: 'PUT',
    token: adminToken,
    body: { newPassword: '123' }
  })
  assert.equal(weak.status, 400)

  const reset = await api(`/api/v1/users/${target.id}/password`, {
    method: 'PUT',
    token: adminToken,
    body: { newPassword: 'brandnew99' }
  })
  assert.equal(reset.status, 200)

  const login = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { username: 'reset_me', password: 'brandnew99' }
  })
  assert.equal(login.status, 200)
})

test('login lockout blocks after repeated failures', async () => {
  for (let i = 0; i < 5; i += 1) {
    const res = await api('/api/v1/auth/login', {
      method: 'POST',
      body: { username: 'locktest', password: 'wrong' }
    })
    assert.equal(res.status, 401)
  }

  const locked = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { username: 'locktest', password: 'wrong' }
  })
  assert.equal(locked.status, 429)

  const lockedCorrect = await api('/api/v1/auth/login', {
    method: 'POST',
    body: { username: 'locktest', password: 'irrelevant' }
  })
  assert.equal(lockedCorrect.status, 429)
})

test('expenses CRUD works and validates category', async () => {
  const created = await api('/api/v1/expenses', {
    method: 'POST',
    token: adminToken,
    body: { category: 'salary', title: 'January Salary', amount: 12000, date: '2024-01-30' }
  })
  assert.equal(created.status, 201)
  assert.equal(created.body.data.category, 'salary')
  assert.equal(created.body.data.amount, 12000)

  const invalid = await api('/api/v1/expenses', {
    method: 'POST',
    token: adminToken,
    body: { category: 'vacation', title: 'Bad', amount: 100 }
  })
  assert.equal(invalid.status, 400)

  const missing = await api('/api/v1/expenses', {
    method: 'POST',
    token: adminToken,
    body: { category: 'rental' }
  })
  assert.equal(missing.status, 400)

  const sellerCreated = await api('/api/v1/expenses', {
    method: 'POST',
    token: sellerToken,
    body: { category: 'electric', title: 'Shop A Electric', amount: 500 }
  })
  assert.equal(sellerCreated.status, 201)
  assert.equal(sellerCreated.body.data.shopId, 'shop_a')

  const updated = await api(`/api/v1/expenses/${created.body.data._id}`, {
    method: 'PUT',
    token: adminToken,
    body: { amount: 13000 }
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.body.data.amount, 13000)

  const listAdmin = await api('/api/v1/expenses', { token: adminToken })
  assert.equal(listAdmin.status, 200)
  assert.ok(listAdmin.body.data.length >= 2)

  const listSeller = await api('/api/v1/expenses', { token: sellerToken })
  assert.equal(listSeller.status, 200)
  assert.ok(listSeller.body.data.every((e) => e.shopId === 'shop_a' || e.shopId === null))

  const removed = await api(`/api/v1/expenses/${created.body.data._id}`, {
    method: 'DELETE',
    token: adminToken
  })
  assert.equal(removed.status, 200)
})
