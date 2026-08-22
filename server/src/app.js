import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import 'express-async-errors'

import authRoutes from './routes/auth.js'
import usersRoutes from './routes/users.js'
import ingredientsRoutes from './routes/ingredients.js'
import productsRoutes from './routes/products.js'
import transfersRoutes from './routes/transfers.js'
import suppliersRoutes from './routes/suppliers.js'
import shopsRoutes from './routes/shops.js'
import shopInventoriesRoutes from './routes/shopInventories.js'
import salesRoutes from './routes/sales.js'
import expensesRoutes from './routes/expenses.js'
import auditRoutes from './routes/audit.js'
import { authenticate } from './middleware/auth.js'
import { rateLimit } from './middleware/rateLimit.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()

app.use(cors())
app.use(express.json())
app.use(morgan('dev'))

app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'BakeryMS API is running' })
})

app.use('/api/v1/auth', rateLimit({ windowMs: 60000, max: 20 }), authRoutes)
app.use('/api/v1/users', authenticate, usersRoutes)
app.use('/api/v1/ingredients', authenticate, ingredientsRoutes)
app.use('/api/v1/products', authenticate, productsRoutes)
app.use('/api/v1/suppliers', authenticate, suppliersRoutes)
app.use('/api/v1/shops', authenticate, shopsRoutes)
app.use('/api/v1/shop-inventories', authenticate, shopInventoriesRoutes)
app.use('/api/v1/transfers', authenticate, transfersRoutes)
app.use('/api/v1/sales', authenticate, salesRoutes)
app.use('/api/v1/expenses', authenticate, expensesRoutes)
app.use('/api/v1/audit', authenticate, auditRoutes)

app.use(errorHandler)

export default app
