import mongoose from 'mongoose'

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    console.warn('[backend] MONGODB_URI is not set. MongoDB features will not work until configured.')
    return
  }

  try {
    await mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB || 'ucsp',
    })
    console.log('[backend] Connected to MongoDB')
  } catch (err) {
    console.error('[backend] MongoDB connection error:', err.message)
  }
}

