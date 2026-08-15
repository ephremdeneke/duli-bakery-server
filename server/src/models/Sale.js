import mongoose from 'mongoose'

const saleSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true },
    revenue: { type: Number, required: true },
    date: { type: Date, required: true },
    shopId: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
)

saleSchema.index({ shopId: 1, date: -1 })
saleSchema.index({ date: -1 })

export default mongoose.models.Sale || mongoose.model('Sale', saleSchema)
