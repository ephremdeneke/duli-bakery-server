import mongoose from 'mongoose'

const productionSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true },
    date: { type: Date, required: true },
    ingredientsUsed: {
      type: [
        {
          ingredientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient' },
          name: { type: String, required: true },
          ingredientName: { type: String },
          quantity: { type: Number, required: true },
          unitCost: { type: Number, default: 0 },
          totalCost: { type: Number, default: 0 }
        }
      ],
      default: []
    }
  },
  { timestamps: true }
)

export default mongoose.models.Production || mongoose.model('Production', productionSchema)
