import mongoose from 'mongoose'

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bakeryms'

  await mongoose.connect(uri)

  console.log(`Connected to MongoDB at ${uri}`)
}
