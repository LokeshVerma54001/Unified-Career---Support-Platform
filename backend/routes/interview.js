import express from 'express'
import { authMiddleware } from '../middleware/auth.js'
import {
  createSession,
  updateSessionHistory,
  getSessions,
  getSessionById,
} from '../controller/interview.js'

const router = express.Router()

// CREATE SESSION
router.post('/session', authMiddleware, createSession)

// UPDATE HISTORY
router.patch('/session/:id/history', authMiddleware, updateSessionHistory)

// GET ALL
router.get('/sessions', authMiddleware, getSessions)

// GET ONE
router.get('/session/:id', authMiddleware, getSessionById)

export default router