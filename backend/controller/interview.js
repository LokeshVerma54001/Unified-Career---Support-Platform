import mongoose from 'mongoose'
import { InterviewSession } from '../models/InterviewSession.js'

// CREATE SESSION
export const createSession = async (req, res) => {
  try {
    const { role = '', company = '', resumeText = '' } = req.body || {}

    const session = await InterviewSession.create({
      user: req.user._id,
      role,
      company,
      resumeText,
      history: [],
      status: 'active',
    })

    return res.status(201).json({ id: session._id })
  } catch (err) {
    console.error('[backend] create session error:', err.message)
    return res.status(500).json({ error: 'Could not create session' })
  }
}

// UPDATE SESSION HISTORY
export const updateSessionHistory = async (req, res) => {
  try {
    const { id } = req.params
    const { messages = [], extractedIntroData, status } = req.body || {}

    // ✅ Validate Mongo ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid session id' })
    }

    const session = await InterviewSession.findOne({
      _id: id,
      user: req.user._id,
    })

    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }

    // ✅ Validate messages format
    if (messages && !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages must be an array' })
    }

    if (messages.length > 0) {
      session.history.push(...messages)

      // ✅ Prevent infinite growth
      session.history = session.history.slice(-100)
    }

    if (extractedIntroData) {
      session.extractedIntroData = extractedIntroData
    }

    if (status) {
      session.status = status
    }

    await session.save()

    return res.json({ ok: true })
  } catch (err) {
    console.error('[backend] update session history error:', err.message)
    return res.status(500).json({ error: 'Could not update session' })
  }
}

// GET ALL SESSIONS
export const getSessions = async (req, res) => {
  try {
    const sessions = await InterviewSession.find({
      user: req.user._id,
    })
      .sort({ createdAt: -1 })
      .select('-history') // omit large history

    return res.json(sessions)
  } catch (err) {
    console.error('[backend] list sessions error:', err.message)
    return res.status(500).json({ error: 'Could not list sessions' })
  }
}

// GET SINGLE SESSION
export const getSessionById = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid session id' })
    }

    const session = await InterviewSession.findOne({
      _id: id,
      user: req.user._id,
    })

    if (!session) {
      return res.status(404).json({ error: 'Session not found' })
    }

    return res.json(session)
  } catch (err) {
    console.error('[backend] get session error:', err.message)
    return res.status(500).json({ error: 'Could not load session' })
  }
}