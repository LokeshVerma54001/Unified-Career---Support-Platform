import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { Mic, MicOff, Camera, CameraOff, Square, Loader, Volume2, VolumeX, Pause, Play, Code } from 'lucide-react'
import { generateNextQuestion } from '../services/interviewService'
import { useInterviewContext } from '../context/InterviewContext'
import { speakText as ttsSpeakText, stopSpeaking as ttsStopSpeaking, getTTSProvider, isOpenAIAvailable,  preloadVoices } from '../services/ttsService'
import { createNoiseReducedStream, cleanupAudioProcessing } from '../services/audioProcessor'
import { INTERVIEW_PHASES, extractIntroductionData, getNextPhase, getTopicsForPhase } from '../services/interviewState'
import { extractCandidateInfo, analyzeConfidence, requiresCodeInput, extractTopicsDiscussed } from '../services/interviewHelpers'
import { useAuth } from "../context/AuthContext.jsx"
import { useNavigate } from "react-router-dom"
// AssemblyAI completely disabled - causes Chrome crashes when DevTools opens
// import { assemblyAIService, AssemblyAIService } from '../services/assemblyaiService'




const InterviewAssistant = () => {

  //lokesh stuff
  const [sessionId, setSessionId] = useState(null)
  const {token, backendUrl} = useAuth()


  useEffect(() => {
    // Preload TTS voices for faster first response
    preloadVoices()
    
    // DON'T auto-connect AssemblyAI - connect only when needed to avoid conflicts
    // AssemblyAI will be connected lazily when startListening is called
    
    // AssemblyAI WebSocket completely disabled to prevent Chrome crashes
    // Using browser STT only (stable and reliable)
    
    // Global error handler - catch EVERYTHING to prevent Chrome crashes
    const handleError = (event) => {
      // Prevent ALL errors from crashing Chrome
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      return false // Return false to prevent default
    }
    
    const handleUnhandledRejection = (event) => {
      // Prevent ALL promise rejections from crashing
      event.preventDefault()
      event.stopPropagation()
    }
    
    // Catch errors at the earliest possible point
    window.addEventListener('error', handleError, true)
    window.addEventListener('unhandledrejection', handleUnhandledRejection, true)
    
    // Override console to prevent crashes
    const safeConsole = {
      error: (...args) => {
        try {
          if (console && console.error) console.error(...args)
        } catch (e) {}
      },
      warn: (...args) => {
        try {
          if (console && console.warn) console.warn(...args)
        } catch (e) {}
      },
      log: (...args) => {
        try {
          if (console && console.log) console.log(...args)
        } catch (e) {}
      }
    }
    
    return () => {
      try {
        window.removeEventListener('error', handleError, true)
        window.removeEventListener('unhandledrejection', handleUnhandledRejection, true)
        
        // AssemblyAI disabled - no cleanup needed
      } catch (e) {
        // Ignore ALL cleanup errors
      }
    }
  }, [])

  const { resumeText = '', role = '', company = '', setCompany = () => {}, history = [], setHistory = () => {} } = useInterviewContext()
  const [isInterviewActive, setIsInterviewActive] = useState(false)
  const [isCameraOn, setIsCameraOn] = useState(false)
  const [isMicOn, setIsMicOn] = useState(true)
  const [currentQuestion, setCurrentQuestion] = useState(null)
  const [aiMessages, setAiMessages] = useState([])
  const [conversationHistory, setConversationHistory] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [isStartingCamera, setIsStartingCamera] = useState(false)
  const [liveTranscript, setLiveTranscript] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [userAnswer, setUserAnswer] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [isTTSEnabled, setIsTTSEnabled] = useState(true)
  const [fallbackQuestionIndex, setFallbackQuestionIndex] = useState(0)
  const [manuallyStoppedListening, setManuallyStoppedListening] = useState(false)
  const [interviewPhase, setInterviewPhase] = useState(INTERVIEW_PHASES.COMPANY_SELECTION)
  const [extractedData, setExtractedData] = useState(null) // Store extracted introduction data
  const [questionCount, setQuestionCount] = useState(0) // Track questions asked
  const [currentTopic, setCurrentTopic] = useState(null) // Current topic being discussed
  
  // Enhanced candidate info tracking
  const [candidateInfo, setCandidateInfo] = useState({
    name: '',
    company: '',
    role: '',
    introduction: '',
    languages: [],
    technologies: [],
    frameworks: [],
    projects: [],
    yearsOfExperience: null,
    skills: []
  })
  
  // Interview context tracking
  const [interviewContext, setInterviewContext] = useState({
    phase: 'setup',
    topicsDiscussed: [],
    currentTopic: '',
    confidenceLevel: 'medium',
    performanceScore: 0,
    questionCount: 0
  })
  
  // Code input state
  const [showCodeInput, setShowCodeInput] = useState(false)
  const [codeAnswer, setCodeAnswer] = useState('')
  const [responseStartTime, setResponseStartTime] = useState(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const processedStreamRef = useRef(null) // Store noise-reduced stream
  const recognitionRef = useRef(null) // Keep for backward compatibility, but won't be used with AssemblyAI
  const speechSynthesisRef = useRef(null)
  const finalTranscriptRef = useRef('')
  const silenceTimerRef = useRef(null)
  const currentQuestionRef = useRef(null) // Track current question for callbacks
  const isInterviewActiveRef = useRef(false) // Track interview active state for callbacks
  const handleSubmitAnswerRef = useRef(null) // Track handleSubmitAnswer for callbacks
  const isSpeakingRef = useRef(false) // Ref so mic never opens while TTS is speaking
  const manuallyStoppedListeningRef = useRef(false) // Ref so TTS callback can reset and startListening sees it
  // AssemblyAI completely disabled - causes Chrome crashes
  // const assemblyAIConnectedRef = useRef(false) 
  const useAssemblyAISTT = false // FORCE DISABLED

  const startCamera = async () => {
    if (isStartingCamera) {
      return
    }
    try {
      setIsStartingCamera(true)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
        streamRef.current = null
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
          channelCount: 1
        }
      })
      streamRef.current = stream
      try {
        const processedStream = await createNoiseReducedStream(stream)
        processedStreamRef.current = processedStream
      } catch {
        processedStreamRef.current = stream
      }
      // Don't attach stream here — attach only when video is visible (in useEffect)
      // so the browser actually renders the feed instead of a blank screen.
      setIsCameraOn(true)
      setIsStartingCamera(false)
    } catch (error) {
      alert(`Could not access camera: ${error.message}. Please check permissions and try again.`)
      setIsCameraOn(false)
      setIsStartingCamera(false)
    }
  }

  const stopCamera = useCallback(() => {
    // Clean up processed stream (noise reduction)
    if (processedStreamRef.current) {
      cleanupAudioProcessing(processedStreamRef.current)
      processedStreamRef.current.getTracks().forEach(track => track.stop())
      processedStreamRef.current = null
    }
    
    // Clean up original stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setIsCameraOn(false)
  }, [])

  // Fallback questions if API fails
  const getFallbackQuestion = (index = 0, conversationHistory = []) => {
    const isFirstQuestion = conversationHistory.length === 0
    const introductionQuestions = conversationHistory.filter(h => h.type === 'ai').slice(0, 2)
    const hasIntroduction = introductionQuestions.length > 0
    const introductionComplete = hasIntroduction && introductionQuestions.length >= 2
    
    // Extract name from resume if available
    const extractName = (text) => {
      if (!text) return null
      const lines = text.split('\n').slice(0, 5)
      for (const line of lines) {
        const trimmed = line.trim()
        if (trimmed && trimmed.split(' ').length <= 3 && /^[A-Z][a-z]+(\s+[A-Z][a-z]+)+$/.test(trimmed)) {
          return trimmed.split(' ')[0]
        }
      }
      return null
    }
    const candidateName = extractName(resumeText)
    
    // First question is always introduction - direct and simple
    if (isFirstQuestion) {
      return candidateName 
        ? `${candidateName}, please introduce yourself.`
        : "Please introduce yourself."
    }
    
    // Follow-up on introduction (if not complete)
    if (!introductionComplete && hasIntroduction) {
      const lastAnswer = conversationHistory[conversationHistory.length - 1]?.message || ''
      if (lastAnswer.includes('education') || lastAnswer.includes('studied') || lastAnswer.includes('degree')) {
        return "That's interesting! You mentioned your education. Can you tell me more about how that shaped your career path?"
      }
      if (lastAnswer.includes('interested') || lastAnswer.includes('passion') || lastAnswer.includes('love')) {
        return "I see you're passionate about that. How did you first get interested in it?"
      }
      return "That's great! Can you tell me more about what you mentioned? I'd love to hear more details."
    }
    
    // Resume/project questions (after introduction)
    const fallbackQuestions = [
      "Thanks for that introduction! Now, I'd love to hear about your experience. Can you walk me through a challenging project you've worked on recently?",
      "That's helpful context. What interests you most about this role?",
      "Interesting! How do you typically handle tight deadlines and pressure in your work?",
      "Thanks for sharing that. What would you say are your greatest strengths, and how do you apply them in your work?"
    ]
    return fallbackQuestions[(index - 2) % fallbackQuestions.length] // Adjust index for intro questions
  }

  const startInterview = async () => {
    if (!isCameraOn) {
      alert('Please enable your camera first')
      return
    }
    
    try {
      //lokesh's backend code ------
      
      const res = await fetch(`${backendUrl}/api/interview/session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          role,
          company,
          resumeText,
        }),
      })

      const data = await res.json();
      if(!res.ok){
        throw new Error(data.error || "Failed to create session")
      }
      
      setSessionId(data.id) 
      console.log("Session created:", data.id)

      // lokesh code ends here ---------------------------

      console.log('Starting interview...')
      setIsInterviewActive(true)
      setFallbackQuestionIndex(0)
      manuallyStoppedListeningRef.current = false
      setManuallyStoppedListening(false)
      setInterviewPhase(INTERVIEW_PHASES.COMPANY_SELECTION)
      setExtractedData(null)
      setQuestionCount(0)
      setCurrentTopic(null)
      setShowCodeInput(false)
      setCodeAnswer('')
      
      // Reset candidate info and context
      setCandidateInfo({
        name: '',
        company: '',
        role: '',
        introduction: '',
        languages: [],
        technologies: [],
        frameworks: [],
        projects: [],
        yearsOfExperience: null,
        skills: []
      })
      setInterviewContext({
        phase: 'setup',
        topicsDiscussed: [],
        currentTopic: '',
        confidenceLevel: 'medium',
        performanceScore: 0,
        questionCount: 0
      })
      
      setConversationHistory([])
      setIsLoading(true)
      
      // Generate first question (company selection)
      try {
        const next = await generateNextQuestion({
          resumeText: resumeText || '',
          role: role || '',
          company: company || '',
          history: [],
          lastAnswer: '',
          proctorFlags: [],
          interviewPhase: INTERVIEW_PHASES.COMPANY_SELECTION,
          extractedData: null,
          questionCount: 0,
          candidateInfo: null,
          interviewContext: null
        })
        console.log('Got first question:', next)
        if (next && next.question) {
          setCurrentQuestion(next.question)
          setAiMessages([{ text: next.question, timestamp: new Date() }])
          setIsLoading(false)
          setShowCodeInput(requiresCodeInput(next.question))
          setResponseStartTime(Date.now())
          
          // Speak first question
          if (isTTSEnabled) {
            speakText(next.question)
          } else {
            startListening(true)
          }
        } else {
          throw new Error('No question returned from AI')
        }
      } catch (error) {
        console.error('Error getting question from AI:', error)
        // Use fallback question if AI fails
        const fallbackQuestion = "Hi! What company and role are you practicing for today?"
        setCurrentQuestion(fallbackQuestion)
        setAiMessages([{ text: fallbackQuestion, timestamp: new Date() }])
        setIsLoading(false)
        setResponseStartTime(Date.now())
        
        if (isTTSEnabled) {
          speakText(fallbackQuestion)
        } else {
          startListening(true)
        }
      }
    } catch (error) {
      console.error('Critical error starting interview:', error)
      // Ensure UI is still visible even on error
      setIsInterviewActive(true)
      setIsLoading(false)
      const fallbackQuestion = getFallbackQuestion(0, [])
      setCurrentQuestion(fallbackQuestion)
      setAiMessages([{ text: "Hello, I am your AI interviewer. Let's begin.", timestamp: new Date() }, { text: fallbackQuestion, timestamp: new Date() }])
      alert(`Interview started with fallback mode. ${error.message || 'Please check your API configuration.'}`)
    }
  }

  const stopInterview = () => {

    //lokesh backend code --------------

    if(sessionId){
      fetch(`${backendUrl}/api/interview/session/${sessionId}/history`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: "completed",
        }),
      })
    }

    // ----------------------------

    stopSpeaking() // Stop any ongoing speech
    stopListening(true) // Stop listening manually
    setIsInterviewActive(false)
    setCurrentQuestion(null)
    setAiMessages([])
    setConversationHistory([])
    setUserAnswer('')
    setLiveTranscript('')
    finalTranscriptRef.current = '' // Reset transcript ref
    setHistory([])
    setInterviewPhase(INTERVIEW_PHASES.COMPANY_SELECTION) // Reset phase
    setExtractedData(null) // Reset extracted data
    setQuestionCount(0) // Reset question count
    setCurrentTopic(null) // Reset current topic
  }

  // Ensure microphone access before starting recognition
  const ensureMicrophoneAccess = async () => {
    try {
      // Check if we already have a stream with audio from camera
      if (streamRef.current) {
        const audioTracks = streamRef.current.getAudioTracks()
        if (audioTracks.length > 0 && audioTracks[0].readyState === 'live') {
          console.log('✅ Microphone already available from camera stream')
          return true
        }
      }
      
      // Request microphone access explicitly if we don't have it
      console.log('🎤 Requesting microphone access with noise suppression...')
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100
        }
      })
      // Stop the stream immediately - we just needed permission
      stream.getTracks().forEach(track => {
        track.stop()
        track.enabled = false
      })
      console.log('✅ Microphone permission granted')
      return true
    } catch (error) {
      console.error('❌ Microphone permission denied:', error)
      alert('Microphone access is required for voice input. Please allow microphone access and try again.')
      return false
    }
  }

  // Declare stopListening BEFORE startListening since startListening depends on it
  const stopListening = useCallback((manual = false) => {
    // Clear silence timer
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
    
    // Clean up browser STT
    if (recognitionRef.current) {
      try {
        // Remove all event listeners to prevent memory leaks
        recognitionRef.current.onstart = null
        recognitionRef.current.onresult = null
        recognitionRef.current.onerror = null
        recognitionRef.current.onend = null
        
        // Stop recognition
        if (recognitionRef.current.state !== 'stopped') {
          recognitionRef.current.stop()
        }
        recognitionRef.current.abort()
      } catch (e) {
        // Error stopping recognition - ignore during cleanup
        console.warn('[stopListening] Error cleaning up recognition:', e)
      }
      recognitionRef.current = null
    }
    
    setIsListening(false)
    if (manual) {
      manuallyStoppedListeningRef.current = true
      setManuallyStoppedListening(true)
    }
  }, [])

  const startListening = useCallback(async (autoSubmit = false) => {
    // Use refs to get latest values (not stale closures)
    const latestQuestion = currentQuestionRef.current
    const latestIsInterviewActive = isInterviewActiveRef.current
    
    // CRITICAL: Don't start if TTS is currently speaking - wait for it to finish
    if (isSpeaking || isSpeakingRef.current) {
      return
    }
    
    // Don't start if already listening
    if (isListening) {
      return
    }
    
    // Don't start if manually stopped (use ref for callback/async accuracy)
    if (manuallyStoppedListening || manuallyStoppedListeningRef.current) {
      return
    }
    
    // Don't start if interview is not active (use ref for latest value)
    if (!latestIsInterviewActive) {
      return
    }
    
    // Only start if we have a current question (not welcome message)
    // Use ref to get latest value (not stale closure) - already declared above
    if (!latestQuestion) {
      // If we're loading a question, wait a bit and retry
      if (isLoading) {
        setTimeout(() => {
          // startListening will check refs, so just call it
          startListening(autoSubmit)
        }, 1000)
      }
      return
    }
    
    // AssemblyAI is DISABLED by default to prevent Chrome crashes
    // Only use browser STT for now (stable and doesn't crash)
    const useAssemblyAI = false // FORCE DISABLED - WebSocket causes Chrome crashes
    
    // Skip AssemblyAI completely - use browser STT only
    // if (useAssemblyAI) { ... } - COMMENTED OUT TO PREVENT CRASHES
    
    // Using browser STT (stable, no WebSocket crashes)
    console.log('[STT] Using browser STT')
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.')
      return
    }
    
    // Ensure microphone access first
    const hasAccess = await ensureMicrophoneAccess()
    if (!hasAccess) {
      manuallyStoppedListeningRef.current = true
      setManuallyStoppedListening(true)
      return
    }

    // HARD RESET STT ENGINE
    stopListening(false)

    // Stop any existing recognition and clean up
    if (recognitionRef.current) {
      try {
        // Remove all event listeners first
        recognitionRef.current.onstart = null
        recognitionRef.current.onresult = null
        recognitionRef.current.onerror = null
        recognitionRef.current.onend = null
        
        // Stop recognition
        if (recognitionRef.current.state !== 'stopped') {
          recognitionRef.current.stop()
        }
        recognitionRef.current.abort()
        recognitionRef.current = null
      } catch (e) {
        // Error stopping recognition - ignore
        console.warn('[startListening] Error cleaning up previous recognition:', e)
        recognitionRef.current = null
      }
    }
    
    // Clear any existing silence timer
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
    
    // Start browser STT recognition
    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'en-US'
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        manuallyStoppedListeningRef.current = false
        setIsListening(true)
        setManuallyStoppedListening(false)
        setResponseStartTime(Date.now()) // Start tracking response time
        // Don't reset transcript here - keep what we have
      }

      recognition.onresult = (event) => {
        let interim = ''
        let hasFinal = false
        
        // Process all results from the current index
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i]
          const transcript = result[0].transcript.trim()
          
          if (!transcript) continue
          
          if (result.isFinal) {
            // Final result - add to accumulated transcript
            finalTranscriptRef.current += transcript + ' '
            hasFinal = true
            
            // Update live transcript display immediately
            setLiveTranscript(finalTranscriptRef.current.trim())
          } else {
            // Interim result - show as live
            interim += transcript + ' '
          }
        }
        
        // Show interim results
        if (interim.trim()) {
          const displayText = finalTranscriptRef.current.trim() + ' ' + interim.trim()
          setLiveTranscript(displayText.trim())
        }

        // Auto-submit after 3 seconds of silence for real-time feel
        // This triggers when user pauses speaking for 3 seconds
        if (autoSubmit && hasFinal) {
          // Clear existing timer
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current)
          }
          
          // Set new timer - resets every time user speaks (hasFinal = true)
          silenceTimerRef.current = setTimeout(() => {
            const answer =
              finalTranscriptRef.current.trim() ||
              liveTranscript.trim() ||
              userAnswer.trim()
            if (answer && answer.length > 2) {
              stopListening(false)
              setLiveTranscript(answer)
              // Submit immediately - no delay
              if (handleSubmitAnswerRef.current) {
                handleSubmitAnswerRef.current()
              }
            }
            // Don't stop listening if answer is too short, keep listening
          }, 2500) // 2.5 seconds of silence (2-3 second range) for natural speech detection
        }
      }

      recognition.onerror = (event) => {
        setIsListening(false)
        
        // Don't auto-restart on certain errors
        if (event.error === 'not-allowed') {
          alert('Microphone permission denied. Please allow microphone access in your browser settings and refresh the page.')
          manuallyStoppedListeningRef.current = true
          setManuallyStoppedListening(true)
        } else if (event.error === 'no-speech') {
          // No speech detected - recognition will end, but we'll restart
          setIsListening(false)
          // Will restart via onend handler
        } else if (event.error === 'aborted') {
          // Recognition was stopped - don't restart
          setIsListening(false)
        } else if (event.error === 'audio-capture') {
          alert('No microphone found. Please connect a microphone and try again.')
          manuallyStoppedListeningRef.current = true
          setManuallyStoppedListening(true)
        } else if (event.error === 'network') {
          // Retry after a delay - use refs for latest values
          if (autoSubmit && isInterviewActiveRef.current && !manuallyStoppedListening) {
            setTimeout(() => {
              if (isInterviewActiveRef.current && !isListening && !manuallyStoppedListening) {
                startListening(autoSubmit)
              }
            }, 2000)
          }
        }
      }

      recognition.onend = () => {
        setIsListening(false)
        
        // Only auto-restart if recognition wasn't manually stopped
        if (recognitionRef.current === recognition) {
          // Auto-restart if interview is active, auto-submit is enabled, and not manually stopped
          // Use refs to get latest values
          const latestIsActive = isInterviewActiveRef.current
          const latestQuestion = currentQuestionRef.current
          
          if (autoSubmit && latestIsActive && latestQuestion && !manuallyStoppedListening) {
            setTimeout(() => {
              // Check refs again in case state changed
              if (!isListening && isInterviewActiveRef.current && !manuallyStoppedListening && currentQuestionRef.current && recognitionRef.current === recognition) {
                startListening(autoSubmit)
              }
            }, 1000)
          }
        }
      }

      try {
        recognition.start()
        recognitionRef.current = recognition
      } catch (error) {
        setIsListening(false)
        alert(`Could not start speech recognition: ${error.message}. Please check microphone permissions.`)
      }
    } catch (error) {
      setIsListening(false)
      alert(`Could not initialize speech recognition: ${error.message}`)
    }
  }, [isSpeaking, isListening, manuallyStoppedListening, isLoading, stopListening])

  // Text-to-Speech Functions - Uses TTS Service (Browser or OpenAI)
  const speakText = async (text) => {
    try {
      if (!isTTSEnabled || !text) return

      // HARD STOP MIC BEFORE SPEAKING (use false — not manual stop, so mic can restart after TTS)
      stopListening(false)

      stopSpeaking()
      isSpeakingRef.current = true
      setIsSpeaking(true)
      setIsPaused(false)

      const ttsProvider = getTTSProvider()
      console.log(`🎙️ Using TTS provider: ${ttsProvider}`)

      const audioElement = await ttsSpeakText(text, () => {
        // TTS finished
        isSpeakingRef.current = false
        setIsSpeaking(false)
        setIsPaused(false)
        speechSynthesisRef.current = null

        // WAIT then START MIC (reset manual flag so mic can open)
        setTimeout(() => {
          if (isInterviewActiveRef.current && currentQuestionRef.current) {
            manuallyStoppedListeningRef.current = false
            setManuallyStoppedListening(false)
            startListening(true)
          }
        }, 250)
      })

      if (audioElement) {
        speechSynthesisRef.current = audioElement
      }
    } catch (error) {
      console.error('TTS error:', error)
      isSpeakingRef.current = false
      setIsSpeaking(false)
      setIsPaused(false)
    }
  }

  const stopSpeaking = useCallback(() => {
    isSpeakingRef.current = false
    ttsStopSpeaking()
    setIsSpeaking(false)
    setIsPaused(false)
    speechSynthesisRef.current = null
  }, [])

  const pauseSpeaking = () => {
    if (isSpeaking && speechSynthesisRef.current) {
      if (speechSynthesisRef.current.pause) {
        // OpenAI audio element
        speechSynthesisRef.current.pause()
      } else if (window.speechSynthesis) {
        // Browser TTS
        window.speechSynthesis.pause()
      }
      setIsPaused(true)
    }
  }

  const resumeSpeaking = () => {
    if (isPaused && speechSynthesisRef.current) {
      if (speechSynthesisRef.current.play) {
        // OpenAI audio element
        speechSynthesisRef.current.play()
      } else if (window.speechSynthesis) {
        // Browser TTS
        window.speechSynthesis.resume()
      }
      setIsPaused(false)
    }
  }

  const handleSubmitAnswer = useCallback(async () => {

    //lokesh backend code ------------
    const answer =
      finalTranscriptRef.current.trim() ||
      liveTranscript.trim() ||
      userAnswer.trim()

    if (sessionId) {
      try {
        await fetch(`${backendUrl}/api/interview/session/${sessionId}/history`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            messages: [
              { type: "ai", message: currentQuestion },
              { type: "user", message: answer },
            ],
          }),
        })
      } catch (err) {
        console.error("Failed to save history:", err)
      }
    }

    // Stop listening immediately
    stopListening(false)
    
    // Get answer immediately (no delay - ref is already updated)
    // const answer = finalTranscriptRef.current.trim() || liveTranscript.trim() || userAnswer.trim()
    
    console.log('Submitting answer:', answer)
    
    if (!answer || answer.length < 2) {
      alert('Please provide an answer before submitting. Make sure your microphone is working and you have spoken your answer.')
      // Restart listening immediately
      if (isInterviewActive && currentQuestion) {
        finalTranscriptRef.current = '' // Reset
        startListening(true)
      }
      return
    }

    // Add to history IMMEDIATELY - show user's answer right away
    const newHistory = [
      ...conversationHistory,
      { type: 'ai', message: currentQuestion, timestamp: new Date() },
      { type: 'user', message: answer, timestamp: new Date() }
    ]
    setConversationHistory(newHistory)
    setHistory(newHistory)

    // Calculate response time for confidence analysis
    const responseTime = responseStartTime ? Date.now() - responseStartTime : 0
    setResponseStartTime(null)
    
    // Analyze confidence from answer
    const confidence = analyzeConfidence(answer, responseTime)
    
    // STEP 1: Handle company selection
    if (interviewPhase === INTERVIEW_PHASES.COMPANY_SELECTION) {
      // Extract company and role from answer (e.g., "Google, Software Engineer")
      const parts = answer.split(',').map(p => p.trim())
      const companyName = parts[0] || answer.trim()
      const roleName = parts[1] || role || ''
      
      if (companyName.length > 0) {
        console.log('🏢 Company selected:', companyName, 'Role:', roleName)
        setCompany(companyName)
        setCandidateInfo(prev => ({
          ...prev,
          company: companyName,
          role: roleName
        }))
        
        // Move to introduction phase
        setInterviewPhase(INTERVIEW_PHASES.INTRODUCTION)
        setIsLoading(true)
        
        // Generate introduction question with updated context
        try {
          const updatedContext = {
            ...interviewContext,
            phase: 'introduction',
            confidenceLevel: confidence
          }
          
          const next = await generateNextQuestion({
            resumeText: resumeText || '',
            role: roleName || role || '',
            company: companyName,
            history: newHistory,
            lastAnswer: answer,
            proctorFlags: [],
            interviewPhase: INTERVIEW_PHASES.INTRODUCTION,
            extractedData: null,
            questionCount: 0,
            candidateInfo: { ...candidateInfo, company: companyName, role: roleName },
            interviewContext: updatedContext
          })
          
          if (next && next.question) {
            setCurrentQuestion(next.question)
            setManuallyStoppedListening(false)
            setAiMessages(prev => [...prev, { text: next.question, timestamp: new Date() }])
            setIsLoading(false)
            setShowCodeInput(requiresCodeInput(next.question))
            
            if (isTTSEnabled && next.question) {
              speakText(next.question)
            } else {
              startListening(true)
            }
          }
        } catch (error) {
          console.error('Error generating introduction question:', error)
          setIsLoading(false)
        }
        
        return
      }
    }

    // STEP 2: Extract candidate info if this was the introduction
    if (interviewPhase === INTERVIEW_PHASES.INTRODUCTION && answer.length > 50) {
      console.log('📊 Extracting candidate info from introduction...')
      setIsLoading(true)
      setCurrentQuestion(null)
      
      // Extract candidate information
      const extractedInfo = extractCandidateInfo(answer)
      const extracted = await extractIntroductionData(answer, 'openai').catch(() => null)
      
      // Update candidate info
      setCandidateInfo(prev => ({
        ...prev,
        name: extractedInfo.name || prev.name,
        introduction: answer,
        languages: extractedInfo.languages.length > 0 ? extractedInfo.languages : prev.languages,
        technologies: extractedInfo.technologies.length > 0 ? extractedInfo.technologies : prev.technologies,
        frameworks: extractedInfo.frameworks.length > 0 ? extractedInfo.frameworks : prev.frameworks,
        projects: extractedInfo.projects.length > 0 ? extractedInfo.projects : prev.projects,
        yearsOfExperience: extractedInfo.yearsOfExperience || prev.yearsOfExperience,
        skills: extractedInfo.skills.length > 0 ? extractedInfo.skills : prev.skills
      }))
      
      if (extracted) {
        setExtractedData(extracted)
      }
      
      // Update interview context
      const topics = extractTopicsDiscussed(newHistory)
      setInterviewContext(prev => ({
        ...prev,
        phase: 'technical',
        topicsDiscussed: topics,
        confidenceLevel: confidence,
        questionCount: questionCount + 1
      }))
      
      // Move to ANALYZE phase briefly, then continue
      setInterviewPhase(INTERVIEW_PHASES.ANALYZE)
      
      setTimeout(async () => {
        const nextPhase = INTERVIEW_PHASES.RESUME_BACKGROUND
        setInterviewPhase(nextPhase)
        setQuestionCount(prev => prev + 1)
        
        try {
          const updatedCandidateInfo = {
            ...candidateInfo,
            name: extractedInfo.name || candidateInfo.name,
            introduction: answer,
            languages: extractedInfo.languages,
            technologies: extractedInfo.technologies,
            projects: extractedInfo.projects
          }
          
          const updatedContext = {
            phase: 'resume_background',
            topicsDiscussed: topics,
            confidenceLevel: confidence,
            questionCount: questionCount + 1
          }
          
          const next = await generateNextQuestion({
            resumeText: resumeText || '',
            role: candidateInfo.role || role || '',
            company: candidateInfo.company || company || '',
            history: newHistory,
            lastAnswer: answer,
            proctorFlags: [],
            interviewPhase: nextPhase,
            extractedData: extracted,
            questionCount: questionCount + 1,
            candidateInfo: updatedCandidateInfo,
            interviewContext: updatedContext
          })
          
          if (next && next.question) {
            setCurrentQuestion(next.question)
            setManuallyStoppedListening(false)
            setAiMessages(prev => [...prev, { text: next.question, timestamp: new Date() }])
            setIsLoading(false)
            setShowCodeInput(requiresCodeInput(next.question))
            
            if (isTTSEnabled && next.question) {
              speakText(next.question)
            } else {
              startListening(true)
            }
          }
        } catch (error) {
          console.error('Error generating question:', error)
          setIsLoading(false)
        }
      }, 1000)
      
      return
    }

    // Update question count
    setQuestionCount(prev => prev + 1)

    // Update interview context with new topics and confidence
    const topics = extractTopicsDiscussed(newHistory)
    setInterviewContext(prev => ({
      ...prev,
      topicsDiscussed: topics,
      confidenceLevel: confidence,
      questionCount: questionCount + 1
    }))

    // Determine next phase
    const nextPhase = getNextPhase(interviewPhase, extractedData, questionCount + 1, candidateInfo.company || company)
    if (nextPhase !== interviewPhase && nextPhase !== INTERVIEW_PHASES.ANALYZE) {
      console.log(`🔄 Moving from ${interviewPhase} to ${nextPhase}`)
      setInterviewPhase(nextPhase)
    }

    // Show "thinking..." IMMEDIATELY - no delay
    setIsLoading(true)
    setCurrentQuestion(null)
    setUserAnswer('')
    setLiveTranscript('')
    finalTranscriptRef.current = ''
    setShowCodeInput(false)
    setCodeAnswer('')
    
    // Start generating next question with full context
    try {
      const updatedContext = {
        phase: nextPhase !== interviewPhase ? nextPhase : interviewPhase,
        topicsDiscussed: topics,
        confidenceLevel: confidence,
        questionCount: questionCount + 1
      }
      
      const next = await generateNextQuestion({
        resumeText: resumeText || '',
        role: candidateInfo.role || role || '',
        company: candidateInfo.company || company || '',
        history: newHistory,
        lastAnswer: answer,
        proctorFlags: [],
        interviewPhase: nextPhase !== interviewPhase ? nextPhase : interviewPhase,
        extractedData: extractedData,
        questionCount: questionCount + 1,
        candidateInfo: candidateInfo,
        interviewContext: updatedContext
      })
      if (next && next.question) {
        // Show question IMMEDIATELY - user sees it while AI speaks
        setCurrentQuestion(next.question)
        setManuallyStoppedListening(false)
        setAiMessages(prev => [...prev, { text: next.question, timestamp: new Date() }])
        setIsLoading(false)
        
        // Check if code input is needed
        const needsCode = requiresCodeInput(next.question)
        setShowCodeInput(needsCode)
        if (needsCode) {
          setCodeAnswer('')
        }
        
        // Start TTS immediately (no delay) - question already visible
        if (isTTSEnabled && next.question) {
          speakText(next.question)
        } else {
          startListening(true)
        }
        
        // Start tracking response time
        setResponseStartTime(Date.now())
      } else {
        throw new Error('No question returned')
      }
    } catch (error) {
      console.error('Error getting next question:', error)
      // Use fallback question immediately
      const nextIndex = (fallbackQuestionIndex + 1) % 5
      setFallbackQuestionIndex(nextIndex)
      const fallbackQuestion = getFallbackQuestion(nextIndex, newHistory)
      setCurrentQuestion(fallbackQuestion)
      setManuallyStoppedListening(false)
      setAiMessages(prev => [...prev, { text: fallbackQuestion, timestamp: new Date() }])
      setIsLoading(false)
      if (isTTSEnabled) {
        speakText(fallbackQuestion)
      } else {
        startListening(true)
      }
    }
  }, [
    stopListening,
    liveTranscript,
    userAnswer,
    isInterviewActive,
    currentQuestion,
    conversationHistory,
    setHistory,
    interviewPhase,
    setCompany,
    resumeText,
    role,
    company,
    extractedData,
    questionCount,
    isTTSEnabled,
    fallbackQuestionIndex,
    startListening
  ])

  // Sync refs with state for callbacks
  useEffect(() => {
    currentQuestionRef.current = currentQuestion
  }, [currentQuestion])

  useEffect(() => {
    isInterviewActiveRef.current = isInterviewActive
  }, [isInterviewActive])

  useEffect(() => {
    handleSubmitAnswerRef.current = handleSubmitAnswer
  }, [handleSubmitAnswer])

  // Preload voices on mount for better performance
  useEffect(() => {
    if ('speechSynthesis' in window) {
      // Trigger voice loading
      const voices = window.speechSynthesis.getVoices()
      if (voices.length === 0) {
        // Voices load asynchronously, trigger the event
        window.speechSynthesis.onvoiceschanged = () => {
          const loadedVoices = window.speechSynthesis.getVoices()
          console.log('🎙️ Voices loaded:', loadedVoices.length, 'voices available')
          // Log available neural/premium voices
          const neuralVoices = loadedVoices.filter(v => 
            v.name.includes('Neural') || v.name.includes('Natural') || v.name.includes('Premium')
          )
          if (neuralVoices.length > 0) {
            console.log('✨ Premium voices found:', neuralVoices.map(v => v.name))
          }
        }
      } else {
        console.log('🎙️ Voices already loaded:', voices.length)
      }
    }
  }, [])

  // Initialize conversationHistory from context history on mount
  useEffect(() => {
    if (history && history.length > 0 && conversationHistory.length === 0) {
      setConversationHistory(history)
    }
  }, [history, conversationHistory.length])

  // Comprehensive cleanup on unmount - prevents Chrome crashes
  useEffect(() => {
    return () => {
      console.log('[Cleanup] Cleaning up all resources...')
      
      // Stop camera and all video/audio streams
      stopCamera()
      
      // Stop speaking/TTS
      stopSpeaking()
      
      // Stop speech recognition (browser STT)
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
          recognitionRef.current.abort()
        } catch (e) {
          // Ignore errors during cleanup
        }
        recognitionRef.current = null
      }
      
      // Clear all timers
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current)
        silenceTimerRef.current = null
      }
      
      // Stop all audio streams
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
          track.stop()
          track.enabled = false
        })
        streamRef.current = null
      }
      
      if (processedStreamRef.current) {
        try {
          cleanupAudioProcessing(processedStreamRef.current)
          processedStreamRef.current.getTracks().forEach(track => {
            track.stop()
            track.enabled = false
          })
        } catch (e) {
          // Ignore cleanup errors
        }
        processedStreamRef.current = null
      }
      
      // Clean up video element
      if (videoRef.current) {
        videoRef.current.srcObject = null
        videoRef.current = null
      }
      
      // Stop any active MediaRecorder instances
      if (window.MediaRecorder && window.MediaRecorder.instances) {
        window.MediaRecorder.instances.forEach(recorder => {
          if (recorder.state !== 'inactive') {
            try {
              recorder.stop()
            } catch (e) {
              // Ignore
            }
          }
        })
      }
      
      // Cancel any pending speech synthesis
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel()
        } catch (e) {
          // Ignore
        }
      }
      
      console.log('[Cleanup] Cleanup complete')
    }
  }, [stopCamera, stopSpeaking])

  // Auto-start listening ONLY after TTS finishes (not when question appears)
  // This ensures mic opens AFTER assistant completes speech
  useEffect(() => {
    // Only start listening if TTS is disabled and question is available
    // If TTS is enabled, it will start listening via TTS onend callback
    if (isInterviewActive && currentQuestion && !isLoading && !isListening && !isSpeaking && !manuallyStoppedListening && !isTTSEnabled) {
      const timer = setTimeout(() => {
        if (isInterviewActive && currentQuestion && !isLoading && !isListening && !isSpeaking && !manuallyStoppedListening && !isTTSEnabled) {
          startListening(true)
        }
      }, 1000) // Wait 1 second after question appears if TTS is disabled
      
      return () => {
        clearTimeout(timer)
      }
    }
  }, [isInterviewActive, currentQuestion, isLoading, isListening, isSpeaking, manuallyStoppedListening, isTTSEnabled, startListening])

  // Attach stream and play only when camera is on — video is visible/mounted here
  useEffect(() => {
    if (!isCameraOn || !streamRef.current || !videoRef.current) return
    const video = videoRef.current
    const stream = streamRef.current
    video.muted = true
    video.srcObject = stream
    const playVideo = () => {
      if (!videoRef.current) return
      videoRef.current.muted = true
      videoRef.current.play().catch(() => {})
    }
    // Delay play so the visible video has the stream attached first (fixes blank screen)
    const t = setTimeout(playVideo, 100)
    video.onloadedmetadata = playVideo
    video.onloadeddata = playVideo
    return () => clearTimeout(t)
  }, [isCameraOn])

  const { user, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login")
    }
  }, [user, loading])

  if (loading) return <p>Loading...</p>

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Header - Minimal */}
      <header className="bg-white border-b border-gray-200 py-6">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">AI Interview Session</h1>
          <p className="text-sm text-gray-500">Your AI interviewer will guide you</p>
        </div>
      </header>

      {/* Main Content - Split Layout */}
      <main className="flex-1 flex py-8 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto w-full flex flex-col lg:flex-row gap-6 h-full">
          
          {/* Left Side - User Video */}
          <div className="flex-1 flex items-center justify-center">
            <div className="w-full max-w-lg">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="aspect-video min-h-[240px] bg-gray-100 rounded-lg overflow-hidden mb-4 relative">
                  {isCameraOn && streamRef.current && (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full min-h-full object-cover absolute inset-0"
                      style={{ transform: 'scaleX(-1)' }}
                    />
                  )}
                  {!isCameraOn && (
                    <div className="w-full h-full flex items-center justify-center bg-gray-100 absolute inset-0">
                      {isStartingCamera ? (
                        <Loader className="text-gray-400 animate-spin" size={32} />
                      ) : (
                        <CameraOff className="text-gray-300" size={48} />
                      )}
                    </div>
                  )}
                </div>
                <p className="text-center text-sm text-gray-600">You</p>
                
                {/* Start Interview Button - Only show when not active */}
                {!isInterviewActive && (
                  <div className="mt-6 text-center">
                    <button
                      onClick={startInterview}
                      disabled={!isCameraOn}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                    >
                      Start Interview
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Side - Conversation Panel */}
          <div className="flex-1 flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {isInterviewActive ? (
              <>
                {/* Chat Header */}
                <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 text-xs font-semibold">AI</span>
                    </div>
                    <span className="text-sm text-gray-600 font-medium">AI Interviewer</span>
                    {isSpeaking && (
                      <span className="text-xs text-blue-600 animate-pulse">Speaking...</span>
                    )}
                    {isListening && !isSpeaking && (
                      <span className="text-xs text-green-600 animate-pulse flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-green-600 rounded-full"></span>
                        Listening to you...
                      </span>
                    )}
                  </div>
                  
                  {/* TTS Controls */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsTTSEnabled(!isTTSEnabled)}
                      className={`p-2 rounded-lg border transition-colors ${
                        isTTSEnabled
                          ? 'bg-blue-50 border-blue-200 text-blue-600'
                          : 'bg-gray-50 border-gray-200 text-gray-400'
                      }`}
                      title={isTTSEnabled ? 'Disable voice' : 'Enable voice'}
                    >
                      {isTTSEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                    </button>
                    {isSpeaking && !isPaused && (
                      <>
                        <button
                          onClick={pauseSpeaking}
                          className="p-2 rounded-lg border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors"
                          title="Pause"
                        >
                          <Pause size={18} />
                        </button>
                        <button
                          onClick={stopSpeaking}
                          className="p-2 rounded-lg border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors"
                          title="Stop"
                        >
                          <Square size={18} />
                        </button>
                      </>
                    )}
                    {isPaused && (
                      <button
                        onClick={resumeSpeaking}
                        className="p-2 rounded-lg border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors"
                        title="Resume"
                      >
                        <Play size={18} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Conversation Messages - Scrollable */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                  {/* AI Welcome Message */}
                  {aiMessages.length > 0 && aiMessages[0].text === "Hello, I am your AI interviewer. Let's begin." && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-blue-600 text-xs font-semibold">AI</span>
                      </div>
                      <div className="flex-1 bg-blue-50 rounded-lg p-3 border border-blue-100">
                        <p className="text-gray-800 text-sm leading-relaxed">{aiMessages[0].text}</p>
                      </div>
                    </div>
                  )}

                  {/* Conversation History */}
                  {conversationHistory.map((item, index) => (
                    <div key={index} className={`flex items-start gap-3 ${item.type === 'ai' ? '' : 'flex-row-reverse'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        item.type === 'ai' ? 'bg-blue-50' : 'bg-gray-100'
                      }`}>
                        <span className={`text-xs font-semibold ${item.type === 'ai' ? 'text-blue-600' : 'text-gray-600'}`}>
                          {item.type === 'ai' ? 'AI' : 'You'}
                        </span>
                      </div>
                      <div className={`flex-1 rounded-lg p-3 border ${
                        item.type === 'ai' 
                          ? 'bg-blue-50 border-blue-100' 
                          : 'bg-gray-50 border-gray-200'
                      }`}>
                        <p className={`text-sm leading-relaxed ${
                          item.type === 'ai' ? 'text-gray-800' : 'text-gray-700'
                        }`}>
                          {item.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-2">
                          {item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : 'N/A'}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Current Question (if not in history yet) */}
                  {currentQuestion && !conversationHistory.some(item => item.message === currentQuestion) && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-blue-600 text-xs font-semibold">AI</span>
                      </div>
                      <div className="flex-1 bg-blue-50 rounded-lg p-3 border border-blue-100 relative group">
                        <p className="text-gray-800 text-sm leading-relaxed pr-8">{currentQuestion}</p>
                        {isTTSEnabled && (
                          <button
                            onClick={() => speakText(currentQuestion)}
                            className="absolute top-2 right-2 p-1.5 rounded hover:bg-blue-100 transition-colors opacity-0 group-hover:opacity-100"
                            title="Replay question"
                          >
                            <Volume2 size={14} className="text-blue-600" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Loading Indicator - Real-time feedback */}
                  {isLoading && (
                    <div className="flex items-start gap-3 animate-fadeIn">
                      <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse">
                        <Loader className="animate-spin text-blue-600" size={16} />
                      </div>
                      <div className="flex-1 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-3 border border-blue-200">
                        <div className="flex items-center gap-2">
                          <span className="text-blue-600 text-sm font-medium">
                            {interviewPhase === INTERVIEW_PHASES.ANALYZE 
                              ? 'Analyzing your introduction and extracting key information...'
                              : 'Generating next question...'}
                          </span>
                          <span className="flex gap-1">
                            <span className="w-1 h-1 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                            <span className="w-1 h-1 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                            <span className="w-1 h-1 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                          </span>
                        </div>
                        {interviewPhase === INTERVIEW_PHASES.ANALYZE && extractedData && (
                          <div className="mt-2 text-xs text-blue-500">
                            Found: {extractedData.internships?.length || 0} internships, {extractedData.projects?.length || 0} projects, {extractedData.technologies?.length || 0} technologies
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Response Input Area - Fixed at Bottom */}
                <div className="px-6 py-4 border-t border-gray-200 space-y-3 bg-gray-50">
                  {/* Code Input Section */}
                  {showCodeInput && (
                    <div className="bg-white rounded-lg border-2 border-blue-300 shadow-lg p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Code className="text-blue-600" size={20} />
                        <span className="text-sm font-semibold text-gray-700">Code Solution</span>
                      </div>
                      <textarea
                        value={codeAnswer}
                        onChange={(e) => setCodeAnswer(e.target.value)}
                        placeholder="Write your code here... You can use any programming language."
                        rows={15}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm font-mono bg-gray-50"
                        style={{ fontFamily: 'monospace', fontSize: '14px' }}
                      />
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => {
                            const answerToSubmit = codeAnswer.trim() || 'No code provided'
                            setUserAnswer(answerToSubmit)
                            finalTranscriptRef.current = answerToSubmit
                            handleSubmitAnswer()
                          }}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                        >
                          Submit Code
                        </button>
                        <button
                          onClick={() => {
                            setShowCodeInput(false)
                            setCodeAnswer('')
                          }}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm font-medium"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {/* Listening Status Indicator */}
                  {isListening && !showCodeInput && (
                    <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
                      <span className="text-sm text-blue-700 font-medium">🎤 Listening... Speak your answer now</span>
                    </div>
                  )}
                  
                  {/* Live Transcript Display - Real-time feedback */}
                  {(liveTranscript || isListening) && !showCodeInput && (
                    <div className={`bg-white rounded-lg p-4 border-2 shadow-sm transition-all ${
                      isListening ? 'border-blue-400 shadow-blue-100' : 'border-blue-200'
                    }`}>
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Your Answer</span>
                        {isListening && (
                          <span className="text-xs text-blue-600 font-medium flex items-center gap-1.5">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
                            </span>
                            Live...
                          </span>
                        )}
                      </div>
                      {liveTranscript ? (
                        <p className="text-gray-800 text-base leading-relaxed mt-1 font-medium">
                          {liveTranscript.replace(/\s*\[live\].*$/, '')}
                          {liveTranscript.includes('[live]') && (
                            <span className="text-blue-600 animate-pulse">
                              {liveTranscript.match(/\[live\](.*)$/)?.[1] || ''}
                              <span className="inline-block w-0.5 h-4 bg-blue-600 ml-1 animate-pulse"></span>
                            </span>
                          )}
                        </p>
                      ) : (
                        <p className="text-gray-400 text-sm italic mt-1">
                          {isListening ? (
                            <span className="flex items-center gap-2">
                              <span className="animate-pulse">●</span>
                              Speak now...
                            </span>
                          ) : 'No answer captured yet'}
                        </p>
                      )}
                    </div>
                  )}
                  
                  {!showCodeInput && (
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            handleSubmitAnswer()
                          }
                        }}
                        placeholder={isListening ? "Listening... Speak your answer" : "You can also type your answer here..."}
                        className="flex-1 px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white"
                      />
                    {/* Stop button - only show when actively listening */}
                    {isListening && (
                      <button
                        onClick={() => stopListening(true)}
                        className="px-4 py-3 rounded-lg border bg-red-500 border-red-600 text-white shadow-md animate-pulse transition-all hover:bg-red-600"
                        title="Stop listening"
                      >
                        <MicOff size={20} />
                      </button>
                      )}
                    </div>
                  )}

                  {!showCodeInput && (
                    <button
                      onClick={handleSubmitAnswer}
                      disabled={!currentQuestion || (!userAnswer.trim() && !liveTranscript.trim() && !finalTranscriptRef.current.trim())}
                      className={`w-full py-3 px-4 rounded-lg transition-all text-sm font-medium shadow-sm ${
                        (liveTranscript || userAnswer || finalTranscriptRef.current.trim())
                          ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      {(liveTranscript || userAnswer || finalTranscriptRef.current.trim()) 
                        ? `Submit Answer${finalTranscriptRef.current.trim() ? ' (Voice Captured)' : ''}` 
                        : 'Waiting for your answer...'}
                    </button>
                  )}
                </div>
              </>
            ) : (
              /* Empty State - Before Interview Starts */
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="text-center text-gray-500">
                  <p className="text-lg mb-2">Conversation will appear here</p>
                  <p className="text-sm">Enable your camera and start the interview to begin</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Control Bar - Floating at Bottom */}
      <div className="bg-white border-t border-gray-200 py-4">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-center gap-4">
          <button
            onClick={isCameraOn ? stopCamera : startCamera}
            disabled={isStartingCamera}
            className={`p-3 rounded-lg border transition-colors ${
              isCameraOn
                ? 'bg-green-50 border-green-200 text-green-600'
                : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
            }`}
            title={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
          >
            {isStartingCamera ? (
              <Loader className="animate-spin" size={20} />
            ) : isCameraOn ? (
              <Camera size={20} />
            ) : (
              <CameraOff size={20} />
            )}
          </button>

          <button
            onClick={() => setIsMicOn(!isMicOn)}
            className={`p-3 rounded-lg border transition-colors ${
              isMicOn
                ? 'bg-green-50 border-green-200 text-green-600'
                : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
            }`}
          >
            {isMicOn ? <Mic size={20} /> : <MicOff size={20} />}
          </button>

          {isInterviewActive && (
            <button
              onClick={stopInterview}
              className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium"
            >
              End Interview
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default InterviewAssistant
