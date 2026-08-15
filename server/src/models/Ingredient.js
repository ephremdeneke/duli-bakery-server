import mongoose from 'mongoose'

const ingredientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    quantity: { type: Number, required: true, default: 0 },
    unit: { type: String, required: true, default: 'kg' },
    unitCost: { type: Number, required: true, default: 0 },
    supplier: { type: String, default: '' },
    lastPurchase: { type: Date },
    reorderThreshold: { type: Number, default: 0 }
  },
  { timestamps: true }
)

export default mongoose.models.Ingredient || mongoose.model('Ingredient', ingredientSchema)
