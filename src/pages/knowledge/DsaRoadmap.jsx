import { useEffect, useState } from "react"
import { getDsaRoadmap } from "../../services/dsaRoadmapService"
import { ChevronDown, ChevronUp } from "lucide-react"

export default function DsaRoadmap() {

  const [roadmap, setRoadmap] = useState(null)
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState({})
  const [openTopics, setOpenTopics] = useState({})

  /* ---------------- LOAD ROADMAP ---------------- */

  useEffect(() => {
    async function load() {
      try {
        const data = await getDsaRoadmap()
        setRoadmap(data)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  /* ---------------- SAFE DATA ---------------- */

  if (loading) {
    return <div className="p-20 text-center">Loading Roadmap...</div>
  }

  if (!roadmap?.weeks?.length) {
    return <div className="p-20 text-center">Failed to load roadmap</div>
  }

  const allProblems =
    roadmap.weeks.flatMap(w =>
      (w.topics || []).flatMap(t =>
        (t.problems || []).filter(p => p && p.title)
      )
    )

  const completedCount =
    allProblems.filter(p => p?.title && progress[p.title]).length

  const percent =
    allProblems.length === 0
      ? 0
      : Math.round((completedCount / allProblems.length) * 100)

  /* ---------------- HANDLERS ---------------- */

  const toggleProblem = (title) => {
    setProgress(prev => ({
      ...prev,
      [title]: !prev[title]
    }))
  }

  const toggleTopic = (key) => {
    setOpenTopics(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  /* ---------------- UI ---------------- */

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-12">

      <div className="max-w-5xl mx-auto">

        {/* HEADER */}
        <h1 className="text-4xl font-bold text-center mb-3">
          📘 DSA Roadmap (8 Weeks)
        </h1>

        <p className="text-center text-gray-500 mb-6">
          Track your progress and master DSA step by step
        </p>

        {/* PROGRESS BAR */}
        <div className="bg-white rounded-xl p-4 shadow mb-10">

          <div className="flex justify-between mb-2">
            <span>Progress</span>
            <span>{percent}%</span>
          </div>

          <div className="w-full bg-gray-200 h-3 rounded-full">
            <div
              style={{ width: `${percent}%` }}
              className="h-3 rounded-full bg-blue-600 transition-all"
            />
          </div>

        </div>

        {/* WEEKS */}
        <div className="space-y-8">

          {roadmap.weeks.map((week, wi) => (

            <div key={wi} className="bg-white rounded-xl p-6 shadow">

              <h2 className="text-2xl font-semibold mb-4">
                {week.week}
              </h2>

              {/* TOPICS */}
              <div className="space-y-4">

                {(week.topics || []).map((topic, ti) => {

                  const problems =
                    (topic.problems || []).filter(p => p && p.title)

                  const topicDone =
                    problems.length > 0 &&
                    problems.every(p => progress[p.title])

                  const topicKey = `${wi}-${ti}`

                  return (
                    <div key={ti} className="border rounded-lg">

                      {/* TOPIC HEADER */}
                      <div
                        className="flex justify-between items-center p-4 cursor-pointer hover:bg-gray-50"
                        onClick={() => toggleTopic(topicKey)}
                      >

                        <div
                          className={`font-medium ${
                            topicDone ? "line-through text-green-600" : ""
                          }`}
                        >
                          {topic.title}
                        </div>

                        {openTopics[topicKey]
                          ? <ChevronUp size={18}/>
                          : <ChevronDown size={18}/>
                        }

                      </div>

                      {/* PROBLEMS */}
                      {openTopics[topicKey] && (

                        <div className="p-4 border-t space-y-2">

                          {problems.map((p, pi) => (

                            <label
                              key={pi}
                              className="flex items-center gap-3 text-sm cursor-pointer"
                            >

                              <input
                                type="checkbox"
                                checked={!!progress[p.title]}
                                onChange={() => toggleProblem(p.title)}
                              />

                              <a
                                href={p.link}
                                target="_blank"
                                rel="noreferrer"
                                className={`hover:underline ${
                                  progress[p.title]
                                    ? "line-through text-gray-400"
                                    : "text-blue-600"
                                }`}
                              >
                                {p.title}
                              </a>

                            </label>

                          ))}

                        </div>
                      )}

                    </div>
                  )
                })}

              </div>

            </div>
          ))}

        </div>

      </div>

    </div>
  )
}
