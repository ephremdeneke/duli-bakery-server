import mongoose from 'mongoose'

const transferSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    fromShopId: { type: String, required: true },
    toShopId: { type: String, required: true },
    quantity: { type: Number, required: true },
    date: { type: Date, required: true }
  },
  { timestamps: true }
)

export default mongoose.models.Transfer || mongoose.model('Transfer', transferSchema)
