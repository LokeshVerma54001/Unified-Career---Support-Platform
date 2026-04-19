import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import {
  Send,
  CheckCircle,
  Clock,
  AlertCircle,
  HelpCircle,
  Bot,
  ArrowUpRight,
  Loader,
  Sparkles,
  X
} from "lucide-react"
import { useAuth } from "../context/AuthContext.jsx"
import { useNavigate } from "react-router-dom"

import { getAISupport, escalateTicket } from "../services/supportService"

export default function Support() {

  /* ---------------- STATE ---------------- */

  const [query, setQuery] = useState("")
  const [aiResponse, setAiResponse] = useState(null)
  const [aiProvider, setAiProvider] = useState(null)
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [escalating, setEscalating] = useState(false)
  const [error, setError] = useState(null)

  /* ---------------- LOAD SAVED TICKETS ---------------- */

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("supportTickets") || "[]")
    setTickets(saved)
  }, [])

  useEffect(() => {
    localStorage.setItem("supportTickets", JSON.stringify(tickets))
  }, [tickets])

  /* ---------------- ASK AI ---------------- */

  const handleAskAI = async () => {
    if (!query.trim()) {
      setError("Please enter your question")
      return
    }

    setLoading(true)
    setError(null)
    setAiResponse(null)

    try {
      const { answer, provider } = await getAISupport(query)
      setAiResponse(answer)
      setAiProvider(provider)
    } catch (err) {
      setError("AI failed to respond")
    } finally {
      setLoading(false)
    }
  }

  /* ---------------- ESCALATE ---------------- */

  const escalateToTicket = async () => {
    setEscalating(true)

    const ticket = {
      id: "T-" + Date.now(),
      question: query,
      aiResponse,
      status: "pending",
      category: detectCategory(query),
      createdAt: new Date().toISOString()
    }

    try {
      await escalateTicket(ticket)
      ticket.sentToBackend = true
    } catch {
      ticket.sentToBackend = false
    }

    setTickets(prev => [ticket, ...prev])
    setQuery("")
    setAiResponse(null)
    setEscalating(false)
  }

  /* ---------------- HELPERS ---------------- */

  const detectCategory = (text) => {
    const t = text.toLowerCase()
    if (t.includes("array") || t.includes("dsa")) return "DSA"
    if (t.includes("resume")) return "Resume"
    if (t.includes("interview")) return "Interview"
    if (t.includes("project")) return "Project"
    if (t.includes("placement") || t.includes("job")) return "Placement"
    return "General"
  }

  const statusIcon = (status) => {
    if (status === "pending") return <Clock size={18} className="text-yellow-500"/>
    if (status === "resolved") return <CheckCircle size={18} className="text-green-500"/>
    return <AlertCircle size={18}/>
  }

  const providerBadge = () => {
    if (!aiProvider) return null
    return (
      <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
        {aiProvider}
      </span>
    )
  }

  /* ---------------- UI ---------------- */

  const { user } = useAuth()
    const navigate = useNavigate()
  
    useEffect(() => {
      if (!user) {
        navigate("/login")
      }
    }, [user, loading])
  
    // if (loading) return <p>Loading...</p>

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12">

      <div className="max-w-6xl mx-auto">

        {/* HEADER */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <HelpCircle size={28} className="text-white"/>
          </div>
          <h1 className="text-4xl font-bold">AI Career Support</h1>
          <p className="text-gray-500">Ask AI → Escalate → Track Tickets</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* LEFT SIDE */}
          <div className="lg:col-span-2 space-y-8">

            {/* ASK AI */}
            <div className="bg-white p-6 rounded-xl shadow">

              <h2 className="flex items-center gap-2 font-semibold mb-3">
                <Bot size={18}/> Ask AI
              </h2>

              <textarea
                className="w-full border rounded-lg p-4 h-28"
                placeholder="Example: I am weak in arrays"
                value={query}
                onChange={(e)=>setQuery(e.target.value)}
              />

              <div className="flex justify-end mt-3">
                <button
                  onClick={handleAskAI}
                  disabled={loading}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg flex items-center gap-2"
                >
                  {loading ? <Loader className="animate-spin" size={16}/> : <Send size={16}/>}
                  Ask AI
                </button>
              </div>

              {error && (
                <div className="mt-3 text-red-600 text-sm flex items-center gap-2">
                  <AlertCircle size={16}/> {error}
                </div>
              )}

            </div>

            {/* AI RESPONSE */}
            {aiResponse && (
              <div className="bg-blue-50 border border-blue-200 p-6 rounded-xl">

                <div className="flex justify-between items-center mb-2">
                  <p className="font-semibold flex items-center gap-2">
                    <Sparkles size={16}/> AI Suggestion
                  </p>
                  {providerBadge()}
                </div>

                <p className="text-gray-700 whitespace-pre-line">{aiResponse}</p>

                <button
                  onClick={escalateToTicket}
                  disabled={escalating}
                  className="mt-4 text-blue-600 flex items-center gap-1"
                >
                  {escalating ? "Escalating..." : "Need mentor help?"}
                  <ArrowUpRight size={14}/>
                </button>

              </div>
            )}

            {/* TICKETS */}
            <div className="bg-white p-6 rounded-xl shadow">

              <h2 className="font-semibold mb-4">
                My Tickets ({tickets.length})
              </h2>

              {tickets.length === 0 && (
                <p className="text-gray-500 text-center">No tickets yet</p>
              )}

              <div className="space-y-4">

                {tickets.map(t => (
                  <div key={t.id} className="border rounded-lg p-4">

                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        {statusIcon(t.status)}
                        <span className="capitalize">{t.status}</span>
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                          {t.category}
                        </span>
                      </div>

                      <span className="text-xs text-gray-400">
                        {new Date(t.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <p className="font-medium">Q: {t.question}</p>

                    <p className="text-sm text-gray-600 mt-1">
                      AI: {t.aiResponse}
                    </p>

                  </div>
                ))}

              </div>

            </div>

          </div>

          {/* RIGHT SIDE */}
          <div className="space-y-8">

            {/* KNOWLEDGE BASE */}
            <div className="bg-white p-6 rounded-xl shadow">

              <h2 className="font-semibold mb-4">
                Knowledge Base
              </h2>

              <div className="space-y-3">

                <Link to="/support/dsa" className="block border p-3 rounded hover:bg-blue-50">
                  🗺️ DSA Roadmap
                </Link>

                <Link to="/support/resume" className="block border p-3 rounded hover:bg-green-50">
                  📄 Resume Tips
                </Link>

                <Link to="/support/interview" className="block border p-3 rounded hover:bg-purple-50">
                  🎤 Interview Tips
                </Link>

                <Link to="/support/projects" className="block border p-3 rounded hover:bg-orange-50">
                  💻 Project Ideas
                </Link>

                <Link to="/support/placement" className="block border p-3 rounded hover:bg-red-50">
                  🎯 Placement Guide
                </Link>

              </div>

            </div>

            {/* FAQ */}
            <div className="bg-white p-6 rounded-xl shadow">

              <h2 className="font-semibold mb-4">
                FAQ
              </h2>

              <div className="space-y-3 text-sm">

                <div>
                  <b>How does AI help?</b>
                  <p className="text-gray-600">AI gives instant guidance.</p>
                </div>

                <div>
                  <b>When to escalate?</b>
                  <p className="text-gray-600">If AI answer is not enough.</p>
                </div>

                <div>
                  <b>Can I track progress?</b>
                  <p className="text-gray-600">Yes, inside roadmaps.</p>
                </div>

              </div>

            </div>

          </div>

        </div>
      </div>
    </div>
  )
}
