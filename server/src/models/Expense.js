import mongoose from 'mongoose'

const EXPENSE_CATEGORIES = ['salary', 'rental', 'electric', 'water', 'other']

const expenseSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, enum: EXPENSE_CATEGORIES },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    description: { type: String, default: '', trim: true },
    date: { type: Date, required: true },
    shopId: { type: String, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
)

expenseSchema.index({ shopId: 1, date: -1 })
expenseSchema.index({ category: 1, date: -1 })
expenseSchema.index({ date: -1 })

export default mongoose.models.Expense || mongoose.model('Expense', expenseSchema)
export { EXPENSE_CATEGORIES }
