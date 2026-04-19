# Ollama / LLaMA 3.2 Setup for Resume Analysis

Use **local LLaMA 3.2** (free) for resume analysis instead of cloud APIs.

## 1. Install Ollama

- **Windows/Mac/Linux**: [ollama.ai](https://ollama.ai)
- Run the installer

## 2. Pull LLaMA 3.2

```bash
ollama run llama3.2
```

This downloads the model (first run may take a few minutes).

## 3. Enable in Your Project

Add to your `.env` file:

```
VITE_USE_OLLAMA_RESUME=true
```

Restart the dev server (`npm run dev`).

## 4. Use Resume Analysis

Resume analysis will try **Ollama (LLaMA 3.2)** first.  
If Ollama is not running or fails, it falls back to Gemini → OpenAI → Groq.

## To Remove Later

1. Delete `src/services/ollamaResumeService.js`
2. In `src/services/resumeAnalysisService.js`, remove:
   - The import: `import { analyzeWithOllama } from './ollamaResumeService'`
   - The `useOllamaForResume` variable
   - The entire `if (useOllamaForResume) { ... }` block
3. Remove `VITE_USE_OLLAMA_RESUME` from `.env`
