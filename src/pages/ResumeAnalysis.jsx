import { useState, useEffect } from 'react'
import { Upload, FileText, Sparkles, CheckCircle, AlertCircle, Loader } from 'lucide-react'
import { extractResumeText } from '../utils/fileParser'
import { analyzeResumeWithAI } from '../services/resumeAnalysisService'
import { useAuth } from "../context/AuthContext.jsx"
import { useNavigate } from "react-router-dom"

const ResumeAnalysis = () => {

  const [file, setFile] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState(null)


  const { user, loading, token, backendUrl } = useAuth()

  /* ---------------- DRAG & DROP ---------------- */

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleFile = (selectedFile) => {
    if (
      selectedFile.type === 'application/pdf' ||
      selectedFile.type === 'application/msword' ||
      selectedFile.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      setFile(selectedFile)
      setAnalysisResult(null)
      setError(null)
    } else {
      alert('Please upload a PDF or Word document')
    }
  }

  /* ---------------- ANALYZE RESUME ---------------- */

  const analyzeResume = async () => {
    if (!file) return

    setIsAnalyzing(true)
    setError(null)
    setAnalysisResult(null)
    
    try {
      console.log('📄 Extracting text from resume...')
      const resumeText = await extractResumeText(file)
      
      if (!resumeText || resumeText.trim().length === 0) {
        throw new Error('Could not extract text from resume.')
      }

      /* ✅ NEW: SAVE TO DATABASE */
      try {
        await fetch(`${backendUrl}/api/user/resume`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            text: resumeText,
          }),
        })
        console.log("✅ Resume saved to DB")
      } catch (err) {
        console.error("❌ Failed to save resume:", err)
        // don't block analysis if this fails
      }

      console.log('🤖 Starting AI analysis...')
      const analysis = await analyzeResumeWithAI(resumeText)

      /* ✅ SAVE RESULT FOR RESUME TIPS PAGE */
      localStorage.setItem("resumeAIResult", JSON.stringify(analysis))

      setAnalysisResult(analysis)
      console.log('✅ Analysis complete!')
      
    } catch (err) {
      console.error(err)
      setError(err.message || 'Failed to analyze resume.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const removeFile = () => {
    setFile(null)
    setAnalysisResult(null)
    setError(null)
  }

  /* ---------------- UI ---------------- */
  
  const navigate = useNavigate()

    useEffect(() => {
      if (!loading && !user) {
        navigate("/login")
      }
    }, [user, loading])
  
    if (loading) return <p>Loading...</p>

  return (
    <div className="container mx-auto px-4 py-12">

      <div className="max-w-4xl mx-auto">

        {/* HEADER */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="text-white" size={32}/>
          </div>
          <h1 className="text-4xl font-bold mb-2">Resume Analysis</h1>
          <p className="text-gray-600">
            Upload your resume and get AI-powered feedback
          </p>
        </div>

        {/* UPLOAD SECTION */}
        <div className="bg-white p-8 rounded-xl shadow mb-8">

          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Upload size={22}/> Upload Resume
          </h2>

          {!file ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-10 text-center ${
                dragActive
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-300'
              }`}
            >
              <p className="mb-3">Drag & Drop your resume</p>

              <label className="bg-blue-600 text-white px-6 py-2 rounded cursor-pointer">
                Browse File
                <input
                  type="file"
                  hidden
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileInput}
                />
              </label>

            </div>
          ) : (
            <div className="border p-4 rounded-lg flex justify-between items-center">

              <div className="flex items-center gap-3">
                <FileText size={22}/>
                <div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-gray-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>

              <button
                onClick={removeFile}
                className="text-red-600"
              >
                Remove
              </button>

            </div>
          )}

          {file && (
            <button
              onClick={analyzeResume}
              disabled={isAnalyzing}
              className="mt-6 w-full bg-blue-600 text-white py-3 rounded-lg flex items-center justify-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <Loader className="animate-spin" size={18}/>
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles size={18}/>
                  Analyze Resume
                </>
              )}
            </button>
          )}

          {error && (
            <div className="mt-4 text-red-600 flex items-center gap-2">
              <AlertCircle size={18}/> {error}
            </div>
          )}

        </div>

        {/* RESULTS */}
        {analysisResult && (

          <div className="space-y-6">

            {/* SCORE */}
            <div className="bg-blue-50 p-6 rounded-xl">
              <h2 className="text-xl font-semibold mb-2">
                Overall Score
              </h2>
              <div className="text-4xl font-bold text-blue-700">
                {analysisResult.overallScore}/100
              </div>
            </div>

            {/* STRENGTHS */}
            <div className="bg-white p-6 rounded-xl shadow">
              <h3 className="font-semibold text-green-700 mb-3 flex items-center gap-2">
                <CheckCircle/> Strengths
              </h3>

              <ul className="space-y-2">
                {analysisResult.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle size={16} className="text-green-500"/>
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            {/* IMPROVEMENTS */}
            <div className="bg-white p-6 rounded-xl shadow">
              <h3 className="font-semibold text-orange-700 mb-3 flex items-center gap-2">
                <AlertCircle/> Improvements
              </h3>

              <ul className="space-y-2">
                {analysisResult.improvements.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertCircle size={16} className="text-orange-500"/>
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            {/* PERSONALIZED TIPS */}
            <div className="bg-purple-50 p-6 rounded-xl">
              <h3 className="font-semibold text-purple-700 mb-3 flex items-center gap-2">
                <Sparkles/> Personalized Tips
              </h3>

              <ul className="space-y-2">
                {analysisResult.personalizedTips.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Sparkles size={16} className="text-purple-500"/>
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            {/* ATS */}
            <div className="bg-white p-6 rounded-xl shadow">
              <h3 className="font-semibold mb-3">
                ATS Compatibility: {analysisResult.atsCompatibility.score}/100
              </h3>

              <ul className="space-y-2">
                {analysisResult.atsCompatibility.issues.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-orange-500">•</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>

          </div>
        )}

      </div>
    </div>
  )
}

export default ResumeAnalysis
