import mongoose from 'mongoose'

const transactionSchema = new mongoose.Schema(
  {
    type: { type: String, required: true, enum: ['purchase', 'usage'] },
    ingredientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
    ingredientName: { type: String, required: true },
    quantity: { type: Number, required: true },
    unitCost: { type: Number, required: true },
    totalCost: { type: Number, required: true },
    date: { type: Date, required: true },
    supplier: { type: String, default: null },
    reason: { type: String, default: null }
  },
  { timestamps: true }
)

transactionSchema.index({ date: -1 })
transactionSchema.index({ ingredientId: 1, date: -1 })

export default mongoose.models.IngredientTransaction || mongoose.model('IngredientTransaction', transactionSchema)
