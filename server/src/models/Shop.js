import mongoose from 'mongoose'

const shopSchema = new mongoose.Schema(
  {
    shopId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    displayName: { type: String, required: true, trim: true },
    nameAm: { type: String, default: '' }
  },
  { timestamps: true }
)

shopSchema.set('toJSON', {
  transform(_, ret) {
    ret.id = ret.shopId
    delete ret.shopId
    delete ret._id
    delete ret.__v
  }
})

export default mongoose.models.Shop || mongoose.model('Shop', shopSchema)
