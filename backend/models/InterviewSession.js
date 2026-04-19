import mongoose from 'mongoose'

const messageSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['ai', 'user'],
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
)

const interviewSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      default: '',
    },
    company: {
      type: String,
      default: '',
    },
    resumeText: {
      type: String,
      default: '',
    },
    history: {
      type: [messageSchema],
      default: [],
    },
    // ✅ FIXED: use Mixed instead of Object
    extractedIntroData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
    },
  },
  { timestamps: true }
)

export const InterviewSession =
  mongoose.models.InterviewSession ||
  mongoose.model('InterviewSession', interviewSessionSchema)