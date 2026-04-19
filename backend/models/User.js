import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, default: '' },
    companyPreferences: { type: [String], default: [] },

    // ✅ ADDED FIELD
    resume: {
      text: { type: String, default: '' },
      updatedAt: { type: Date, default: null }
    }

  },
  { timestamps: true }
)

userSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.passwordHash)
}

export const User =
  mongoose.models.User || mongoose.model('User', userSchema)