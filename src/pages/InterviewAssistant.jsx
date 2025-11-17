import { useState, useRef, useEffect } from 'react'
import { Video, Mic, MicOff, Camera, CameraOff, Play, Square, Loader, MessageSquare } from 'lucide-react'

const InterviewAssistant = () => {
  const [isInterviewActive, setIsInterviewActive] = useState(false)
  const [isCameraOn, setIsCameraOn] = useState(false)
  const [isMicOn, setIsMicOn] = useState(true)
  const [currentQuestion, setCurrentQuestion] = useState(null)
  const [currentQuestionType, setCurrentQuestionType] = useState(null) // 'text' or 'multichoice'
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [conversationHistory, setConversationHistory] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [interviewStarted, setInterviewStarted] = useState(false)
  const [isStartingCamera, setIsStartingCamera] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  const sampleQuestions = [
    {
      type: 'text',
      question: "Tell me about yourself and your background.",
    },
    {
      type: 'text',
      question: "What interests you most about this role?",
    },
    {
      type: 'multichoice',
      question: "How do you handle tight deadlines?",
      options: [
        "I prioritize tasks and work efficiently",
        "I ask for help when needed",
        "I work extra hours to meet deadlines",
        "I communicate early if I need more time"
      ]
    },
    {
      type: 'text',
      question: "Can you walk me through a challenging project you've worked on?",
    },
    {
      type: 'multichoice',
      question: "What is your preferred work style?",
      options: [
        "Independent work",
        "Collaborative team work",
        "A mix of both",
        "I adapt based on the project"
      ]
    },
  ]

  const startCamera = async () => {
    if (isStartingCamera) return // Prevent multiple calls
    
    try {
      setIsStartingCamera(true)
      console.log('Starting camera...')
      
      // Stop any existing stream first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
        streamRef.current = null
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: true
      })
      
      console.log('Camera stream obtained:', stream)
      console.log('Video tracks:', stream.getVideoTracks())
      
      streamRef.current = stream
      
      // Set state immediately
      setIsCameraOn(true)
      setIsStartingCamera(false)
      
      // Wait a bit for React to update, then set up video
      setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          console.log('Setting video srcObject...')
          videoRef.current.srcObject = streamRef.current
          
          // Multiple ways to ensure video plays
          const playVideo = () => {
            if (videoRef.current) {
              console.log('Attempting to play video...')
              videoRef.current.play()
                .then(() => {
                  console.log('Video playing successfully')
                  // Verify stream is active
                  const videoTrack = stream.getVideoTracks()[0]
                  console.log('Video track ready:', videoTrack.readyState)
                  console.log('Video track enabled:', videoTrack.enabled)
                })
                .catch(err => {
                  console.error('Error playing video:', err)
                })
            }
          }
          
          // Try playing immediately
          playVideo()
          
          // Also try when metadata is loaded
          videoRef.current.onloadedmetadata = () => {
            console.log('Video metadata loaded')
            playVideo()
          }
          
          // And when canplay event fires
          videoRef.current.addEventListener('canplay', () => {
            console.log('Video can play')
            playVideo()
          }, { once: true })
          
          // Handle video errors
          videoRef.current.onerror = (e) => {
            console.error('Video error:', e)
          }
        } else {
          console.error('Video ref or stream is null!')
        }
      }, 200)
      
    } catch (error) {
      console.error('Error accessing camera:', error)
      alert(`Could not access camera: ${error.message}. Please check permissions.`)
      setIsCameraOn(false)
      setIsStartingCamera(false)
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setIsCameraOn(false)
  }

  const startInterview = () => {
    if (!isCameraOn) {
      alert('Please enable your camera first')
      return
    }
    setIsInterviewActive(true)
    setInterviewStarted(true)
    // Simulate AI asking first question
    setTimeout(() => {
      askNextQuestion()
    }, 1000)
  }

  const stopInterview = () => {
    setIsInterviewActive(false)
    setCurrentQuestion(null)
    setConversationHistory([])
    setInterviewStarted(false)
  }

  const askNextQuestion = () => {
    setIsLoading(true)
    setSelectedAnswer(null)
    // Simulate AI processing and asking question
    setTimeout(() => {
      const questionData = sampleQuestions[Math.floor(Math.random() * sampleQuestions.length)]
      setCurrentQuestion(questionData.question)
      setCurrentQuestionType(questionData.type)
      setConversationHistory(prev => [
        ...prev,
        { 
          type: 'ai', 
          message: questionData.question, 
          questionType: questionData.type,
          options: questionData.options || null,
          timestamp: new Date() 
        }
      ])
      setIsLoading(false)
    }, 1500)
  }

  const handleAnswer = () => {
    if (!currentQuestion) return
    
    let userAnswer
    if (currentQuestionType === 'multichoice' && selectedAnswer !== null) {
      userAnswer = `Selected: ${selectedAnswer}`
    } else if (currentQuestionType === 'multichoice') {
      alert('Please select an answer')
      return
    } else {
      // Simulate user answering (in real app, this would capture audio/transcription)
      userAnswer = "This is a simulated answer. In the real application, your voice would be captured and transcribed here."
    }
    
    setConversationHistory(prev => [
      ...prev,
      { 
        type: 'user', 
        message: userAnswer, 
        selectedOption: currentQuestionType === 'multichoice' ? selectedAnswer : null,
        timestamp: new Date() 
      }
    ])
    
    // Simulate AI asking follow-up or next question
    setIsLoading(true)
    setSelectedAnswer(null)
    setTimeout(() => {
      const questionData = sampleQuestions[Math.floor(Math.random() * sampleQuestions.length)]
      setCurrentQuestion(questionData.question)
      setCurrentQuestionType(questionData.type)
      setConversationHistory(prev => [
        ...prev,
        { 
          type: 'ai', 
          message: questionData.question, 
          questionType: questionData.type,
          options: questionData.options || null,
          timestamp: new Date() 
        }
      ])
      setIsLoading(false)
    }, 2000)
  }

  const handleOptionSelect = (option) => {
    setSelectedAnswer(option)
  }

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      stopCamera()
    }
  }, [])
  
  // Separate effect to handle video stream updates
  useEffect(() => {
    if (isCameraOn && streamRef.current && videoRef.current) {
      console.log('Effect: Setting up video stream')
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current
      }
      videoRef.current.play().catch(err => {
        console.error('Effect: Error playing video:', err)
      })
    }
  }, [isCameraOn])

  return (
    <div className="container mx-auto px-4 py-8 animate-fade-in">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8 animate-slide-up">
          <div className="inline-block mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full flex items-center justify-center mx-auto shadow-lg animate-float">
              <Video className="text-white" size={32} />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">Interview Assistant</h1>
          <p className="text-xl text-gray-600">
            Practice interviews with AI that asks dynamic questions based on your resume
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Video Section - Top Left */}
          <div className="lg:col-span-4 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="card shadow-xl sticky top-24 border-0 bg-transparent p-0">
              {/* Circular Video Container */}
              <div className="relative mb-6">
                <div className="relative w-full aspect-square max-w-[320px] mx-auto">
                  {/* Outer ring for recording indicator */}
                  {isInterviewActive && (
                    <div className="absolute inset-0 rounded-full border-4 border-red-500 animate-pulse"></div>
                  )}
                  
                  {/* Video container with circular mask */}
                  <div className="relative w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-gray-800 to-gray-900 shadow-2xl border-4 border-white">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted={!isMicOn}
                      className={`w-full h-full object-cover ${isCameraOn ? 'block' : 'hidden'}`}
                      style={{ transform: 'scaleX(-1)' }}
                    />
                    {!isCameraOn && (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900 absolute inset-0">
                        <div className="text-center animate-fade-in">
                          {isStartingCamera ? (
                            <>
                              <div className="relative mb-4">
                                <Loader className="text-primary-400 mx-auto animate-spin" size={48} />
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="w-12 h-12 border-3 border-primary-400 border-t-transparent rounded-full animate-spin"></div>
                                </div>
                              </div>
                              <p className="text-gray-300 font-medium text-sm">Starting camera...</p>
                            </>
                          ) : (
                            <>
                              <CameraOff className="text-gray-500 mx-auto mb-3 animate-pulse-slow" size={48} />
                              <p className="text-gray-400 font-medium text-sm">Camera Off</p>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Recording indicator dot */}
                  {isInterviewActive && (
                    <div className="absolute top-2 right-2 w-4 h-4 bg-red-500 rounded-full animate-pulse shadow-lg border-2 border-white"></div>
                  )}
                </div>
              </div>

              {/* Controls - Modern Design */}
              <div className="space-y-4">
                {/* Camera and Mic Controls */}
                <div className="flex items-center justify-center space-x-4">
                  <button
                    onClick={isCameraOn ? stopCamera : startCamera}
                    disabled={isStartingCamera}
                    className={`relative p-4 rounded-full transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-110 active:scale-95 ${
                      isCameraOn
                        ? 'bg-green-500 hover:bg-green-600 text-white'
                        : isStartingCamera
                        ? 'bg-yellow-500 text-white cursor-wait animate-pulse'
                        : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                    }`}
                  >
                    {isStartingCamera ? (
                      <Loader className="animate-spin" size={22} />
                    ) : isCameraOn ? (
                      <Camera size={22} />
                    ) : (
                      <CameraOff size={22} />
                    )}
                    {isCameraOn && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                    )}
                  </button>
                  
                  <button
                    onClick={() => setIsMicOn(!isMicOn)}
                    className={`relative p-4 rounded-full transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-110 active:scale-95 ${
                      isMicOn
                        ? 'bg-green-500 hover:bg-green-600 text-white'
                        : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                    }`}
                  >
                    {isMicOn ? <Mic size={22} /> : <MicOff size={22} />}
                    {isMicOn && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                    )}
                  </button>
                </div>

                {/* Start/End Interview Button */}
                {!isInterviewActive ? (
                  <button
                    onClick={startInterview}
                    disabled={!isCameraOn}
                    className="w-full py-3.5 px-6 bg-gradient-to-r from-primary-600 to-primary-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center space-x-2"
                  >
                    <Play size={20} />
                    <span>Start Interview</span>
                  </button>
                ) : (
                  <button
                    onClick={stopInterview}
                    className="w-full py-3.5 px-6 bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center space-x-2"
                  >
                    <Square size={20} />
                    <span>End Interview</span>
                  </button>
                )}

                {/* Status Info */}
                {isInterviewActive && (
                  <div className="text-center py-2 px-4 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center justify-center space-x-2 text-red-700">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                      <span className="text-sm font-medium">Interview in Progress</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Content Area - Questions and Conversation */}
          <div className="lg:col-span-8 space-y-6">
            {/* Current Question Display */}
            {isInterviewActive && (
              <div className="card shadow-xl animate-slide-up">
                <div className="flex items-start space-x-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
                    <MessageSquare className="text-white" size={24} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-800 mb-2">Current Question</h3>
                    {isLoading ? (
                      <div className="flex items-center space-x-3 text-gray-600 py-4">
                        <Loader className="animate-spin" size={24} />
                        <span className="text-lg">AI is thinking...</span>
                      </div>
                    ) : currentQuestion ? (
                      <>
                        <p className="text-gray-800 text-xl font-medium mb-6 leading-relaxed">{currentQuestion}</p>
                        
                        {/* Multiple Choice Options */}
                        {currentQuestionType === 'multichoice' && (
                          <div className="space-y-3 mb-6">
                            {sampleQuestions.find(q => q.question === currentQuestion)?.options?.map((option, index) => (
                              <button
                                key={index}
                                onClick={() => handleOptionSelect(option)}
                                className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                                  selectedAnswer === option
                                    ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-md'
                                    : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-gray-50 text-gray-700'
                                }`}
                              >
                                <div className="flex items-center space-x-3">
                                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                                    selectedAnswer === option
                                      ? 'border-primary-500 bg-primary-500'
                                      : 'border-gray-300'
                                  }`}>
                                    {selectedAnswer === option && (
                                      <div className="w-2 h-2 bg-white rounded-full"></div>
                                    )}
                                  </div>
                                  <span className="font-medium">{option}</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                        
                        {/* Submit Answer Button */}
                        <button
                          onClick={handleAnswer}
                          disabled={currentQuestionType === 'multichoice' && selectedAnswer === null}
                          className="btn-primary w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {currentQuestionType === 'multichoice' 
                            ? selectedAnswer 
                              ? 'Submit Answer' 
                              : 'Please select an answer'
                            : "I've Answered (Simulate)"}
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            {/* Conversation History */}
            <div className="card shadow-xl">
              <h3 className="text-xl font-bold mb-6 flex items-center">
                <MessageSquare className="mr-2 text-primary-600" size={24} />
                Conversation History
              </h3>
              
              {!interviewStarted ? (
                <div className="text-center py-16 text-gray-500">
                  <MessageSquare className="mx-auto mb-4 text-gray-400" size={48} />
                  <p className="text-lg">Start the interview to see the conversation</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[700px] overflow-y-auto pr-2">
                  {conversationHistory.map((item, index) => (
                    <div
                      key={index}
                      className={`p-5 rounded-xl ${
                        item.type === 'ai'
                          ? 'bg-primary-50 border border-primary-200'
                          : 'bg-gray-50 border border-gray-200'
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-md ${
                            item.type === 'ai'
                              ? 'bg-primary-600 text-white'
                              : 'bg-gray-600 text-white'
                          }`}
                        >
                          {item.type === 'ai' ? 'AI' : 'You'}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold mb-2 text-gray-700">
                            {item.type === 'ai' ? 'Interviewer' : 'You'}
                          </p>
                          <p className="text-gray-800 mb-2">{item.message}</p>
                          
                          {/* Show selected option for multichoice */}
                          {item.type === 'user' && item.selectedOption && (
                            <div className="mt-3 p-3 bg-white rounded-lg border border-primary-200">
                              <p className="text-sm text-gray-600 mb-1">Selected Answer:</p>
                              <p className="text-primary-700 font-medium">{item.selectedOption}</p>
                            </div>
                          )}
                          
                          {/* Show options for multichoice questions */}
                          {item.type === 'ai' && item.questionType === 'multichoice' && item.options && (
                            <div className="mt-3 space-y-2">
                              {item.options.map((option, optIndex) => (
                                <div key={optIndex} className="p-2 bg-white rounded-lg border border-gray-200 text-sm text-gray-600">
                                  {String.fromCharCode(65 + optIndex)}. {option}
                                </div>
                              ))}
                            </div>
                          )}
                          
                          <p className="text-xs text-gray-500 mt-3">
                            {item.timestamp.toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {isLoading && (
                    <div className="p-5 rounded-xl bg-primary-50 border border-primary-200">
                      <div className="flex items-center space-x-3 text-gray-600">
                        <Loader className="animate-spin" size={24} />
                        <span className="text-lg">AI is thinking...</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="card mt-8 bg-blue-50 border-blue-200">
          <h3 className="text-xl font-bold mb-4 text-blue-900">How It Works</h3>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start">
              <span className="text-blue-500 mr-2">•</span>
              <span>Enable your camera and microphone before starting</span>
            </li>
            <li className="flex items-start">
              <span className="text-blue-500 mr-2">•</span>
              <span>AI will ask questions dynamically based on your resume</span>
            </li>
            <li className="flex items-start">
              <span className="text-blue-500 mr-2">•</span>
              <span>Answer naturally - the AI will listen and ask follow-up questions</span>
            </li>
            <li className="flex items-start">
              <span className="text-blue-500 mr-2">•</span>
              <span>Get real-time feedback on your responses</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default InterviewAssistant

