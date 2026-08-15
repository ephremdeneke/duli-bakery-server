import mongoose from 'mongoose'

const shopInventorySchema = new mongoose.Schema(
  {
    shopId: { type: String, required: true, trim: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, default: 0 }
  },
  { timestamps: true }
)

shopInventorySchema.index({ shopId: 1, productId: 1 }, { unique: true })

export default mongoose.models.ShopInventory || mongoose.model('ShopInventory', shopInventorySchema)
