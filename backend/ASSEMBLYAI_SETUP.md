# AssemblyAI Real-Time Speech-to-Text Setup

## Installation

1. **Install WebSocket dependency:**
```bash
cd backend
npm install ws
```

2. **Set up API Key (optional):**
Add to `backend/.env`:
```
ASSEMBLYAI_API_KEY=your_api_key_here
```
If not set, it will use the default key provided.

## How It Works

1. **Backend WebSocket Server:**
   - Listens on: `ws://localhost:4000/api/assemblyai/stream`
   - Proxies audio to AssemblyAI's streaming API
   - Returns real-time transcripts

2. **Frontend Service:**
   - Connects to backend WebSocket
   - Captures microphone audio
   - Streams audio chunks in real-time
   - Receives transcript updates as you speak

## Usage in Frontend

```javascript
import { assemblyAIService } from './services/assemblyaiService'

// Connect
await assemblyAIService.connect(
  (transcript) => {
    // Called when transcript is received
    console.log('Transcript:', transcript.transcript)
    console.log('Is final:', transcript.isFinal)
  },
  (error) => {
    // Called on error
    console.error('Error:', error)
  },
  () => {
    // Called when connected
    console.log('Connected!')
  }
)

// Start recording
await assemblyAIService.startRecording()

// Stop recording (transcripts continue until disconnect)
assemblyAIService.stopRecording()

// Disconnect
assemblyAIService.disconnect()
```

## Features

- ✅ Real-time transcription (as you speak)
- ✅ High accuracy (85-95%)
- ✅ Low latency
- ✅ Automatic punctuation and formatting
- ✅ Turn-based formatting (complete sentences)

## API Endpoints

- **WebSocket:** `ws://localhost:4000/api/assemblyai/stream`
- **Connection:** Client connects → Backend proxies to AssemblyAI
- **Audio Format:** 16kHz, mono, PCM
- **Protocol:** WebSocket binary audio streaming
