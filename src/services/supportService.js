import { GoogleGenerativeAI } from '@google/generative-ai'
import OpenAI from 'openai'
import Groq from 'groq-sdk'

// ========== GEMINI SETUP (Primary) ==========
const getGeminiClient = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('Gemini API key not configured')
  }
  return new GoogleGenerativeAI(apiKey)
}

const answerWithGemini = async (query) => {
  console.log('🤖 Using Gemini for support query...')
  
  const genAI = getGeminiClient()
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

  const prompt = `You are an expert career counselor and technical mentor specializing in software engineering careers, DSA, interviews, and placements.

User Query: "${query}"

Provide a helpful, actionable, and encouraging response. Be specific and practical. If the query is about:
- DSA/Coding: Give roadmap, resources, and practice tips
- Resume: Give specific improvement suggestions
- Interview: Give preparation tips and common questions
- Projects: Suggest relevant project ideas
- Career: Give guidance on job search and placement

Keep response concise (2-4 sentences) and actionable. End with a helpful tip or resource link if relevant.

Response:`

  const result = await model.generateContent(prompt)
  const response = result.response.text().trim()
  
  console.log('✅ Gemini response received')
  return response
}

// ========== OPENAI SETUP (Fallback 1) ==========
const getOpenAIClient = () => {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('OpenAI API key not configured')
  }
  return new OpenAI({
    apiKey: apiKey,
    dangerouslyAllowBrowser: true
  })
}

const answerWithOpenAI = async (query) => {
  console.log('🤖 Using OpenAI for support query...')
  
  const openai = getOpenAIClient()

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: 'You are an expert career counselor and technical mentor. Provide concise, actionable advice for software engineering students. Keep responses to 2-4 sentences.'
      },
      {
        role: 'user',
        content: query
      }
    ],
    temperature: 0.7,
    max_tokens: 300
  })

  const answer = response.choices[0].message.content.trim()
  console.log('✅ OpenAI response received')
  return answer
}

// ========== GROQ (LLAMA) SETUP (Fallback 2) ==========
const getGroqClient = () => {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY
  if (!apiKey) {
    throw new Error('Groq API key not configured')
  }
  return new Groq({
    apiKey: apiKey,
    dangerouslyAllowBrowser: true
  })
}

const answerWithGroq = async (query) => {
  console.log('🦙 Using Groq (Llama) for support query...')
  
  const groq = getGroqClient()

  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: 'You are an expert career counselor and technical mentor. Provide concise, actionable advice for software engineering students. Keep responses to 2-4 sentences.'
      },
      {
        role: 'user',
        content: query
      }
    ],
    temperature: 0.7,
    max_tokens: 300
  })

  const answer = response.choices[0].message.content.trim()
  console.log('✅ Groq response received')
  return answer
}

// ========== FALLBACK RESPONSES (Last Resort) ==========
const getFallbackAnswer = (query) => {
  console.log('⚠️ Using fallback responses (all AI providers failed)')
  
  const text = query.toLowerCase()
  
  // DSA queries
  if (text.includes('array') || text.includes('dsa') || text.includes('data structure')) {
    return "For DSA mastery: Start with arrays and strings → Practice Two Sum and sliding window problems → Solve 5 problems daily → Use platforms like LeetCode and GeeksforGeeks. Focus on understanding patterns, not memorizing solutions."
  }
  
  // Resume queries
  if (text.includes('resume') || text.includes('cv')) {
    return "Resume tips: Use our Resume Analyzer → Add metrics and numbers to achievements → Use action verbs (developed, implemented, optimized) → Keep it to 1 page → Avoid paragraphs, use bullet points → Include relevant projects and internships."
  }
  
  // Interview queries
  if (text.includes('interview') || text.includes('mock')) {
    return "Interview prep: Practice with our Mock Interview feature → Explain your thought process clearly → Revise DSA basics and time complexity → Prepare STAR format stories for behavioral questions → Research the company and role thoroughly."
  }
  
  // Project queries
  if (text.includes('project') || text.includes('build')) {
    return "Project ideas: Build a full-stack web app (e.g., task manager, e-commerce) → Use modern tech stack (React, Node, MongoDB) → Deploy on Heroku/Vercel → Add features like authentication, APIs, database → Document in README with screenshots."
  }
  
  // Career/placement queries
  if (text.includes('placement') || text.includes('job') || text.includes('career')) {
    return "Placement strategy: Build strong DSA foundation (3-4 months) → Create 2-3 quality projects → Optimize your resume → Practice mock interviews → Apply to 10+ companies daily → Network on LinkedIn → Stay consistent and patient."
  }
  
  // Technology queries
  if (text.includes('react') || text.includes('node') || text.includes('javascript')) {
    return "For web development: Master JavaScript fundamentals first → Learn React (hooks, state, props) → Build projects while learning → Use official documentation → Join communities like freeCodeCamp and The Odin Project → Practice by building real projects."
  }
  
  // General query
  return "Great question! For personalized guidance: Check our Knowledge Base for detailed roadmaps → Use our Resume Analyzer and Mock Interview tools → Practice consistently → If you need specific help, please escalate this to get mentor support. You're on the right path!"
}

// ========== MAIN SUPPORT FUNCTION WITH CASCADING FALLBACK ==========
export const getAISupport = async (query) => {
  if (!query || query.trim().length < 3) {
    throw new Error('Please provide a valid query')
  }
  
  let usedProvider = 'none'
  
  // Try Gemini first
  try {
    const answer = await answerWithGemini(query)
    usedProvider = 'gemini'
    console.log('📝 Support provider: GEMINI')
    return { answer, provider: usedProvider }
  } catch (geminiError) {
    console.warn('❌ Gemini failed:', geminiError.message)
    
    // Try OpenAI
    try {
      const answer = await answerWithOpenAI(query)
      usedProvider = 'openai'
      console.log('📝 Support provider: OPENAI')
      return { answer, provider: usedProvider }
    } catch (openaiError) {
      console.warn('❌ OpenAI also failed:', openaiError.message)
      
      // Try Groq (Llama)
      try {
        const answer = await answerWithGroq(query)
        usedProvider = 'groq'
        console.log('📝 Support provider: GROQ (Llama)')
        return { answer, provider: usedProvider }
      } catch (groqError) {
        console.error('❌ All AI providers failed:', groqError.message)
        
        // Last resort: fallback answers
        usedProvider = 'fallback'
        console.log('📝 Support provider: FALLBACK (keyword-based)')
        return { answer: getFallbackAnswer(query), provider: usedProvider }
      }
    }
  }
}

// ========== ESCALATE TICKET TO BACKEND ==========
export const escalateTicket = async (ticketData) => {
  try {
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'
    
    const response = await fetch(`${backendUrl}/api/support/escalate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(ticketData)
    })
    
    if (!response.ok) {
      throw new Error('Failed to escalate ticket')
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error('Escalation error:', error)
    // Store locally if backend fails
    const localTickets = JSON.parse(localStorage.getItem('escalatedTickets') || '[]')
    localTickets.push(ticketData)
    localStorage.setItem('escalatedTickets', JSON.stringify(localTickets))
    
    return { success: true, message: 'Ticket saved locally (offline mode)' }
  }
}

// Export individual functions for testing
export { answerWithGemini, answerWithOpenAI, answerWithGroq, getFallbackAnswer }