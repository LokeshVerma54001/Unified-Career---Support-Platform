import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'

export const authMiddleware = async (req, res, next) => {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null

    if (!token) {
      return res.status(401).json({ error: 'No token provided' })
    }

    const secret = process.env.JWT_SECRET
    if (!secret) {
      console.warn('[backend] JWT_SECRET not set')
      return res.status(500).json({ error: 'Server auth not configured' })
    }

    const payload = jwt.verify(token, secret)
    const user = await User.findById(payload.sub)
    if (!user) {
      return res.status(401).json({ error: 'User not found' })
    }

    req.user = user
    next()
  } catch (err) {
    console.error('[backend] authMiddleware error:', err.message)
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

