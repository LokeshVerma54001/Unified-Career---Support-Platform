/**
 * Interview State Machine
 * Manages interview phases and extracted data
 */

export const INTERVIEW_PHASES = {
  COMPANY_SELECTION: 'company_selection', // NEW: Ask which company they're preparing for
  INTRODUCTION: 'introduction',
  ANALYZE: 'analyze',
  RESUME_BACKGROUND: 'resume_background',
  TECHNICAL: 'technical',
  BEHAVIORAL: 'behavioral',
  SITUATIONAL: 'situational',
  ROLE_FIT: 'role_fit',
  CANDIDATE_QUESTIONS: 'candidate_questions',
  FEEDBACK: 'feedback',
  END: 'end'
}

/**
 * Extract structured data from introduction
 */
export const extractIntroductionData = async (introductionText, aiProvider = 'openai') => {
  if (!introductionText || introductionText.length < 20) {
    return null
  }

  try {
    // Call backend extraction endpoint instead of OpenAI directly (avoids CORS)
    const backendBaseUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'
    const response = await fetch(`${backendBaseUrl}/api/interview/extract-intro`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ introductionText }),
    })

    if (response.ok) {
      const parsed = await response.json()
      console.log('📊 Extracted introduction data (via backend):', parsed)
      return parsed
    }

    // Fallback: Basic keyword extraction
    return extractBasicKeywords(introductionText)
  } catch (error) {
    console.error('Error extracting introduction data:', error)
    return extractBasicKeywords(introductionText)
  }
}

/**
 * Basic keyword extraction fallback
 */
const extractBasicKeywords = (text) => {
  const lowerText = text.toLowerCase()
  
  const subjects = ['dbms', 'oops', 'oop', 'data structures', 'algorithms', 'os', 'cn', 'computer networks']
  const techs = ['java', 'python', 'javascript', 'react', 'node', 'sql', 'mongodb', 'mysql']
  const projects = text.match(/project[^.]*?system/gi) || []
  const internships = text.match(/internship[^.]*?/gi) || []
  
  return {
    favorite_subjects: subjects.filter(s => lowerText.includes(s)),
    technologies: techs.filter(t => lowerText.includes(t)),
    projects: projects.slice(0, 3),
    internships: internships.slice(0, 2),
    achievements: [],
    role_interest: [],
    education: '',
    experience: ''
  }
}

/**
 * Determine next interview phase
 */
export const getNextPhase = (currentPhase, extractedData, questionCount, company = '') => {
  const phaseFlow = [
    INTERVIEW_PHASES.COMPANY_SELECTION,
    INTERVIEW_PHASES.INTRODUCTION,
    INTERVIEW_PHASES.ANALYZE,
    INTERVIEW_PHASES.RESUME_BACKGROUND,
    INTERVIEW_PHASES.TECHNICAL,
    INTERVIEW_PHASES.BEHAVIORAL,
    INTERVIEW_PHASES.SITUATIONAL,
    INTERVIEW_PHASES.ROLE_FIT,
    INTERVIEW_PHASES.CANDIDATE_QUESTIONS,
    INTERVIEW_PHASES.FEEDBACK,
    INTERVIEW_PHASES.END
  ]

  const currentIndex = phaseFlow.indexOf(currentPhase)
  if (currentIndex === -1) return INTERVIEW_PHASES.COMPANY_SELECTION

  // After company selection, move to introduction
  if (currentPhase === INTERVIEW_PHASES.COMPANY_SELECTION) {
    return INTERVIEW_PHASES.INTRODUCTION
  }

  // Special logic for ANALYZE phase (happens automatically after intro)
  if (currentPhase === INTERVIEW_PHASES.INTRODUCTION) {
    return INTERVIEW_PHASES.ANALYZE
  }

  // After analyze, move to resume background
  if (currentPhase === INTERVIEW_PHASES.ANALYZE) {
    return INTERVIEW_PHASES.RESUME_BACKGROUND
  }

  // Move through phases based on question count
  if (currentPhase === INTERVIEW_PHASES.RESUME_BACKGROUND && questionCount >= 3) {
    return INTERVIEW_PHASES.TECHNICAL
  }

  if (currentPhase === INTERVIEW_PHASES.TECHNICAL && questionCount >= 6) {
    return INTERVIEW_PHASES.BEHAVIORAL
  }

  if (currentPhase === INTERVIEW_PHASES.BEHAVIORAL && questionCount >= 8) {
    return INTERVIEW_PHASES.SITUATIONAL
  }

  if (currentPhase === INTERVIEW_PHASES.SITUATIONAL && questionCount >= 10) {
    return INTERVIEW_PHASES.ROLE_FIT
  }

  if (currentPhase === INTERVIEW_PHASES.ROLE_FIT && questionCount >= 12) {
    return INTERVIEW_PHASES.CANDIDATE_QUESTIONS
  }

  if (currentPhase === INTERVIEW_PHASES.CANDIDATE_QUESTIONS) {
    return INTERVIEW_PHASES.FEEDBACK
  }

  if (currentPhase === INTERVIEW_PHASES.FEEDBACK) {
    return INTERVIEW_PHASES.END
  }

  return currentPhase // Stay in current phase
}

/**
 * Get topics to cover in current phase
 */
export const getTopicsForPhase = (phase, extractedData) => {
  if (!extractedData) return []

  switch (phase) {
    case INTERVIEW_PHASES.RESUME_BACKGROUND:
      // Priority: Internships > Projects > Favorite Subjects > Technologies
      const topics = []
      if (extractedData.internships?.length > 0) topics.push(...extractedData.internships.map(i => ({ type: 'internship', name: i })))
      if (extractedData.projects?.length > 0) topics.push(...extractedData.projects.map(p => ({ type: 'project', name: p })))
      if (extractedData.favorite_subjects?.length > 0) topics.push(...extractedData.favorite_subjects.map(s => ({ type: 'subject', name: s })))
      if (extractedData.technologies?.length > 0) topics.push(...extractedData.technologies.slice(0, 2).map(t => ({ type: 'technology', name: t })))
      return topics

    case INTERVIEW_PHASES.TECHNICAL:
      // Technical questions based on mentioned technologies/subjects
      const techTopics = []
      if (extractedData.favorite_subjects?.includes('DBMS') || extractedData.favorite_subjects?.includes('dbms')) {
        techTopics.push({ type: 'dbms', topics: ['normalization', 'indexing', 'ACID', 'joins'] })
      }
      if (extractedData.technologies?.some(t => t.toLowerCase().includes('java'))) {
        techTopics.push({ type: 'java', topics: ['OOP principles', 'JVM', 'exception handling'] })
      }
      if (extractedData.favorite_subjects?.some(s => s.toLowerCase().includes('oop'))) {
        techTopics.push({ type: 'oop', topics: ['inheritance', 'polymorphism', 'encapsulation', 'abstraction'] })
      }
      return techTopics

    default:
      return []
  }
}
