import mongoose from 'mongoose'

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    contact: { type: String, default: '' },
    phone: { type: String, default: '' },
    ingredientsSupplied: { type: [String], default: [] }
  },
  { timestamps: true }
)

export default mongoose.models.Supplier || mongoose.model('Supplier', supplierSchema)
