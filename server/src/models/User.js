import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, enum: ['admin', 'seller'], default: 'seller' },
    shopId: { type: String, default: null }
  },
  { timestamps: true }
)

userSchema.set('toJSON', {
  transform(_, ret) {
    delete ret.passwordHash
    ret.id = ret._id
    delete ret._id
    delete ret.__v
  }
})

export default mongoose.models.User || mongoose.model('User', userSchema)
