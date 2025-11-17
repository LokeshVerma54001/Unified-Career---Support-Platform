import { GoogleGenerativeAI } from '@google/generative-ai'

// Initialize Gemini AI
const getGeminiClient = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  
  if (!apiKey) {
    throw new Error('Gemini API key is not configured. Please add VITE_GEMINI_API_KEY to your .env file.')
  }
  
  return new GoogleGenerativeAI(apiKey)
}

/**
 * List available models using REST API directly
 */
const listAvailableModels = async () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) return []
  
  try {
    // Try v1 API first
    const response = await fetch(`https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`)
    if (response.ok) {
      const data = await response.json()
      return data.models?.map(m => m.name) || []
    }
  } catch (e) {
    console.error('Error listing models:', e)
  }
  
  return []
}

/**
 * Analyze resume using Gemini AI
 */
export const analyzeResumeWithGemini = async (resumeText) => {
  try {
    const genAI = getGeminiClient()
    
    // First, try to get available models
    const availableModels = await listAvailableModels()
    console.log('Available models:', availableModels)
    
    // Extract model names (they come as "models/gemini-pro" format)
    const modelNamesFromAPI = availableModels
      .map(name => name.replace('models/', ''))
      .filter(name => name.includes('gemini'))
    
    // Build list of models to try - prefer API-listed models, then fallback to common names
    const modelNames = modelNamesFromAPI.length > 0 
      ? modelNamesFromAPI 
      : [
          'gemini-1.5-flash-latest',
          'gemini-1.5-pro-latest',
          'gemini-1.5-flash',
          'gemini-1.5-pro',
          'gemini-pro-latest',
          'gemini-pro'
        ]
    
    const prompt = `You are an expert resume reviewer and career advisor. Analyze the following resume and provide comprehensive feedback in JSON format.

Resume Text:
${resumeText}

Please provide a detailed analysis in the following JSON structure:
{
  "overallScore": <number between 0-100>,
  "strengths": [
    "<strength 1>",
    "<strength 2>",
    "<strength 3>",
    "<strength 4>"
  ],
  "improvements": [
    "<improvement 1>",
    "<improvement 2>",
    "<improvement 3>",
    "<improvement 4>"
  ],
  "personalizedTips": [
    "<personalized tip 1 based on the resume content>",
    "<personalized tip 2 based on the resume content>",
    "<personalized tip 3 based on the resume content>"
  ],
  "atsCompatibility": {
    "score": <number between 0-100>,
    "issues": [
      "<ATS issue 1>",
      "<ATS issue 2>"
    ]
  }
}

Guidelines for analysis:
1. Overall Score: Evaluate based on content quality, structure, relevance, and completeness
2. Strengths: Identify 4 specific positive aspects of the resume
3. Improvements: Provide 4 actionable suggestions to enhance the resume
4. Personalized Tips: Give 3 specific, personalized recommendations based on the actual content of the resume
5. ATS Compatibility: Assess how well the resume would parse through Applicant Tracking Systems

IMPORTANT: Return ONLY valid JSON, no additional text or markdown formatting.`

    let result
    let lastError
    
    // Try each model until one works
    for (const modelName of modelNames) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName })
        result = await model.generateContent(prompt)
        break // Success, exit loop
      } catch (err) {
        lastError = err
        const errorMessage = err.message || err.toString() || ''
        // If it's a 404 or "not found" error (model not available), try next model
        if (errorMessage.includes('404') || 
            errorMessage.includes('not found') || 
            errorMessage.includes('is not found for API version')) {
          console.log(`Model ${modelName} not available, trying next...`)
          continue
        }
        // For other errors (API key, rate limit, etc.), throw immediately
        throw err
      }
    }
    
    if (!result) {
      // If SDK failed, try REST API directly with v1
      console.log('SDK models failed, trying REST API directly with v1...')
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY
      
      // Try v1 API directly
      for (const modelName of modelNames.slice(0, 3)) { // Try first 3 models
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${apiKey}`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                contents: [{
                  parts: [{
                    text: prompt
                  }]
                }]
              })
            }
          )
          
          if (response.ok) {
            const data = await response.json()
            if (data.candidates && data.candidates[0] && data.candidates[0].content) {
              const text = data.candidates[0].content.parts[0].text
              // Parse the response
              let jsonText = text.trim()
              
              // Remove markdown code blocks if present
              if (jsonText.startsWith('```json')) {
                jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '')
              } else if (jsonText.startsWith('```')) {
                jsonText = jsonText.replace(/```\n?/g, '')
              }
              
              const analysis = JSON.parse(jsonText)
              
              return {
                overallScore: analysis.overallScore || 0,
                strengths: analysis.strengths || [],
                improvements: analysis.improvements || [],
                personalizedTips: analysis.personalizedTips || [],
                atsCompatibility: {
                  score: analysis.atsCompatibility?.score || 0,
                  issues: analysis.atsCompatibility?.issues || []
                }
              }
            }
          }
        } catch (err) {
          console.log(`REST API v1 failed for ${modelName}:`, err.message)
          continue
        }
      }
      
      throw new Error(`No available Gemini models found. Tried: ${modelNames.join(', ')}. Last error: ${lastError?.message || 'Unknown error'}`)
    }
    const response = await result.response
    const text = response.text()
    
    // Extract JSON from the response (in case there's extra text)
    let jsonText = text.trim()
    
    // Remove markdown code blocks if present
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/```\n?/g, '')
    }
    
    // Parse the JSON response
    const analysis = JSON.parse(jsonText)
    
    // Validate and ensure all required fields are present
    return {
      overallScore: analysis.overallScore || 0,
      strengths: analysis.strengths || [],
      improvements: analysis.improvements || [],
      personalizedTips: analysis.personalizedTips || [],
      atsCompatibility: {
        score: analysis.atsCompatibility?.score || 0,
        issues: analysis.atsCompatibility?.issues || []
      }
    }
  } catch (error) {
    console.error('Error analyzing resume with Gemini:', error)
    
    // Provide helpful error messages
    if (error.message.includes('API key')) {
      throw new Error('Gemini API key is not configured. Please check your .env file.')
    } else if (error.message.includes('JSON')) {
      throw new Error('Failed to parse AI response. Please try again.')
    } else {
      throw new Error(`Failed to analyze resume: ${error.message}`)
    }
  }
}

