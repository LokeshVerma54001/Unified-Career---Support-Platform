import { WebSocket } from 'ws'

// AssemblyAI WebSocket endpoint for real-time transcription
const ASSEMBLYAI_API_KEY = process.env.ASSEMBLYAI_API_KEY

if (!ASSEMBLYAI_API_KEY) {
  console.error('⚠️ ASSEMBLYAI_API_KEY not found in .env file!')
}

/**
 * WebSocket endpoint for real-time transcription
 * Client connects to: ws://localhost:4000/api/assemblyai/stream
 */
export const setupAssemblyAIWebSocket = (wss) => {
  console.log('✅ AssemblyAI WebSocket handler registered')
  
  wss.on('connection', (clientWs, req) => {
    console.log('[AssemblyAI] Client connected from:', req.socket.remoteAddress)

    let assemblyWs = null
    let isClosing = false

    // Connection timeout
    const connectTimeout = setTimeout(() => {
      if (!assemblyWs || assemblyWs.readyState !== WebSocket.OPEN) {
        console.error('[AssemblyAI] Connection timeout')
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({ type: 'error', error: 'Connection timeout' }))
          clientWs.close()
        }
      }
    }, 10000)

    try {
      // Connect to AssemblyAI v3 API
      const wsUrl = 'wss://api.assemblyai.com/v2/realtime/ws?sample_rate=16000'
      
      console.log('[AssemblyAI] Connecting to AssemblyAI...')
      
      assemblyWs = new WebSocket(wsUrl, {
        headers: {
          Authorization: ASSEMBLYAI_API_KEY
        }
      })

      // Handle AssemblyAI connection
      assemblyWs.on('open', () => {
        clearTimeout(connectTimeout)
        console.log('[AssemblyAI] ✅ Connected to AssemblyAI streaming API')
        if (clientWs.readyState === WebSocket.OPEN && !isClosing) {
          clientWs.send(JSON.stringify({ 
            type: 'connected', 
            message: 'Connected to AssemblyAI' 
          }))
        }
      })

      // Forward messages from AssemblyAI to client
      assemblyWs.on('message', (data) => {
        if (isClosing) return
        
        if (clientWs.readyState === WebSocket.OPEN) {
          try {
            // Parse and format AssemblyAI message
            const message = JSON.parse(data.toString())
            
            // Log message type for debugging
            console.log('[AssemblyAI] Message type:', message.message_type)
            
            // Send to client
            clientWs.send(JSON.stringify(message))
          } catch (error) {
            console.error('[AssemblyAI] Error parsing message:', error)
          }
        }
      })

      // Forward audio from client to AssemblyAI
      clientWs.on('message', (data) => {
        if (isClosing) return
        
        if (assemblyWs && assemblyWs.readyState === WebSocket.OPEN) {
          try {
            // Check if it's JSON (control message) or binary (audio)
            if (typeof data === 'string' || data instanceof Buffer) {
              try {
                const parsed = JSON.parse(data.toString())
                
                // Handle terminate message
                if (parsed.type === 'Terminate' || parsed.terminate_session) {
                  console.log('[AssemblyAI] Terminate request received')
                  isClosing = true
                  
                  if (assemblyWs.readyState === WebSocket.OPEN) {
                    assemblyWs.send(JSON.stringify({ terminate_session: true }))
                    assemblyWs.close()
                  }
                  
                  if (clientWs.readyState === WebSocket.OPEN) {
                    clientWs.close()
                  }
                  return
                }
              } catch (e) {
                // Not JSON, must be audio data - forward it
                assemblyWs.send(data)
              }
            } else {
              // Binary audio data
              assemblyWs.send(data)
            }
          } catch (error) {
            console.error('[AssemblyAI] Error forwarding audio:', error)
          }
        }
      })

      // Handle AssemblyAI errors
      assemblyWs.on('error', (error) => {
        clearTimeout(connectTimeout)
        console.error('[AssemblyAI] WebSocket error:', error.message)
        
        if (!isClosing && clientWs.readyState === WebSocket.OPEN) {
          try {
            clientWs.send(JSON.stringify({ 
              type: 'error', 
              error: error.message || 'WebSocket error' 
            }))
          } catch (e) {
            console.error('[AssemblyAI] Error sending error message:', e)
          }
        }
      })

      // Handle AssemblyAI close
      assemblyWs.on('close', (code, reason) => {
        clearTimeout(connectTimeout)
        console.log('[AssemblyAI] Connection closed:', code, reason?.toString())
        isClosing = true
        
        if (clientWs.readyState === WebSocket.OPEN) {
          try {
            clientWs.close()
          } catch (e) {
            console.error('[AssemblyAI] Error closing client:', e)
          }
        }
      })

    } catch (error) {
      clearTimeout(connectTimeout)
      console.error('[AssemblyAI] Failed to create WebSocket:', error)
      
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'error', error: error.message }))
        clientWs.close()
      }
      return
    }

    // Handle client disconnection
    clientWs.on('close', () => {
      console.log('[AssemblyAI] Client disconnected')
      isClosing = true
      clearTimeout(connectTimeout)
      
      // Clean up AssemblyAI connection
      if (assemblyWs) {
        try {
          assemblyWs.removeAllListeners()
          
          if (assemblyWs.readyState === WebSocket.OPEN || 
              assemblyWs.readyState === WebSocket.CONNECTING) {
            assemblyWs.close()
          }
        } catch (error) {
          console.warn('[AssemblyAI] Error closing AssemblyAI:', error)
        }
        assemblyWs = null
      }
      
      // Clean up client listeners
      try {
        clientWs.removeAllListeners()
      } catch (e) {
        // Ignore
      }
    })

    // Handle client errors
    clientWs.on('error', (error) => {
      console.error('[AssemblyAI] Client error:', error.message)
      isClosing = true
      clearTimeout(connectTimeout)
      
      // Clean up
      if (assemblyWs) {
        try {
          assemblyWs.removeAllListeners()
          
          if (assemblyWs.readyState === WebSocket.OPEN || 
              assemblyWs.readyState === WebSocket.CONNECTING) {
            assemblyWs.close()
          }
        } catch (error) {
          console.warn('[AssemblyAI] Error during cleanup:', error)
        }
        assemblyWs = null
      }
    })
  })
}

// Export default for compatibility
export default setupAssemblyAIWebSocket