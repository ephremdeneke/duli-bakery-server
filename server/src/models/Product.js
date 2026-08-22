import mongoose from 'mongoose'

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    nameAm: { type: String, default: '' },
    quantity: { type: Number, required: true, default: 0 },
    unit: { type: String, required: true, default: 'pieces' },
    price: { type: Number, required: true, default: 0 },
    category: { type: String, default: 'bakery' }
  },
  { timestamps: true }
)

export default mongoose.models.Product || mongoose.model('Product', productSchema)
