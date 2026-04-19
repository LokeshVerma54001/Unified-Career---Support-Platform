import { User } from '../models/User.js'

export const updateResume = async (req, res) => {
  try {
    const userId = req.user.id // assuming auth middleware sets this
    const { text } = req.body

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Resume text is required' })
    }

    const user = await User.findById(userId)

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    user.resume = {
      text: text.trim(),
      updatedAt: new Date()
    }

    await user.save()

    res.status(200).json({
      message: 'Resume updated successfully',
      resume: user.resume
    })
  } catch (error) {
    console.error('Update resume error:', error)
    res.status(500).json({ error: 'Server error' })
  }
}