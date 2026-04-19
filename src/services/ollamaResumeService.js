/* =========================================================
   OLLAMA / LLaMA LOCAL RESUME ANALYSIS SERVICE
   Uses local Ollama server (http://localhost:11434)
========================================================= */

const OLLAMA_URL = "http://localhost:11434"
const MODEL = "llama3.2"

/* =========================================================
   STRONG PROMPT (forces filled arrays)
========================================================= */

const RESUME_PROMPT = `
You are a professional resume reviewer.

Return ONLY valid JSON.
No markdown.
No explanation.
No text outside JSON.

Every array MUST contain at least 3 items.
All feedback must be meaningful and specific.

{
  "overallScore": number (0-100),
  "strengths": ["...","...","..."],
  "improvements": ["...","...","..."],
  "personalizedTips": ["...","...","..."],
  "atsCompatibility": {
    "score": number (0-100),
    "issues": ["...","...","..."]
  }
}

Resume:
`

/* =========================================================
   CHECK IF OLLAMA IS RUNNING
========================================================= */

export const isOllamaAvailable = async () => {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`)
    return res.ok
  } catch {
    return false
  }
}

/* =========================================================
   CLEAN JSON SAFELY
========================================================= */

const extractJson = (text) => {
  const first = text.indexOf("{")
  const last = text.lastIndexOf("}")
  if (first === -1 || last === -1) {
    throw new Error("No JSON found in Ollama response")
  }
  return text.slice(first, last + 1)
}

/* =========================================================
   MAIN ANALYSIS FUNCTION
========================================================= */

export const analyzeWithOllama = async (resumeText) => {
  console.log("🦙 Using Ollama (Local LLaMA)")

  const res = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      prompt: RESUME_PROMPT + resumeText,
      stream: false,
      options: {
        temperature: 0.3,
        num_predict: 1200
      }
    })
  })

  if (!res.ok) {
    throw new Error(`Ollama HTTP Error ${res.status}`)
  }

  const data = await res.json()

  let text = (data.response || "").trim()

  // Remove markdown if any
  if (text.startsWith("```")) {
    text = text.replace(/```json|```/g, "").trim()
  }

  const jsonText = extractJson(text)
  const parsed = JSON.parse(jsonText)

  console.log("✅ Ollama analysis success")

  return parsed
}
