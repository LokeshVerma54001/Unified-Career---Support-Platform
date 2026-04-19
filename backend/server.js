import express from 'express'
import cors from 'cors'
import { WebSocketServer } from 'ws'
import { createServer } from 'http'
import dotenv from 'dotenv'

// ROUTES
import authRoutes from './routes/auth.js'
import interviewRoutes from './routes/interview.js'
import supportRoutes from './routes/support.js'
import userRoutes from './routes/user.js'

// UTILS
import { setupAssemblyAIWebSocket } from './routes/assemblyai.js'
import { connectDB } from './lib/db.js'

// Load environment variables FIRST
dotenv.config()

const app = express()
const server = createServer(app)

// ================= ENV CHECK =================

console.log('═══════════════════════════════════════════')
console.log('🔧 Environment Check:')
console.log('PORT:', process.env.PORT || '4000 (default)')
console.log('JWT_SECRET:', process.env.JWT_SECRET ? '✅ Loaded' : '❌ Missing')
console.log('ASSEMBLYAI_API_KEY:', process.env.ASSEMBLYAI_API_KEY ? '✅ Loaded' : '❌ Missing')
console.log('OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? '✅ Loaded' : '❌ Missing')
console.log('═══════════════════════════════════════════')

// ================= MIDDLEWARE =================

// CORS (multiple origins)
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://localhost:5174',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// ================= ROUTES =================

// Root
app.get('/', (req, res) => {
  res.json({
    message: 'UCSP Backend API - University Career Success Platform',
    status: 'running',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth/*',
      interview: '/api/interview/*',
      support: '/api/support/*',
      websocket: '/api/assemblyai/stream'
    }
  })
})

// Health
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      database: 'connected',
      jwt: process.env.JWT_SECRET ? 'configured' : 'missing',
      assemblyAI: process.env.ASSEMBLYAI_API_KEY ? 'configured' : 'missing',
      openAI: process.env.OPENAI_API_KEY ? 'configured' : 'missing'
    }
  })
})

// ================= AUTH ROUTES (✅ ADDED) =================

app.use('/api/auth', authRoutes)

// ================= FEATURE ROUTES =================

app.use('/api/interview', interviewRoutes)
app.use('/api/support', supportRoutes)
app.use('/api/user', userRoutes)

// ================= WEBSOCKET =================

const wss = new WebSocketServer({
  server,
  path: '/api/assemblyai/stream'
})

setupAssemblyAIWebSocket(wss)
console.log('✅ WebSocket server active at /api/assemblyai/stream')

// ================= START SERVER =================

const PORT = process.env.PORT || 4000

server.listen(PORT, async () => {
  await connectDB()
  console.log('═══════════════════════════════════════════')
  console.log(`✅ Backend running: http://localhost:${PORT}`)
  console.log(`✅ Auth API: http://localhost:${PORT}/api/auth`)
  console.log(`✅ Interview API: http://localhost:${PORT}/api/interview`)
  console.log(`✅ Support API: http://localhost:${PORT}/api/support`)
  console.log(`✅ WebSocket: ws://localhost:${PORT}/api/assemblyai/stream`)
  console.log('═══════════════════════════════════════════')
})

// ================= GRACEFUL SHUTDOWN =================

const shutdown = (signal) => {
  console.log(`\n🛑 ${signal} received, shutting down gracefully...`)
  server.close(() => {
    console.log('✅ HTTP server closed')
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

// ================= ERROR HANDLERS =================

// 404
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.url}`,
    availableEndpoints: [
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET /health',
      'POST /api/interview/extract-intro',
      'POST /api/support/escalate',
      'GET /api/support/tickets',
      'WS /api/assemblyai/stream'
    ]
  })
})

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Global error:', err)
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  })
})
