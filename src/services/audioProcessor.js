/**
 * Audio Processing Service
 * Removes background noise from microphone input for better speech recognition
 */

/**
 * Create a noise-reduced audio stream from microphone input
 * Uses Web Audio API for real-time noise suppression
 */
export const createNoiseReducedStream = async (originalStream) => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    
    // Get the audio track from the original stream
    const audioTrack = originalStream.getAudioTracks()[0]
    if (!audioTrack) {
      console.warn('No audio track found in stream')
      return originalStream
    }

    // Create a media stream source from the original stream
    const source = audioContext.createMediaStreamSource(originalStream)
    
    // Create audio processing nodes for noise reduction
    const analyser = audioContext.createAnalyser()
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = 0.8

    // Create a gain node for volume control
    const gainNode = audioContext.createGain()
    gainNode.gain.value = 1.2 // Slight boost to compensate for filtering

    // Create a high-pass filter to remove low-frequency noise (fans, AC, etc.)
    const highPassFilter = audioContext.createBiquadFilter()
    highPassFilter.type = 'highpass'
    highPassFilter.frequency.value = 80 // Remove frequencies below 80Hz (background rumble)
    highPassFilter.Q.value = 1

    // Create a low-pass filter to remove high-frequency noise
    const lowPassFilter = audioContext.createBiquadFilter()
    lowPassFilter.type = 'lowpass'
    lowPassFilter.frequency.value = 8000 // Keep frequencies up to 8kHz (speech range)
    lowPassFilter.Q.value = 1

    // Create a noise gate (dynamically reduces volume when input is below threshold)
    const compressor = audioContext.createDynamicsCompressor()
    compressor.threshold.value = -50 // dB threshold
    compressor.knee.value = 40
    compressor.ratio.value = 12 // High ratio for noise gating
    compressor.attack.value = 0.003 // Fast attack
    compressor.release.value = 0.1 // Quick release

    // Connect the audio processing chain
    source
      .connect(highPassFilter)
      .connect(lowPassFilter)
      .connect(compressor)
      .connect(gainNode)
      .connect(analyser)

    // Create a destination stream for the processed audio
    const destination = audioContext.createMediaStreamDestination()
    gainNode.connect(destination)

    // Create a new MediaStream with the processed audio
    const processedStream = new MediaStream()
    
    // Add the processed audio track
    processedStream.addTrack(destination.stream.getAudioTracks()[0])
    
    // Keep video tracks if they exist
    originalStream.getVideoTracks().forEach(track => {
      processedStream.addTrack(track)
    })

    console.log('🎤 Audio noise reduction enabled:', {
      highPass: '80Hz',
      lowPass: '8kHz',
      noiseGate: 'active',
      gain: '1.2x'
    })

    // Store audio context for cleanup
    processedStream._audioContext = audioContext
    processedStream._source = source

    return processedStream
  } catch (error) {
    console.error('Error creating noise-reduced stream:', error)
    // Fallback to original stream if processing fails
    return originalStream
  }
}

/**
 * Clean up audio processing resources
 */
export const cleanupAudioProcessing = (processedStream) => {
  if (processedStream && processedStream._audioContext) {
    try {
      processedStream._audioContext.close()
    } catch (error) {
      console.error('Error closing audio context:', error)
    }
  }
}

/**
 * Apply additional noise suppression using Web Audio API
 * This creates a more aggressive noise gate for very quiet environments
 */
export const applyAggressiveNoiseSuppression = (audioContext, sourceNode) => {
  // Create a more aggressive noise gate
  const gate = audioContext.createDynamicsCompressor()
  gate.threshold.value = -45 // Higher threshold - only let through louder sounds
  gate.knee.value = 30
  gate.ratio.value = 20 // Very high ratio for strong gating
  gate.attack.value = 0.001 // Very fast attack
  gate.release.value = 0.05 // Quick release

  return gate
}
