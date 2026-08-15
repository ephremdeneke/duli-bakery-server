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

export default mongoose.models.IngredientTransaction || mongoose.model('IngredientTransaction', transactionSchema)
