/**
 * OPTIMIZED Text-to-Speech Service
 * Browser TTS with chunking, streaming, and preloading
 * Male voice preference
 */

let currentUtterance = null
let utteranceQueue = []
let isSpeaking = false

/**
 * OPTIMIZED Browser TTS
 */
const speakWithBrowserOptimized = (text, onEnd) => {
  if (!('speechSynthesis' in window)) {
    console.warn('Browser TTS not supported')
    return null
  }

  // Stop any existing speech
  window.speechSynthesis.cancel()
  utteranceQueue = []
  isSpeaking = true

  // ============================
  // 🎙️ MALE VOICE SELECTION
  // ============================
  const voices = window.speechSynthesis.getVoices()

  let selectedVoice =
    voices.find(v => v.name.toLowerCase().includes('david')) ||
    voices.find(v => v.name.toLowerCase().includes('mark')) ||
    voices.find(v => v.name.toLowerCase().includes('john')) ||
    voices.find(v => v.name.toLowerCase().includes('daniel')) ||
    voices.find(v => v.name.toLowerCase().includes('alex')) ||
    voices.find(v => v.name.toLowerCase().includes('google') && v.lang.startsWith('en')) ||
    voices.find(v => v.lang === 'en-US') ||
    voices.find(v => v.lang.startsWith('en'))

  // ============================
  // Split into sentences
  // ============================
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text]

  const chunks = []
  sentences.forEach(sentence => {
    if (sentence.length > 100) {
      const parts = sentence
        .split(/,|;|\s-\s/)
        .map(p => p.trim())
        .filter(p => p)
      chunks.push(...parts)
    } else {
      chunks.push(sentence.trim())
    }
  })

  let currentChunkIndex = 0

  const speakNextChunk = () => {
    if (currentChunkIndex >= chunks.length) {
      isSpeaking = false
      if (onEnd) onEnd()
      return
    }

    const chunk = chunks[currentChunkIndex]
    currentChunkIndex++

    const utterance = new SpeechSynthesisUtterance(chunk)
    utterance.lang = 'en-US'

    // ============================
    // VOICE SETTINGS
    // ============================
    utterance.rate = 1.0
    utterance.pitch = 0.9   // deeper male tone
    utterance.volume = 1.0

    if (selectedVoice) {
      utterance.voice = selectedVoice
    }

    utterance.onend = () => {
      speakNextChunk()
    }

    utterance.onerror = () => {
      speakNextChunk()
    }

    window.speechSynthesis.speak(utterance)
    currentUtterance = utterance
  }

  speakNextChunk()

  return { stop: () => window.speechSynthesis.cancel() }
}

/**
 * STREAMING TTS
 */
export const speakTextStreaming = (textGenerator, onEnd) => {
  let fullText = ''
  let speakingStarted = false

  const startSpeaking = () => {
    if (!speakingStarted && fullText.length > 20) {
      speakingStarted = true
      speakWithBrowserOptimized(fullText, onEnd)
    }
  }

  textGenerator.onChunk = (chunk) => {
    fullText += chunk
    startSpeaking()
  }

  setTimeout(() => {
    if (!speakingStarted && fullText.length > 10) {
      startSpeaking()
    }
  }, 200)
}

/**
 * Main TTS function
 */
export const speakText = async (text, onEnd) => {
  if (!text) return null
  console.log('🎙️ Using Browser TTS (Male Voice)')
  return speakWithBrowserOptimized(text, onEnd)
}

/**
 * Stop speaking
 */
export const stopSpeaking = () => {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel()
  }
  utteranceQueue = []
  isSpeaking = false
  currentUtterance = null
}

/**
 * Pause speaking
 */
export const pauseSpeaking = () => {
  if (window.speechSynthesis && isSpeaking) {
    window.speechSynthesis.pause()
  }
}

/**
 * Resume speaking
 */
export const resumeSpeaking = () => {
  if (window.speechSynthesis) {
    window.speechSynthesis.resume()
  }
}

/**
 * Get TTS status
 */
export const isTTSSpeaking = () => {
  return isSpeaking && window.speechSynthesis.speaking
}

/**
 * Get provider name
 */
export const getTTSProvider = () => 'browser-optimized'

/**
 * Preload voices
 */
export const preloadVoices = () => {
  if ('speechSynthesis' in window) {
    const voices = window.speechSynthesis.getVoices()

    if (voices.length === 0) {
      window.speechSynthesis.onvoiceschanged = () => {
        console.log('✅ Voices loaded:', window.speechSynthesis.getVoices().length)
      }
    }

    // Warm up engine
    const warmup = new SpeechSynthesisUtterance(' ')
    warmup.volume = 0
    warmup.rate = 10
    window.speechSynthesis.speak(warmup)
  }
}

/**
 * OpenAI TTS availability
 */
export const isOpenAIAvailable = () => {
  return !!import.meta.env.VITE_OPENAI_API_KEY
}
