/**
 * AssemblyAI Real-Time Speech-to-Text Service
 * Uses WebSocket for real-time, accurate transcription
 */

// Global flag to disable WebSocket operations (prevents Chrome crashes)
let webSocketEnabled = true

// Check if DevTools is open (can cause WebSocket issues)
const isDevToolsOpen = () => {
  try {
    const threshold = 160
    return (window.outerWidth - window.innerWidth > threshold) || 
           (window.outerHeight - window.innerHeight > threshold)
  } catch (e) {
    return false
  }
}

class AssemblyAIService {
  constructor() {
    this.ws = null
    this.mediaRecorder = null
    this.audioStream = null
    this.isConnected = false
    this.isRecording = false
    this.onTranscriptCallback = null
    this.onErrorCallback = null
    this.onConnectedCallback = null
  }
  
  // Disable WebSocket operations (call when DevTools opens)
  static disable() {
    webSocketEnabled = false
  }
  
  // Enable WebSocket operations
  static enable() {
    webSocketEnabled = true
  }
  
  // Check if WebSocket is enabled
  static isEnabled() {
    return webSocketEnabled && !isDevToolsOpen()
  }

  /**
   * Initialize WebSocket connection to backend proxy
   */
  connect(onTranscript, onError, onConnected) {
    return new Promise((resolve, reject) => {
      // Don't connect if WebSocket is disabled (DevTools open)
      if (!AssemblyAIService.isEnabled()) {
        console.warn('[AssemblyAI] WebSocket disabled (DevTools may be open)')
        reject(new Error('WebSocket disabled'))
        return
      }
      
      // Don't connect if already connected
      if (this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN) {
        console.log('[AssemblyAI] Already connected')
        resolve()
        return
      }
      
      // Disconnect any existing connection first
      if (this.ws) {
        try {
          this.disconnect()
        } catch (e) {
          // Ignore
        }
      }
      
      this.onTranscriptCallback = onTranscript
      this.onErrorCallback = onError
      this.onConnectedCallback = onConnected

      const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'
      const wsUrl = backendUrl.replace('http', 'ws') + '/api/assemblyai/stream'

      console.log('[AssemblyAI] Connecting to:', wsUrl)

      // Add connection timeout
      const connectionTimeout = setTimeout(() => {
        if (!this.isConnected) {
          console.error('[AssemblyAI] Connection timeout')
          if (this.ws) {
            try {
              this.ws.close()
            } catch (e) {
              // Ignore
            }
            this.ws = null
          }
          reject(new Error('Connection timeout'))
        }
      }, 10000) // 10 second timeout

      try {
        this.ws = new WebSocket(wsUrl)
      } catch (error) {
        clearTimeout(connectionTimeout)
        reject(error)
        return
      }

      this.ws.onopen = () => {
        clearTimeout(connectionTimeout)
        console.log('[AssemblyAI] WebSocket connected')
        this.isConnected = true
        try {
          if (this.onConnectedCallback) {
            this.onConnectedCallback()
          }
        } catch (e) {
          console.warn('[AssemblyAI] Error in onConnected callback:', e)
        }
        resolve()
      }

      this.ws.onmessage = (event) => {
        try {
          // Handle both text (JSON) and binary (audio) messages
          let data
          if (typeof event.data === 'string') {
            try {
              data = JSON.parse(event.data)
            } catch (parseError) {
              // Invalid JSON - ignore
              return
            }
          } else {
            // Binary data - forward to AssemblyAI (shouldn't happen from server)
            return
          }

          if (data.type === 'connected') {
            try {
              console.log('[AssemblyAI] Server connected to AssemblyAI')
              if (this.onConnectedCallback) {
                this.onConnectedCallback()
              }
            } catch (e) {
              // Ignore callback errors
            }
          } else if (data.type === 'Turn') {
            // Real-time transcript update
            const transcript = data.transcript || ''
            const isFormatted = data.turn_is_formatted || false

            if (transcript && this.onTranscriptCallback) {
              try {
                this.onTranscriptCallback({
                  transcript,
                  isFinal: isFormatted,
                  sessionId: data.session_id
                })
              } catch (e) {
                // Ignore callback errors
              }
            }
          } else if (data.type === 'Begin') {
            try {
              console.log('[AssemblyAI] Session started:', data.id)
            } catch (e) {
              // Ignore
            }
          } else if (data.type === 'Termination') {
            try {
              console.log('[AssemblyAI] Session terminated')
            } catch (e) {
              // Ignore
            }
            this.isConnected = false
          } else if (data.type === 'error') {
            try {
              console.error('[AssemblyAI] Error:', data.error)
              if (this.onErrorCallback) {
                this.onErrorCallback(new Error(data.error))
              }
            } catch (e) {
              // Ignore callback errors
            }
          }
        } catch (error) {
          // Don't log errors that might crash Chrome
          try {
            console.error('[AssemblyAI] Error parsing message:', error)
          } catch (e) {
            // Ignore console errors
          }
        }
      }

      this.ws.onerror = (error) => {
        clearTimeout(connectionTimeout)
        // Don't log errors that might crash Chrome
        try {
          console.error('[AssemblyAI] WebSocket error:', error)
        } catch (e) {
          // Ignore console errors
        }
        this.isConnected = false
        try {
          if (this.onErrorCallback) {
            this.onErrorCallback(error)
          }
        } catch (e) {
          // Ignore callback errors
        }
        reject(error)
      }

      this.ws.onclose = () => {
        console.log('[AssemblyAI] WebSocket closed')
        this.isConnected = false
      }
    })
  }

  /**
   * Start recording audio and streaming to AssemblyAI
   * @param {MediaStream} sharedAudioStream - Optional: Use existing audio stream from camera
   */
  async startRecording(sharedAudioStream = null) {
    if (!this.isConnected) {
      throw new Error('Not connected to AssemblyAI. Call connect() first.')
    }

    if (this.isRecording) {
      console.warn('[AssemblyAI] Already recording')
      return
    }

    try {
      // Use shared audio stream if provided (from camera), otherwise get new mic access
      if (sharedAudioStream && sharedAudioStream.getAudioTracks().length > 0) {
        console.log('[AssemblyAI] Using shared audio stream from camera')
        // Clone the audio track to avoid conflicts
        const audioTrack = sharedAudioStream.getAudioTracks()[0]
        this.audioStream = new MediaStream([audioTrack])
      } else {
        // Get microphone access (fallback if no shared stream)
        console.log('[AssemblyAI] Requesting new microphone access')
        this.audioStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            sampleRate: 16000,
            channelCount: 1
          }
        })
      }

      // Create MediaRecorder with PCM format for AssemblyAI
      const options = {
        mimeType: 'audio/webm;codecs=opus',
        audioBitsPerSecond: 16000
      }

      // Fallback to default if codec not supported
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        options.mimeType = 'audio/webm'
      }

      this.mediaRecorder = new MediaRecorder(this.audioStream, options)

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0 && this.ws && this.ws.readyState === WebSocket.OPEN) {
          try {
            // Convert blob to ArrayBuffer and send
            event.data.arrayBuffer().then((buffer) => {
              if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(buffer)
              }
            }).catch((error) => {
              console.error('[AssemblyAI] Error sending audio:', error)
              // Stop recording if WebSocket fails
              if (this.isRecording) {
                this.stopRecording()
              }
            })
          } catch (error) {
            console.error('[AssemblyAI] Error processing audio data:', error)
          }
        }
      }
      
      this.mediaRecorder.onerror = (event) => {
        console.error('[AssemblyAI] MediaRecorder error:', event.error)
        this.stopRecording()
      }

      // Start recording with small chunks for real-time streaming
      this.mediaRecorder.start(100) // Send data every 100ms
      this.isRecording = true

      console.log('[AssemblyAI] Recording started')
    } catch (error) {
      console.error('[AssemblyAI] Failed to start recording:', error)
      throw error
    }
  }

  /**
   * Stop recording and close connection
   */
  stopRecording() {
    if (this.mediaRecorder) {
      try {
        // Remove event listeners before stopping
        this.mediaRecorder.ondataavailable = null
        this.mediaRecorder.onstop = null
        this.mediaRecorder.onerror = null
        
        if (this.isRecording && this.mediaRecorder.state !== 'inactive') {
          this.mediaRecorder.stop()
        }
      } catch (error) {
        console.warn('[AssemblyAI] Error stopping MediaRecorder:', error)
      }
      this.mediaRecorder = null
      this.isRecording = false
      console.log('[AssemblyAI] Recording stopped')
    }

    if (this.audioStream) {
      try {
        this.audioStream.getTracks().forEach(track => {
          track.stop()
          track.enabled = false
        })
      } catch (error) {
        console.warn('[AssemblyAI] Error stopping audio tracks:', error)
      }
      this.audioStream = null
    }
  }

  /**
   * Disconnect from AssemblyAI
   */
  disconnect() {
    try {
      this.stopRecording()
    } catch (e) {
      // Ignore stop errors
    }

    if (this.ws) {
      try {
        // Remove all event listeners to prevent memory leaks
        this.ws.onopen = null
        this.ws.onmessage = null
        this.ws.onerror = null
        this.ws.onclose = null
        
        // Send termination message (but don't wait for it)
        if (this.ws.readyState === WebSocket.OPEN) {
          try {
            // Use send with timeout to prevent hanging
            const terminateMsg = JSON.stringify({ type: 'Terminate' })
            this.ws.send(terminateMsg)
          } catch (error) {
            // Ignore send errors
          }
        }
        
        // Close connection immediately
        try {
          if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
            this.ws.close(1000, 'Normal closure')
          }
        } catch (error) {
          // Ignore close errors
        }
      } catch (e) {
        // Ignore all WebSocket cleanup errors
      }
      
      this.ws = null
    }

    // Clear callbacks
    this.onTranscriptCallback = null
    this.onErrorCallback = null
    this.onConnectedCallback = null

    this.isConnected = false
    try {
      console.log('[AssemblyAI] Disconnected')
    } catch (e) {
      // Ignore console errors
    }
  }

  /**
   * Check if currently recording
   */
  getIsRecording() {
    return this.isRecording
  }

  /**
   * Check if connected
   */
  getIsConnected() {
    return this.isConnected
  }
}

// Export singleton instance
export const assemblyAIService = new AssemblyAIService()

// Export class for multiple instances if needed
export { AssemblyAIService }
export default AssemblyAIService
