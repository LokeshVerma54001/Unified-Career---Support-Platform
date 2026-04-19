import { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react'

const InterviewContext = createContext(null)

export const InterviewProvider = ({ children }) => {
  const [resumeText, setResumeText] = useState('')
  const [role, setRole] = useState('')
  const [company, setCompany] = useState('') // Company for mock interview
  const [history, setHistory] = useState([])
  const isInitializedRef = useRef(false)

  // Persist lightweight state so ResumeAnalysis can feed InterviewAssistant later
  useEffect(() => {
    if (isInitializedRef.current) return
    const persisted = localStorage.getItem('ucsp_interview_ctx')
    if (persisted) {
      try {
        const parsed = JSON.parse(persisted)
        setResumeText(parsed.resumeText || '')
        setRole(parsed.role || '')
        setCompany(parsed.company || '')
        setHistory(parsed.history || [])
      } catch (e) {
        console.warn('Failed to parse interview context', e)
      }
    }
    isInitializedRef.current = true
  }, [])

  // Debounce localStorage writes to prevent excessive writes
  const saveTimeoutRef = useRef(null)
  useEffect(() => {
    if (!isInitializedRef.current) return
    
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    
    saveTimeoutRef.current = setTimeout(() => {
      localStorage.setItem(
        'ucsp_interview_ctx',
        JSON.stringify({ resumeText, role, company, history })
      )
    }, 300) // Debounce by 300ms
    
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [resumeText, role, company, history])

  // Memoize setters to prevent unnecessary re-renders
  const memoizedSetResumeText = useCallback((value) => {
    setResumeText(value)
  }, [])
  
  const memoizedSetRole = useCallback((value) => {
    setRole(value)
  }, [])
  
  const memoizedSetCompany = useCallback((value) => {
    setCompany(value)
  }, [])
  
  const memoizedSetHistory = useCallback((value) => {
    setHistory(value)
  }, [])

  const value = useMemo(
    () => ({
      resumeText,
      setResumeText: memoizedSetResumeText,
      role,
      setRole: memoizedSetRole,
      company,
      setCompany: memoizedSetCompany,
      history,
      setHistory: memoizedSetHistory
    }),
    [resumeText, role, company, history, memoizedSetResumeText, memoizedSetRole, memoizedSetCompany, memoizedSetHistory]
  )

  return <InterviewContext.Provider value={value}>{children}</InterviewContext.Provider>
}

export const useInterviewContext = () => {
  const ctx = useContext(InterviewContext)
  if (!ctx) throw new Error('useInterviewContext must be used within InterviewProvider')
  return ctx
}

