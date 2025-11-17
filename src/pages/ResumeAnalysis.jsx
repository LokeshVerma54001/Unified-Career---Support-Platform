import { useState } from 'react'
import { Upload, FileText, Sparkles, CheckCircle, AlertCircle, Loader } from 'lucide-react'
import { extractResumeText } from '../utils/fileParser'
import { analyzeResumeWithGemini } from '../services/geminiService'

const ResumeAnalysis = () => {
  const [file, setFile] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState(null)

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
    if (selectedFile.type === 'application/pdf' || selectedFile.type === 'application/msword' || 
        selectedFile.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      setFile(selectedFile)
      setAnalysisResult(null)
      setError(null)
    } else {
      alert('Please upload a PDF or Word document')
    }
  }

  const analyzeResume = async () => {
    if (!file) return

    setIsAnalyzing(true)
    setError(null)
    setAnalysisResult(null)
    
    try {
      // Step 1: Extract text from the resume file
      const resumeText = await extractResumeText(file)
      
      if (!resumeText || resumeText.trim().length === 0) {
        throw new Error('Could not extract text from the resume. Please ensure the file is not corrupted or password-protected.')
      }
      
      // Step 2: Analyze resume using Gemini AI
      const analysis = await analyzeResumeWithGemini(resumeText)
      
      setAnalysisResult(analysis)
    } catch (err) {
      console.error('Error analyzing resume:', err)
      setError(err.message || 'Failed to analyze resume. Please try again.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const removeFile = () => {
    setFile(null)
    setAnalysisResult(null)
    setError(null)
  }

  return (
    <div className="container mx-auto px-4 py-12 animate-fade-in">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12 animate-slide-up">
          <div className="inline-block mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-700 rounded-full flex items-center justify-center mx-auto shadow-lg animate-float">
              <FileText className="text-white" size={32} />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">Resume Analysis</h1>
          <p className="text-xl text-gray-600">
            Upload your resume and get AI-powered personalized feedback to improve your chances
          </p>
        </div>

        {/* Upload Section */}
        <div className="card mb-8 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <h2 className="text-2xl font-bold mb-6 flex items-center">
            <Upload className="mr-3 text-primary-600 animate-pulse-slow" size={28} />
            Upload Your Resume
          </h2>

          {!file ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300 ${
                dragActive
                  ? 'border-primary-500 bg-primary-50 scale-105 shadow-lg'
                  : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
              }`}
            >
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full flex items-center justify-center mb-4 shadow-lg animate-bounce-slow">
                  <Upload className="text-primary-600" size={40} />
                </div>
                <p className="text-lg font-semibold mb-2 text-gray-700">
                  Drag and drop your resume here
                </p>
                <p className="text-gray-500 mb-4">or</p>
                <label className="btn-primary cursor-pointer inline-block transform hover:scale-105">
                  Browse Files
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileInput}
                  />
                </label>
                <p className="text-sm text-gray-500 mt-4">
                  Supported formats: PDF, DOC, DOCX (Max 10MB)
                </p>
              </div>
            </div>
          ) : (
            <div className="border border-gray-200 rounded-lg p-6 bg-gradient-to-br from-gray-50 to-white shadow-md animate-slide-in-right">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-primary-100 to-primary-200 rounded-lg flex items-center justify-center shadow-md">
                    <FileText className="text-primary-600" size={24} />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <button
                  onClick={removeFile}
                  className="text-red-600 hover:text-red-700 font-semibold hover:scale-110 transition-transform"
                >
                  Remove
                </button>
              </div>
              <button
                onClick={analyzeResume}
                disabled={isAnalyzing}
                className="btn-primary w-full mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAnalyzing ? (
                  <span className="flex items-center justify-center">
                    <Loader className="animate-spin mr-2" size={20} />
                    Analyzing Resume with AI...
                  </span>
                ) : (
                  <span className="flex items-center justify-center">
                    <Sparkles className="mr-2 animate-pulse" size={20} />
                    Analyze Resume with AI
                  </span>
                )}
              </button>
              
              {/* Error Message */}
              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg animate-fade-in">
                  <div className="flex items-start">
                    <AlertCircle className="text-red-600 mr-2 flex-shrink-0 mt-0.5" size={20} />
                    <div>
                      <p className="text-red-800 font-semibold mb-1">Analysis Error</p>
                      <p className="text-red-700 text-sm">{error}</p>
                      {error.includes('API key') && (
                        <p className="text-red-600 text-xs mt-2">
                          Please add your Gemini API key to the .env file. See README for instructions.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Analysis Results */}
        {analysisResult && (
          <div className="space-y-6 animate-fade-in">
            {/* Overall Score */}
            <div className="card bg-gradient-to-br from-primary-50 to-primary-100 border-primary-200 animate-slide-up shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Overall Score</h2>
                <div className="text-5xl font-bold text-primary-700">
                  {analysisResult.overallScore}/100
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div
                  className="bg-primary-600 h-4 rounded-full transition-all duration-500"
                  style={{ width: `${analysisResult.overallScore}%` }}
                />
              </div>
            </div>

            {/* Strengths */}
            <div className="card">
              <h3 className="text-xl font-bold mb-4 flex items-center text-green-700">
                <CheckCircle className="mr-2" size={24} />
                Strengths
              </h3>
              <ul className="space-y-3">
                {analysisResult.strengths.map((strength, index) => (
                  <li key={index} className="flex items-start">
                    <CheckCircle className="text-green-500 mr-3 mt-1 flex-shrink-0" size={20} />
                    <span className="text-gray-700">{strength}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Areas for Improvement */}
            <div className="card">
              <h3 className="text-xl font-bold mb-4 flex items-center text-orange-700">
                <AlertCircle className="mr-2" size={24} />
                Areas for Improvement
              </h3>
              <ul className="space-y-3">
                {analysisResult.improvements.map((improvement, index) => (
                  <li key={index} className="flex items-start">
                    <AlertCircle className="text-orange-500 mr-3 mt-1 flex-shrink-0" size={20} />
                    <span className="text-gray-700">{improvement}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Personalized Tips */}
            <div className="card bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <h3 className="text-xl font-bold mb-4 flex items-center text-purple-700">
                <Sparkles className="mr-2" size={24} />
                Personalized AI Feedback
              </h3>
              <ul className="space-y-3">
                {analysisResult.personalizedTips.map((tip, index) => (
                  <li key={index} className="flex items-start">
                    <Sparkles className="text-purple-500 mr-3 mt-1 flex-shrink-0" size={20} />
                    <span className="text-gray-700">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* ATS Compatibility */}
            <div className="card">
              <h3 className="text-xl font-bold mb-4">ATS Compatibility</h3>
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-700">Compatibility Score</span>
                  <span className="font-bold text-gray-800">
                    {analysisResult.atsCompatibility.score}/100
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-green-500 h-4 rounded-full transition-all duration-500"
                    style={{ width: `${analysisResult.atsCompatibility.score}%` }}
                  />
                </div>
              </div>
              {analysisResult.atsCompatibility.issues.length > 0 && (
                <div>
                  <p className="font-semibold text-gray-700 mb-2">Issues to Address:</p>
                  <ul className="space-y-2">
                    {analysisResult.atsCompatibility.issues.map((issue, index) => (
                      <li key={index} className="text-gray-600 flex items-start">
                        <span className="text-orange-500 mr-2">•</span>
                        {issue}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button className="btn-primary flex-1">
                Download Report
              </button>
              <button
                onClick={() => {
                  setFile(null)
                  setAnalysisResult(null)
                }}
                className="btn-secondary flex-1"
              >
                Analyze Another Resume
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ResumeAnalysis

