import express from 'express'
import { updateResume } from '../controller/updateResume.js'
import { authMiddleware } from '../middleware/auth.js'

const router = express.Router()

// POST /api/user/resume
router.post('/resume', authMiddleware, updateResume)

export default router