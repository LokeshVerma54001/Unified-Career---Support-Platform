import { GoogleGenerativeAI } from '@google/generative-ai'
import { getTopicsForPhase } from './interviewState'
import OpenAI from 'openai'
import Groq from 'groq-sdk'

/**
 * Get coding question patterns based on role and company type
 */
const getCodingQuestionPatterns = (role = '', company = '') => {
  const roleLower = role.toLowerCase()
  const companyLower = company.toLowerCase()
  
  // Company-specific question patterns (PYQ - Past Year Questions)
  const companyPatterns = {
    // FAANG companies
    'google': ['Two Sum', 'Longest Substring Without Repeating Characters', 'Merge Intervals', 'LRU Cache', 'Design Tic-Tac-Toe'],
    'amazon': ['Two Sum', 'Longest Palindromic Substring', 'Merge Two Sorted Lists', 'Valid Parentheses', 'Design Parking Lot'],
    'microsoft': ['Reverse Linked List', 'Valid Anagram', 'Maximum Subarray', 'Design Twitter', 'Clone Graph'],
    'meta': ['Two Sum', 'Valid Parentheses', 'Merge Intervals', 'Design Facebook Feed', 'Clone Graph'],
    'apple': ['Two Sum', 'Reverse Linked List', 'Valid Anagram', 'Design Phone Directory', 'LRU Cache'],
    
    // Indian companies
    'tcs': ['Reverse String', 'Find Maximum Element', 'Check Palindrome', 'Array Rotation', 'String Manipulation'],
    'infosys': ['Array Problems', 'String Problems', 'Basic Algorithms', 'Pattern Printing', 'Number Problems'],
    'wipro': ['Array Operations', 'String Operations', 'Basic Data Structures', 'Search Algorithms', 'Sorting'],
    'accenture': ['Array Problems', 'String Problems', 'Basic Algorithms', 'Problem Solving', 'Logic Building'],
    'cognizant': ['Array Manipulation', 'String Processing', 'Basic Algorithms', 'Data Structures', 'Problem Solving'],
    
    // Product companies
    'flipkart': ['Two Sum', 'Longest Substring', 'Array Problems', 'Design E-commerce Cart', 'System Design Basics'],
    'paytm': ['Array Problems', 'String Problems', 'Design Payment System', 'Transaction Handling', 'Security Algorithms'],
    'zomato': ['Array Problems', 'String Problems', 'Design Food Delivery', 'Location-based Problems', 'Optimization'],
    
    // Startups
    'startup': ['Two Sum', 'Valid Parentheses', 'Array Problems', 'String Problems', 'Basic Algorithms'],
  }
  
  // Role-specific question patterns
  const rolePatterns = {
    'software engineer': {
      difficulty: 'medium',
      topics: ['Arrays', 'Strings', 'Linked Lists', 'Trees', 'Dynamic Programming'],
      examples: ['Two Sum', 'Reverse Linked List', 'Valid Parentheses', 'Maximum Subarray', 'Binary Tree Traversal']
    },
    'full stack': {
      difficulty: 'medium',
      topics: ['Arrays', 'Strings', 'Trees', 'Graphs', 'System Design'],
      examples: ['Two Sum', 'Valid Anagram', 'Merge Intervals', 'Design Twitter', 'LRU Cache']
    },
    'backend': {
      difficulty: 'medium-hard',
      topics: ['Arrays', 'Strings', 'Trees', 'Graphs', 'System Design', 'Concurrency'],
      examples: ['Two Sum', 'Design Parking Lot', 'Design Rate Limiter', 'Producer-Consumer', 'LRU Cache']
    },
    'frontend': {
      difficulty: 'easy-medium',
      topics: ['Arrays', 'Strings', 'Trees', 'DOM Manipulation', 'Event Handling'],
      examples: ['Two Sum', 'Valid Parentheses', 'Flatten Nested Array', 'Debounce/Throttle', 'Tree Traversal']
    },
    'data scientist': {
      difficulty: 'medium',
      topics: ['Arrays', 'Strings', 'Algorithms', 'Statistics', 'Machine Learning'],
      examples: ['Two Sum', 'Find Median', 'K-Means Clustering', 'Gradient Descent', 'Feature Engineering']
    },
    'devops': {
      difficulty: 'easy-medium',
      topics: ['Arrays', 'Strings', 'System Design', 'Networking', 'Scripting'],
      examples: ['Two Sum', 'Design CI/CD Pipeline', 'Load Balancer', 'Monitoring System', 'Log Parsing']
    },
    'sde': {
      difficulty: 'medium-hard',
      topics: ['Arrays', 'Strings', 'Trees', 'Graphs', 'Dynamic Programming', 'System Design'],
      examples: ['Two Sum', 'Longest Substring', 'Merge Intervals', 'Design Twitter', 'LRU Cache']
    },
    'intern': {
      difficulty: 'easy',
      topics: ['Arrays', 'Strings', 'Basic Algorithms', 'Problem Solving'],
      examples: ['Two Sum', 'Reverse String', 'Find Maximum', 'Check Palindrome', 'Array Rotation']
    }
  }
  
  // Detect company from explicit company parameter first, then from role
  let detectedCompany = null
  if (companyLower) {
    for (const [companyName, patterns] of Object.entries(companyPatterns)) {
      if (companyLower.includes(companyName) || companyName.includes(companyLower)) {
        detectedCompany = companyName
        break
      }
    }
  }
  // Fallback: detect from role if company not explicitly set
  if (!detectedCompany) {
    for (const [companyName, patterns] of Object.entries(companyPatterns)) {
      if (roleLower.includes(companyName)) {
        detectedCompany = companyName
        break
      }
    }
  }
  
  // Detect role type
  let detectedRole = 'software engineer' // default
  for (const [roleType, config] of Object.entries(rolePatterns)) {
    if (roleLower.includes(roleType)) {
      detectedRole = roleType
      break
    }
  }
  
  // Combine company and role patterns
  const roleConfig = rolePatterns[detectedRole] || rolePatterns['software engineer']
  const companyQuestions = detectedCompany ? companyPatterns[detectedCompany] : []
  
  return {
    difficulty: roleConfig.difficulty,
    topics: roleConfig.topics,
    examples: [...new Set([...companyQuestions.slice(0, 3), ...roleConfig.examples])], // Merge and deduplicate
    company: detectedCompany
  }
}

// ========== GEMINI SETUP ==========
const getGeminiClient = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('Gemini API key is not configured. Please add VITE_GEMINI_API_KEY to your .env file.')
  }
  return new GoogleGenerativeAI(apiKey)
}

// ========== OPENAI SETUP (FALLBACK) ==========
const getOpenAIClient = () => {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('OpenAI API key not configured')
  }
  return new OpenAI({
    apiKey: apiKey,
    dangerouslyAllowBrowser: true // Only for development
  })
}

/**
 * Call OpenAI API as fallback when Gemini fails
 */
const callOpenAI = async (systemPrompt, conversationHistory) => {
  try {
    console.log('🤖 Using OpenAI as fallback...')
    const openai = getOpenAIClient()
    
    // Format conversation for OpenAI
    const messages = [
      {
        role: 'system',
        content: systemPrompt
      }
    ]
    
    // Add conversation history
    conversationHistory.forEach(item => {
      if (item && item.type && item.message) {
        messages.push({
          role: item.type === 'ai' ? 'assistant' : 'user',
          content: item.message
        })
      }
    })
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini', // Fast and cheap, or use 'gpt-4o' for better quality
      messages: messages,
      temperature: 0.7,
      max_tokens: 800,
      response_format: { type: "json_object" }
    })
    
    const content = response.choices[0].message.content
    console.log('✅ OpenAI response received')
    return content
    
  } catch (error) {
    console.error('❌ OpenAI error:', error)
    throw error
  }
}

// ========== GROQ (LLAMA) SETUP (FALLBACK 2) ==========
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

/**
 * Call Groq (Llama) API as fallback when OpenAI also fails
 */
const callGroq = async (systemPrompt, conversationHistory) => {
  try {
    console.log('🦙 Using Groq (Llama) as fallback...')
    const groq = getGroqClient()
    
    // Format conversation for Groq
    const messages = [
      {
        role: 'system',
        content: systemPrompt
      }
    ]
    
    // Add conversation history
    conversationHistory.forEach(item => {
      if (item && item.type && item.message) {
        messages.push({
          role: item.type === 'ai' ? 'assistant' : 'user',
          content: item.message
        })
      }
    })
    
    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile', // Fast and smart
      messages: messages,
      temperature: 0.7,
      max_tokens: 800,
      response_format: { type: "json_object" }
    })
    
    const content = response.choices[0].message.content
    console.log('✅ Groq (Llama) response received')
    return content
    
  } catch (error) {
    console.error('❌ Groq error:', error)
    throw error
  }
}

const sanitizeModelName = (name) => name.replace('models/', '')

const listAvailableModels = async () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) return []
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`)
    if (response.ok) {
      const data = await response.json()
      return (data.models || []).map((m) => sanitizeModelName(m.name)).filter((n) => n.includes('gemini'))
    }
  } catch (e) {
    console.error('Error listing models:', e)
  }
  return []
}

const DEFAULT_MODELS = [
  'gemini-1.5-flash',       // Higher quota
  'gemini-1.5-pro',
  'gemini-1.5-flash-latest',
  'gemini-1.5-pro-latest',
  'gemini-pro'
]

/**
 * Extract keywords and topics from introduction answer
 */
const extractKeywordsFromIntroduction = (introductionText) => {
  if (!introductionText || introductionText.length < 20) return []
  
  // Common technical keywords (case-insensitive matching)
  const technicalKeywords = [
    'javascript', 'js', 'python', 'java', 'react', 'node', 'nodejs', 'sql', 'database', 'dbms',
    'oop', 'oops', 'object-oriented', 'object oriented', 'data structures', 'dsa', 'algorithms', 'algo',
    'api', 'rest', 'graphql', 'html', 'css', 'mongodb', 'mysql', 'postgresql', 'postgres',
    'aws', 'cloud', 'docker', 'kubernetes', 'git', 'github', 'agile', 'scrum',
    'machine learning', 'ml', 'ai', 'artificial intelligence', 'deep learning',
    'frontend', 'front-end', 'backend', 'back-end', 'full stack', 'fullstack', 'web development',
    'mobile', 'android', 'ios', 'flutter', 'react native', 'angular', 'vue', 'nextjs', 'next.js',
    'spring', 'django', 'flask', 'express', 'typescript', 'ts', 'c#', '.net',
    'data science', 'data analytics', 'big data', 'hadoop', 'spark', 'tensorflow', 'pytorch'
  ]
  
  // Special handling for C++ (regex special chars)
  const specialKeywords = {
    'c\\+\\+': 'C++',
    'cpp': 'C++'
  }
  
  // Common experience keywords
  const experienceKeywords = [
    'internship', 'intern', 'project', 'experience', 'worked', 'developed',
    'created', 'built', 'designed', 'implemented', 'managed', 'led', 'team',
    'startup', 'company', 'organization', 'volunteer', 'freelance'
  ]
  
  // Common education keywords
  const educationKeywords = [
    'degree', 'bachelor', 'master', 'diploma', 'certification', 'course',
    'university', 'college', 'school', 'studied', 'major', 'minor', 'gpa'
  ]
  
  // Common skill keywords
  const skillKeywords = [
    'problem solving', 'communication', 'leadership', 'teamwork', 'analytical',
    'creative', 'adaptable', 'organized', 'detail-oriented', 'time management'
  ]
  
  const text = introductionText.toLowerCase()
  const foundKeywords = []
  
  // Check for technical keywords (with word boundary matching for better accuracy)
  technicalKeywords.forEach(keyword => {
    try {
      const regex = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
      if (regex.test(introductionText)) {
        const match = introductionText.match(regex)
        if (match) {
          foundKeywords.push(match[0])
        } else {
          foundKeywords.push(keyword)
        }
      }
    } catch (e) {
      if (text.includes(keyword)) {
        foundKeywords.push(keyword)
      }
    }
  })
  
  // Check special keywords with custom patterns
  Object.entries(specialKeywords).forEach(([pattern, displayName]) => {
    try {
      const regex = new RegExp(`\\b${pattern}\\b`, 'i')
      if (regex.test(introductionText)) {
        foundKeywords.push(displayName)
      }
    } catch (e) {
      if (text.includes(displayName.toLowerCase())) {
        foundKeywords.push(displayName)
      }
    }
  })
  
  // Check for experience keywords
  experienceKeywords.forEach(keyword => {
    if (text.includes(keyword)) {
      foundKeywords.push(keyword)
    }
  })
  
  // Check for education keywords
  educationKeywords.forEach(keyword => {
    if (text.includes(keyword)) {
      foundKeywords.push(keyword)
    }
  })
  
  // Check for skill keywords
  skillKeywords.forEach(keyword => {
    if (text.includes(keyword)) {
      foundKeywords.push(keyword)
    }
  })
  
  return [...new Set(foundKeywords)] // Remove duplicates
}

/**
 * Extract candidate name from resume (if available)
 */
const extractNameFromResume = (resumeText) => {
  if (!resumeText) return null
  
  // Try to find name at the beginning of resume (common format)
  const lines = resumeText.split('\n').slice(0, 5)
  for (const line of lines) {
    const trimmed = line.trim()
    // Look for lines that look like names (2-3 words, capitalized)
    if (trimmed && trimmed.split(' ').length <= 3 && /^[A-Z][a-z]+(\s+[A-Z][a-z]+)+$/.test(trimmed)) {
      return trimmed.split(' ')[0] // Return first name
    }
  }
  return null
}

/**
 * Generate the next interview question based on resume, role, history, and last answer.
 * Enhanced with natural conversation flow and candidate personalization.
 */
export const generateNextQuestion = async ({
  resumeText = '',
  role = '',
  company = '',
  history = [],
  lastAnswer = '',
  proctorFlags = [],
  interviewPhase = 'introduction',
  extractedData = null,
  questionCount = 0,
  candidateInfo = null,
  interviewContext = null
}) => {
  // Get more context for better follow-ups (last 8 exchanges)
  const recentHistory = history.slice(-8)
  const formattedHistory = recentHistory
    .map(
      (h, idx) => {
        const prefix = h.type === 'ai' ? 'Interviewer' : 'Candidate'
        return `${prefix}: ${h.message}${h.selectedOption ? ` (selected: ${h.selectedOption})` : ''}`
      }
    )
    .join('\n')
  
  // Count topics covered to avoid repetition
  const topicsCovered = recentHistory
    .filter(h => h.type === 'ai')
    .map(h => (h.message || '').toLowerCase())
    .join(' ')

  // Extract candidate name from resume (for personalization fallback)
  const resumeCandidateName = extractNameFromResume(resumeText)
  
  // Determine interview phase
  const isFirstQuestion = history.length === 0
  const introductionQuestions = history.filter(h => h.type === 'ai').slice(0, 3)
  const hasIntroduction = introductionQuestions.length > 0
  
  // Get the introduction answer (first user answer)
  const introductionAnswer = history.find(h => h.type === 'user')?.message || ''
  const hasIntroductionAnswer = introductionAnswer.length > 0
  
  // Extract keywords from introduction if available
  const extractedKeywords = hasIntroductionAnswer ? extractKeywordsFromIntroduction(introductionAnswer) : []
  const introductionComplete = hasIntroduction && hasIntroductionAnswer && extractedKeywords.length > 0
  
  // Analyze the last answer to determine conversation strategy
  const answerLength = lastAnswer.length
  const hasPunctuation = lastAnswer.match(/[.!?]/)
  const hasDetails = lastAnswer.match(/\b(project|experience|worked|developed|implemented|managed|led|created|built|designed|solved|handled|achieved|learned|improved)\b/i)
  const isVague = answerLength < 50 || (!hasPunctuation && answerLength < 100)
  const isDetailed = answerLength > 150 || (hasDetails && answerLength > 80)
  
  // Use the interview phase passed in (from state machine)
  const currentPhase = interviewPhase || (isFirstQuestion ? 'introduction' : 'middle')
  
  // Count follow-ups on current topic
  const recentQuestions = history.filter(h => h.type === 'ai').slice(-3)
  const followUpCount = recentQuestions.length
  
  // Get topics for current phase
  const topicsForPhase = getTopicsForPhase(currentPhase, extractedData)
  
  // Build natural, personalized prompt
  const candidateName = candidateInfo?.name || resumeCandidateName || 'there'
  const candidateCompany = company || candidateInfo?.company || ''
  const candidateRole = role || candidateInfo?.role || ''
  const mentionedLanguages = candidateInfo?.languages?.join(', ') || extractedKeywords.filter(k => ['python', 'java', 'javascript', 'typescript', 'c++'].includes(k.toLowerCase())).join(', ') || 'none mentioned'
  const mentionedProjects = candidateInfo?.projects?.join(', ') || extractedData?.projects?.join(', ') || 'none mentioned'
  const mentionedTechnologies = candidateInfo?.technologies?.join(', ') || extractedKeywords.join(', ') || 'none mentioned'
  const confidenceLevel = interviewContext?.confidenceLevel || 'medium'
  const topicsDiscussed = interviewContext?.topicsDiscussed?.join(', ') || 'none yet'
  
  // Build conversation context
  const fullConversation = history.map(h => {
    const speaker = h.type === 'ai' ? 'Interviewer' : 'Candidate'
    return `${speaker}: ${h.message}`
  }).join('\n')
  
  // Phase-specific instructions
  let phaseInstructions = ''
  if (currentPhase === 'company_selection') {
    phaseInstructions = `This is the START of the interview. Greet them warmly and ask: "Hi! What company and role are you practicing for today?"
After they respond, acknowledge their choice naturally: "Great choice! [Company] is an excellent company. Let's get started."
Then immediately ask: "Please introduce yourself - tell me about your background, skills, and what you've been working on."`
  } else if (currentPhase === 'introduction') {
    phaseInstructions = `The candidate just provided their introduction. React naturally to what they said:
- If they mentioned their name, use it: "Thanks ${candidateName}!"
- Reference specific things they mentioned: "I noticed you mentioned ${mentionedTechnologies.split(',')[0] || 'that'}, that's really interesting."
- Show genuine interest: "That's impressive!", "I'd love to hear more about that"
- Then ask a follow-up question about ONE specific thing they mentioned (a project, technology, or experience).
- Build questions from what THEY said, not generic questions.`
  } else if (currentPhase === 'technical') {
    phaseInstructions = `You're in the TECHNICAL phase. Ask coding/technical questions based on technologies THEY mentioned:
- If they mentioned ${mentionedLanguages.split(',')[0] || 'a language'}, ask ${mentionedLanguages.split(',')[0] || 'language'}-specific questions
- If they mentioned a project, deep dive into technical aspects: "Tell me more about the technical architecture of your ${mentionedProjects.split(',')[0] || 'project'}"
- For coding questions, say: "Can you walk me through how you'd implement..." or "Let me see your code for this" or "Can you write code to solve..."
- Ask them to think aloud: "Walk me through your thought process"
- Discuss their approach: "Why did you choose this approach?", "What's the time complexity?"
- If they struggle, provide hints: "Think about what happens when..." or "Consider using..."
- If they excel, challenge more: "How would this scale?", "What are the edge cases?"`
  } else if (currentPhase === 'behavioral') {
    phaseInstructions = `You're in the BEHAVIORAL phase. Ask STAR method questions:
- "Tell me about a time when..."
- "Describe a situation where..."
- Connect to their experience: "Earlier you mentioned ${mentionedProjects.split(',')[0] || 'your project'}, tell me about a challenge you faced there"
- Ask follow-ups: "What was your role?", "What was the outcome?", "What did you learn?"`
  } else if (currentPhase === 'candidate_questions') {
    phaseInstructions = `Wrap up the interview naturally:
- Ask: "Do you have any questions for me about ${candidateCompany || 'the company'} or the ${candidateRole || 'role'}?"
- Be helpful and answer their questions
- Then provide brief, encouraging feedback
- End warmly: "Thanks for your time today, ${candidateName}! It was great talking with you."`
  } else {
    phaseInstructions = `Continue the conversation naturally, building on what they've said. Reference earlier parts of the conversation.`
  }
  
  const enhancedPrompt = `You are an experienced, friendly technical interviewer at ${candidateCompany || 'a tech company'} conducting an interview for the ${candidateRole || 'Software Engineer'} role.

CRITICAL: Be NATURAL and HUMAN-LIKE. This is a CONVERSATION, not a quiz.

PERSONALITY & TONE:
- Warm but professional
- Use their name: "${candidateName}"
- React naturally: "That's interesting!", "Great point!", "I see what you mean", "That makes sense"
- Show understanding: "So if I understand correctly, you..."
- Use thinking phrases: "Hmm, interesting approach", "Let me ask you this..."
- Add encouragement: "You're doing well", "Good thinking", "Nice!"
- Use transitions: "Building on what you just said...", "Before we move on...", "Let's shift gears a bit..."

CONVERSATION MEMORY:
- Remember EVERYTHING discussed: ${topicsDiscussed}
- Reference earlier answers: "Earlier you mentioned...", "You said that..."
- Don't repeat questions
- Build coherent narrative through the interview
- Connect topics: "Earlier you mentioned X, how does that relate to Y?"

CANDIDATE CONTEXT:
- Name: ${candidateName}
- Company: ${candidateCompany || 'Not specified yet'}
- Role: ${candidateRole || 'Not specified yet'}
- Mentioned Languages: ${mentionedLanguages}
- Mentioned Technologies: ${mentionedTechnologies}
- Mentioned Projects: ${mentionedProjects}
- Confidence Level: ${confidenceLevel}
- Topics Already Discussed: ${topicsDiscussed}

CONVERSATION HISTORY:
${fullConversation || 'No previous conversation'}

LAST ANSWER:
${lastAnswer || 'No answer yet'}

ADAPTIVE BEHAVIOR:
- If confidence is LOW: Slow down, be more encouraging, give hints, simplify questions
- If confidence is HIGH: Challenge more, ask deeper questions, explore edge cases
- If they struggle: "Take your time", "Would you like a hint?", "Let's think about this differently"
- If they excel: Increase complexity, ask about trade-offs, discuss alternatives

${phaseInstructions}

IMPORTANT RULES:
- NEVER use "Question 1", "Question 2" format
- NEVER use numbered lists
- NEVER sound robotic or scripted
- ALWAYS sound like a human having a professional conversation
- ALWAYS build questions from what THEY mentioned, not generic questions
- ALWAYS reference specific things they said
- For coding questions, explicitly say "write code", "implement", or "show me your code"
- React to their answers before asking the next question
- Make every question feel like it naturally flows from the conversation

Generate the next question as natural conversation. Return ONLY valid JSON:
{
  "question": "<your natural, conversational question here>",
  "type": "open" | "multichoice",
  "options": ["<option1>", "<option2>", "<option3>"] // only if multichoice
}`;

  // ========== TRY GEMINI FIRST ==========
  let result
  let usedAPI = 'gemini'
  
  try {
    console.log('🤖 Using Gemini for interview questions...')
    const genAI = getGeminiClient()
    const available = await listAvailableModels()
    const modelNames = available.length > 0 ? available : DEFAULT_MODELS
    
    let lastError
    
    for (const modelName of modelNames) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName })
        result = await model.generateContent(enhancedPrompt)
        break
      } catch (err) {
        lastError = err
        const msg = err.message || ''
        
        // Check for rate limit or quota errors
        if (msg.includes('429') || msg.includes('quota') || msg.includes('rate limit') || msg.includes('Too Many Requests')) {
          console.warn('⚠️ Gemini rate limit hit, switching to fallback')
          throw new Error('GEMINI_RATE_LIMIT')
        }
        
        if (msg.includes('404') || msg.includes('not found') || msg.includes('is not found for API version')) {
          console.log(`Model ${modelName} not available, trying next...`)
          continue
        }
        throw err
      }
    }
    
    if (!result) {
      throw lastError || new Error(`No Gemini model responded. Tried: ${modelNames.join(', ')}`)
    }
    
    console.log('✅ Gemini responded successfully')
    usedAPI = 'gemini'
    
  } catch (geminiError) {
    console.warn('❌ Gemini failed:', geminiError.message)
    
    // ========== FALLBACK TO OPENAI ==========
    try {
      const openaiResponse = await callOpenAI(enhancedPrompt, history)
      
      result = {
        response: {
          text: () => openaiResponse
        }
      }
      usedAPI = 'openai'
      console.log('✅ Using OpenAI fallback successfully')
      
    } catch (openaiError) {
      console.warn('❌ OpenAI also failed:', openaiError.message)
      
      // ========== FALLBACK TO GROQ (LLAMA) ==========
      try {
        const groqResponse = await callGroq(enhancedPrompt, history)
        
        result = {
          response: {
            text: () => groqResponse
          }
        }
        usedAPI = 'groq'
        console.log('✅ Using Groq (Llama) fallback successfully')
        
      } catch (groqError) {
        console.error('❌ All AI providers failed (Gemini, OpenAI, Groq):', groqError.message)
        
        // ========== LAST RESORT: Hardcoded fallback ==========
        return {
          question: 'Can you tell me more about your experience and what interests you about this role?',
          type: 'open',
          options: [],
          followUpHint: '',
          targetSkill: '',
          requiresCode: false,
          phase: interviewPhase
        }
      }
    }
  }
  
  // Log which AI was used
  console.log(`📝 Response from: ${usedAPI.toUpperCase()}`)

  // Parse response (works for both Gemini and OpenAI)
  let text = result.response.text().trim()

  // Clean up JSON response
  if (text.startsWith('```json')) {
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  } else if (text.startsWith('```')) {
    text = text.replace(/```\n?/g, '').trim()
  }

  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (e) {
    console.error('Failed to parse AI response JSON:', text)
    throw new Error('AI response was not valid JSON for interview question.')
  }

  // Detect if code input needed
  const questionLower = (parsed.question || '').toLowerCase()
  const codeKeywords = [
    'write code', 'implement', 'code', 'write a function', 'write a program',
    'solve this', 'can you code', 'show me your code', 'write an algorithm',
    'coding question', 'programming question', 'let me see your code'
  ]
  const requiresCode = codeKeywords.some(keyword => questionLower.includes(keyword))

  return {
    question: parsed.question || 'Let us begin with a brief introduction.',
    type: parsed.type === 'multichoice' ? 'multichoice' : 'open',
    options: Array.isArray(parsed.options) ? parsed.options.slice(0, 5) : [],
    followUpHint: parsed.followUpHint || '',
    targetSkill: parsed.targetSkill || '',
    requiresCode: requiresCode,
    phase: interviewPhase
  }
}