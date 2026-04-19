import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'

import Layout from './components/Layout'
import ErrorBoundary from './components/ErrorBoundary'

import Home from './pages/Home'
import ResumeAnalysis from './pages/ResumeAnalysis'
import InterviewAssistant from './pages/InterviewAssistant'
import Support from './pages/Support'
import About from './pages/About'
import Login from './pages/Login'
import Signup from './pages/Signup'

import { InterviewProvider } from './context/InterviewContext'
import { AuthProvider } from './context/AuthContext'

/* ===============================
   KNOWLEDGE BASE PAGES
================================ */
import DsaRoadmap from './pages/knowledge/DsaRoadmap'
import InterviewTips from './pages/knowledge/InterviewTips'
import PlacementGuide from './pages/knowledge/PlacementGuide'
import ProjectIdeas from './pages/knowledge/ProjectIdeas'
import ResumeTips from './pages/knowledge/ResumeTips'

/* ===============================
   SCROLL TO TOP
================================ */
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  }, [pathname])

  return null
}

/* ===============================
   APP CONTENT
================================ */
function AppContent() {
  const { pathname } = useLocation()
  const isAuthPage = pathname === '/login' || pathname === '/signup'

  return (
    <>
      <ScrollToTop />

      {isAuthPage ? (
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Routes>
      ) : (
        <Layout>
          <Routes>

            {/* MAIN PAGES */}
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/resume-analysis" element={<ResumeAnalysis />} />
            <Route path="/interview-assistant" element={<InterviewAssistant />} />
            <Route path="/support" element={<Support />} />

            {/* SUPPORT → KNOWLEDGE BASE */}
            <Route path="/support/dsa" element={<DsaRoadmap />} />
            <Route path="/support/interview" element={<InterviewTips />} />
            <Route path="/support/placement" element={<PlacementGuide />} />
            <Route path="/support/projects" element={<ProjectIdeas />} />
            <Route path="/support/resume" element={<ResumeTips />} />

          </Routes>
        </Layout>
      )}
    </>
  )
}

/* ===============================
   ROOT APP
================================ */
function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <InterviewProvider>
          <Router
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true
            }}
          >
            <AppContent />
          </Router>
        </InterviewProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
