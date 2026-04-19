/**
 * Enhanced keyword extraction for natural interview flow
 */

export const extractCandidateInfo = (introductionText) => {
    if (!introductionText || introductionText.length < 20) {
      return {
        name: null,
        languages: [],
        technologies: [],
        frameworks: [],
        projects: [],
        yearsOfExperience: null,
        skills: []
      }
    }
  
    const lowerText = introductionText.toLowerCase()
    
    // Programming languages with special handling for regex special chars
    const languagePatterns = [
      { name: 'Python', pattern: 'python' },
      { name: 'Java', pattern: 'java(?!script)' },
      { name: 'JavaScript', pattern: 'javascript|\\bjs\\b' },
      { name: 'TypeScript', pattern: 'typescript|\\bts\\b' },
      { name: 'C++', pattern: 'c\\+\\+|cpp' }, // FIXED: Escaped the + signs
      { name: 'C#', pattern: 'c#|c\\s*sharp' },
      { name: 'C', pattern: '\\bc\\b(?!\\+|#)' },
      { name: 'Go', pattern: '\\bgo\\b|golang' },
      { name: 'Rust', pattern: 'rust' },
      { name: 'Kotlin', pattern: 'kotlin' },
      { name: 'Swift', pattern: 'swift' },
      { name: 'PHP', pattern: 'php' },
      { name: 'Ruby', pattern: 'ruby' },
      { name: 'Scala', pattern: 'scala' },
      { name: 'R', pattern: '\\br\\b' },
      { name: 'MATLAB', pattern: 'matlab' },
      { name: 'Perl', pattern: 'perl' }
    ]
    
    // Technologies and frameworks
    const technologies = [
      'react', 'angular', 'vue', 'node', 'nodejs', 'express', 'django', 'flask',
      'spring', 'spring boot', 'laravel', 'rails', 'nextjs', 'next.js', 'nuxt',
      'mongodb', 'mysql', 'postgresql', 'postgres', 'redis', 'elasticsearch',
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'k8s', 'terraform',
      'graphql', 'rest', 'api', 'microservices', 'serverless', 'lambda',
      'tensorflow', 'pytorch', 'keras', 'scikit-learn', 'pandas', 'numpy'
    ]
    
    // Extract languages with safe regex
    const foundLanguages = languagePatterns
      .filter(lang => {
        try {
          const regex = new RegExp(`\\b${lang.pattern}\\b`, 'i')
          return regex.test(introductionText)
        } catch (e) {
          console.error(`Regex error for ${lang.name}:`, e)
          return lowerText.includes(lang.name.toLowerCase())
        }
      })
      .map(lang => lang.name)
    
    // Extract technologies
    const foundTechnologies = technologies.filter(tech => {
      try {
        const regex = new RegExp(`\\b${tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
        return regex.test(introductionText)
      } catch (e) {
        return lowerText.includes(tech.toLowerCase())
      }
    })
    
    // Extract name (look for patterns like "I'm John", "My name is", "Hi, I'm")
    let name = null
    const namePatterns = [
      /(?:hi|hello|hey)[,\s]+(?:i'?m|i am|my name is)\s+([A-Z][a-z]+)/i,
      /(?:i'?m|i am|my name is)\s+([A-Z][a-z]+)/i,
      /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/m
    ]
    
    for (const pattern of namePatterns) {
      const match = introductionText.match(pattern)
      if (match && match[1]) {
        name = match[1].trim()
        break
      }
    }
    
    // Extract years of experience
    const experiencePatterns = [
      /(\d+)\+?\s*(?:years?|yrs?)\s*(?:of\s*)?experience/i,
      /experience\s*(?:of\s*)?(\d+)\+?\s*(?:years?|yrs?)/i,
      /(\d+)\+?\s*(?:years?|yrs?)\s*(?:in|working)/i
    ]
    
    let yearsOfExperience = null
    for (const pattern of experiencePatterns) {
      const match = introductionText.match(pattern)
      if (match && match[1]) {
        yearsOfExperience = parseInt(match[1], 10)
        break
      }
    }
    
    // Extract project names (look for patterns like "built X", "created Y", "project called Z")
    const projectPatterns = [
      /(?:built|created|developed|designed|worked on)\s+(?:an?|the)?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:project|system|app|application|platform)/i,
      /(?:project|system|app|application|platform)\s+(?:called|named|titled)?\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i
    ]
    
    const projects = []
    for (const pattern of projectPatterns) {
      const matches = [...introductionText.matchAll(new RegExp(pattern.source, 'gi'))]
      matches.forEach(match => {
        if (match[1] && !projects.includes(match[1])) {
          const projectName = match[1].trim()
          if (projectName.length > 2) {
            projects.push(projectName)
          }
        }
      })
    }
    
    // Extract skills (common skill keywords)
    const skillKeywords = [
      'problem solving', 'communication', 'leadership', 'teamwork', 'analytical',
      'creative', 'adaptable', 'organized', 'detail-oriented', 'time management',
      'agile', 'scrum', 'devops', 'ci/cd', 'testing', 'debugging', 'code review',
      'system design', 'architecture', 'scalability', 'performance', 'optimization'
    ]
    
    const foundSkills = skillKeywords.filter(skill => {
      try {
        const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
        return regex.test(introductionText)
      } catch (e) {
        return lowerText.includes(skill.toLowerCase())
      }
    })
    
    return {
      name,
      languages: foundLanguages,
      technologies: foundTechnologies,
      frameworks: foundTechnologies.filter(t => ['react', 'angular', 'vue', 'express', 'django', 'flask', 'spring'].includes(t.toLowerCase())),
      projects: projects.slice(0, 5),
      yearsOfExperience,
      skills: foundSkills
    }
  }
  
  /**
   * Analyze confidence level from transcript
   */
  export const analyzeConfidence = (transcript, responseTime = 0) => {
    if (!transcript) return 'medium'
    
    const lowerTranscript = transcript.toLowerCase()
    
    // Hesitation indicators
    const hesitationWords = ['um', 'uh', 'like', 'you know', 'well', 'actually', 'kind of', 'sort of']
    const hesitations = hesitationWords.reduce((count, word) => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi')
      return count + (transcript.match(regex) || []).length
    }, 0)
    
    const wordCount = transcript.split(/\s+/).filter(w => w.length > 0).length
    const hesitationRatio = wordCount > 0 ? hesitations / wordCount : 0
    
    // Confidence indicators
    const confidenceWords = ['definitely', 'absolutely', 'certainly', 'clearly', 'obviously', 'exactly']
    const confidenceCount = confidenceWords.reduce((count, word) => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi')
      return count + (transcript.match(regex) || []).length
    }, 0)
    
    // Determine confidence level
    if (hesitationRatio > 0.15 || responseTime > 30000 || wordCount < 10) {
      return 'low'
    }
    
    if (hesitationRatio < 0.05 && wordCount > 30 && confidenceCount > 0) {
      return 'high'
    }
    
    return 'medium'
  }
  
  /**
   * Check if question requires code input
   */
  export const requiresCodeInput = (question) => {
    if (!question) return false
    
    const lowerQuestion = question.toLowerCase()
    const codeKeywords = [
      'write code', 'implement', 'code', 'solve this problem', 'write a function',
      'write a program', 'code a solution', 'show me your code', 'can you code',
      'write an algorithm', 'implement this', 'coding question', 'programming question'
    ]
    
    return codeKeywords.some(keyword => lowerQuestion.includes(keyword))
  }
  
  /**
   * Extract topics discussed from conversation history
   */
  export const extractTopicsDiscussed = (conversationHistory) => {
    const topics = []
    
    conversationHistory.forEach(item => {
      if (item.type === 'ai') {
        // Extract topics from AI questions
        const question = item.message.toLowerCase()
        
        // Technical topics
        const techTopics = ['python', 'java', 'javascript', 'react', 'node', 'database', 'algorithm', 'data structure', 'system design']
        techTopics.forEach(topic => {
          if (question.includes(topic) && !topics.includes(topic)) {
            topics.push(topic)
          }
        })
      }
    })
    
    return topics
  }