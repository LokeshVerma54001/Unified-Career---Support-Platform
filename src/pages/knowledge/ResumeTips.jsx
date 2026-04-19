import { useEffect, useState } from "react"
import { FileText, CheckCircle, AlertCircle, Sparkles } from "lucide-react"

const ResumeTips = () => {

  const [analysis, setAnalysis] = useState(null)

  /* ---------------- LOAD FROM STORAGE ---------------- */

  useEffect(() => {
    const saved = localStorage.getItem("resumeAIResult")
    if (saved) {
      setAnalysis(JSON.parse(saved))
    }
  }, [])

  /* ---------------- EMPTY STATE ---------------- */

  if (!analysis) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center p-10">

        <FileText size={60} className="text-gray-300 mb-4" />

        <h2 className="text-2xl font-bold mb-2">
          No Resume Analysis Found
        </h2>

        <p className="text-gray-500">
          Please analyze your resume first to see personalized tips.
        </p>

      </div>
    )
  }

  /* ---------------- UI ---------------- */

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-12">

      <div className="max-w-5xl mx-auto space-y-8">

        {/* HEADER */}
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-2">
            📄 Resume Tips Dashboard
          </h1>
          <p className="text-gray-500">
            Personalized feedback based on your resume
          </p>
        </div>

        {/* SCORE */}
        <div className="bg-white p-6 rounded-xl shadow flex justify-between items-center">

          <div>
            <h2 className="text-lg font-semibold">Overall Score</h2>
            <p className="text-gray-500">Resume quality rating</p>
          </div>

          <div className="text-4xl font-bold text-blue-600">
            {analysis.overallScore}/100
          </div>

        </div>

        {/* STRENGTHS */}
        <div className="bg-white p-6 rounded-xl shadow">

          <h2 className="text-xl font-semibold text-green-700 flex items-center gap-2 mb-4">
            <CheckCircle /> Strengths
          </h2>

          <ul className="space-y-2">
            {analysis.strengths.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle size={18} className="text-green-500"/>
                <span>{item}</span>
              </li>
            ))}
          </ul>

        </div>

        {/* IMPROVEMENTS */}
        <div className="bg-white p-6 rounded-xl shadow">

          <h2 className="text-xl font-semibold text-orange-700 flex items-center gap-2 mb-4">
            <AlertCircle /> Areas For Improvement
          </h2>

          <ul className="space-y-2">
            {analysis.improvements.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <AlertCircle size={18} className="text-orange-500"/>
                <span>{item}</span>
              </li>
            ))}
          </ul>

        </div>

        {/* PERSONALIZED TIPS */}
        <div className="bg-white p-6 rounded-xl shadow">

          <h2 className="text-xl font-semibold text-purple-700 flex items-center gap-2 mb-4">
            <Sparkles /> Personalized Tips
          </h2>

          <ul className="space-y-2">
            {analysis.personalizedTips.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <Sparkles size={18} className="text-purple-500"/>
                <span>{item}</span>
              </li>
            ))}
          </ul>

        </div>

        {/* ATS COMPATIBILITY */}
        <div className="bg-white p-6 rounded-xl shadow">

          <h2 className="text-xl font-semibold mb-4">
            ATS Compatibility — {analysis.atsCompatibility.score}/100
          </h2>

          {analysis.atsCompatibility.issues.length === 0 ? (
            <p className="text-green-600">
              ✅ No major ATS issues found
            </p>
          ) : (
            <ul className="space-y-2">
              {analysis.atsCompatibility.issues.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-orange-500">•</span>
                  {item}
                </li>
              ))}
            </ul>
          )}

        </div>

      </div>

    </div>
  )
}

export default ResumeTips
