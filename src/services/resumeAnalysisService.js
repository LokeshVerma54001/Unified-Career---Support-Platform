import { GoogleGenerativeAI } from '@google/generative-ai'
import OpenAI from 'openai'
import Groq from 'groq-sdk'

/* =========================================================
   OLLAMA / LLaMA LOCAL (OPTIONAL - LAST FALLBACK)
========================================================= */

import {
  analyzeWithOllama,
  isOllamaAvailable
} from './ollamaResumeService'

const useOllamaForResume =
  import.meta.env.VITE_USE_OLLAMA_RESUME === 'true'

/* =========================================================
   GEMINI SETUP (PRIMARY)
========================================================= */

const getGeminiClient = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!apiKey) throw new Error('Gemini API key not configured')
  return new GoogleGenerativeAI(apiKey)
}

const sanitizeModelName = (name) =>
  name.replace('models/', '')

const listAvailableGeminiModels = async () => {
  try {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY
    if (!apiKey) return []

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`
    )

    if (!res.ok) return []

    const data = await res.json()

    return (data.models || [])
      .map(m => sanitizeModelName(m.name))
      .filter(n => n.includes('gemini'))
  } catch {
    return []
  }
}

const DEFAULT_GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-pro-latest',
  'gemini-pro'
]

const GEMINI_PROMPT = (resumeText) => `
You are an expert resume reviewer.

Return ONLY valid JSON:

{
 "overallScore": number,
 "strengths": [],
 "improvements": [],
 "personalizedTips": [],
 "atsCompatibility":{
   "score": number,
   "issues":[]
 }
}

Resume:
${resumeText}
`

const analyzeWithGemini = async (resumeText) => {
  console.log('📊 Using Gemini for resume analysis...')
  const genAI = getGeminiClient()

  const models =
    (await listAvailableGeminiModels()).length
      ? await listAvailableGeminiModels()
      : DEFAULT_GEMINI_MODELS

  let lastError

  for (const modelName of models) {
    try {
      console.log(`➡️ Trying Gemini model: ${modelName}`)
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent(
        GEMINI_PROMPT(resumeText)
      )

      let text = result.response.text().trim()
      if (text.startsWith('```')) {
        text = text.replace(/```json|```/g, '').trim()
      }

      return JSON.parse(text)
    } catch (err) {
      lastError = err
      console.warn(`❌ Gemini failed: ${modelName}`)
    }
  }

  throw lastError || new Error('Gemini failed')
}

/* =========================================================
   OPENAI FALLBACK
========================================================= */

const getOpenAIClient = () => {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY
  if (!apiKey) throw new Error('OpenAI API key not configured')

  return new OpenAI({
    apiKey,
    dangerouslyAllowBrowser: true
  })
}

const OPENAI_PROMPT = (resumeText) => `
Return ONLY valid JSON:

{
 "overallScore": number,
 "strengths": [],
 "improvements": [],
 "personalizedTips": [],
 "atsCompatibility":{
   "score": number,
   "issues":[]
 }
}

Resume:
${resumeText}
`

const analyzeWithOpenAI = async (resumeText) => {
  console.log('📊 Using OpenAI for resume analysis...')
  const openai = getOpenAIClient()

  const res = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: 'Return only JSON.' },
      { role: 'user', content: OPENAI_PROMPT(resumeText) }
    ],
    temperature: 0.5,
    max_tokens: 1500,
    response_format: { type: "json_object" }
  })

  return JSON.parse(res.choices[0].message.content)
}

/* =========================================================
   GROQ FALLBACK
========================================================= */

const getGroqClient = () => {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY
  if (!apiKey) throw new Error('Groq API key not configured')

  return new Groq({
    apiKey,
    dangerouslyAllowBrowser: true
  })
}

const analyzeWithGroq = async (resumeText) => {
  console.log('🦙 Using Groq (Llama) for resume analysis...')
  const groq = getGroqClient()

  const res = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: 'Return only JSON.' },
      { role: 'user', content: OPENAI_PROMPT(resumeText) }
    ],
    temperature: 0.5,
    max_tokens: 1500,
    response_format: { type: "json_object" }
  })

  return JSON.parse(res.choices[0].message.content)
}

/* =========================================================
   HEURISTIC FALLBACK (NO AI)
========================================================= */

const getFallbackAnalysis = (resumeText) => {
  const wc = resumeText.split(/\s+/).length

  return {
    overallScore: Math.min(90, Math.max(40, wc / 10)),
    strengths: ['Resume structure detected'],
    improvements: ['Add measurable achievements'],
    personalizedTips: ['Customize resume for each job'],
    atsCompatibility: {
      score: 60,
      issues: ['Unable to perform full ATS scan']
    }
  }
}

/* =========================================================
   MAIN PIPELINE (FAST FIRST → SLOW LAST)
========================================================= */

export const analyzeResumeWithAI = async (resumeText) => {

  console.log('🚦 Resume Analysis Pipeline Started')

  /* ---------- GEMINI ---------- */
  try {
    const res = await analyzeWithGemini(resumeText)
    console.log('📝 Provider: GEMINI')
    return res
  } catch { }

  /* ---------- OPENAI ---------- */
  try {
    const res = await analyzeWithOpenAI(resumeText)
    console.log('📝 Provider: OPENAI')
    return res
  } catch { }

  /* ---------- GROQ ---------- */
  try {
    const res = await analyzeWithGroq(resumeText)
    console.log('📝 Provider: GROQ')
    return res
  } catch { }

  /* ---------- OLLAMA (LAST) ---------- */
  if (useOllamaForResume) {
    try {
      console.log('🔍 Trying Ollama as last fallback...')
      const available = await isOllamaAvailable()

      if (available) {
        const res = await analyzeWithOllama(resumeText)
        console.log('📝 Provider: OLLAMA')
        return res
      }
    } catch { }
  }

  /* ---------- FINAL ---------- */
  console.log('📝 Provider: FALLBACK')
  return getFallbackAnalysis(resumeText)
}

/* ========================================================= */

export {
  analyzeWithGemini,
  analyzeWithOpenAI,
  analyzeWithGroq,
  getFallbackAnalysis
}
