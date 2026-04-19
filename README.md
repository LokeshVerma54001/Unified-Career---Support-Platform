# Unified Career and Support Platform (UCSP)

A modern web platform for resume analysis, AI-powered interview practice, and support services.

## Features

- **Resume Analysis**: Upload your resume and get AI-powered personalized feedback with improvement suggestions
- **Interview Assistant**: Practice interviews with AI that asks dynamic questions based on your resume
- **Support**: Submit queries and get automated routing to the correct department

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd MajorProject
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables

Create a `.env` file in the root directory:

```env
# Required: At least one AI provider for question generation
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# Optional: For better Natural Language Understanding (ChatGPT)
# ChatGPT has superior NLU - better at understanding your answers and generating follow-ups
# If both are provided, ChatGPT will be used by default
VITE_OPENAI_API_KEY=your_openai_api_key_here

# Optional: AI Provider for questions ('openai' or 'gemini')
# Default: 'openai' if OpenAI key is available, else 'gemini'
VITE_AI_PROVIDER=openai

# Optional: For premium TTS (OpenAI) - much better voice quality
# Uses the same VITE_OPENAI_API_KEY above
# Leave empty to use free browser TTS
VITE_TTS_PROVIDER=browser
```

### Getting Your Gemini API Key

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey) or [MakerSuite](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the API key and add it to your `.env` file

**Note**: Gemini API has a generous free tier that should be sufficient for development and testing.

### Text-to-Speech (TTS) Options

The interview assistant supports two TTS providers:

#### 1. Browser TTS (Default - Free)
- **No setup required** - Works out of the box
- Uses your browser's built-in speech synthesis
- Quality varies by browser/OS
- **Pros**: Free, no API keys, works offline
- **Cons**: Limited voice quality, robotic sound

#### 2. OpenAI TTS (Premium - Free Tier Available) ⭐ RECOMMENDED
- **HD Quality** - Most human-like, natural voices
- **Free tier**: 4 million characters/month
- **Setup**:
  1. Get API key from [OpenAI Platform](https://platform.openai.com/api-keys)
  2. Add `VITE_OPENAI_API_KEY=your_key_here` to `.env`
  3. (Optional) Set `VITE_TTS_PROVIDER=openai` in `.env` (auto-detected if key exists)
- **Voice Options** (set `VITE_TTS_VOICE` in `.env`):
  - `nova` (default) - **MOST HUMAN-LIKE** ⭐ Bright, energetic, natural conversational tone
  - `alloy` - Balanced, natural, friendly (also very human-like)
  - `fable` - Warm, friendly, storytelling tone
  - `echo` - Clear, professional
  - `onyx` - Deep, authoritative
  - `shimmer` - Soft, gentle
- **Settings**: Uses `tts-1-hd` model with 0.95 speed for natural human pace
- **Pros**: Very natural voices, professional quality, human-like pace and pitch
- **Cons**: Requires API key, uses credits (but free tier is generous)

**Recommendation**: Use OpenAI TTS with `nova` voice for the most human-like interview experience. The free tier (4M chars/month) is more than enough for practice interviews.

### AI Provider for Questions (Natural Language Understanding)

The interview assistant supports two AI providers for generating questions:

#### 1. ChatGPT (OpenAI) - **RECOMMENDED** ⭐
- **Superior Natural Language Understanding** - Better at understanding your answers
- **Smarter Follow-ups** - Asks questions that show it truly understood what you said
- **Context Awareness** - References specific details you mentioned
- **Adaptive** - Adjusts to your communication style
- **Setup**: Just add `VITE_OPENAI_API_KEY` (same key used for TTS)
- **Model**: Uses `gpt-4o-mini` (fast, cost-effective, excellent NLU)

#### 2. Gemini (Google)
- **Free tier available**
- Good for basic question generation
- **Setup**: Add `VITE_GEMINI_API_KEY`

**Recommendation**: Use ChatGPT (OpenAI) for the best natural language understanding. It will better understand your answers and ask more relevant follow-up questions. The same OpenAI API key works for both TTS and question generation.

### Running the Application

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Building for Production

```bash
npm run build
```

## Tech Stack

- **React** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Google Gemini AI** - Resume analysis
- **Lucide React** - Icons

## Project Structure

```
src/
├── components/     # Reusable components
├── pages/         # Page components
├── services/      # API services
├── utils/         # Utility functions
└── index.css      # Global styles
```

## Features in Detail

### Resume Analysis
- Supports PDF and DOCX formats
- Extracts text from uploaded resumes
- Uses Gemini AI for comprehensive analysis
- Provides:
  - Overall score (0-100)
  - Strengths identification
  - Improvement suggestions
  - Personalized tips
  - ATS compatibility score

### Interview Assistant
- Camera and microphone integration
- Dynamic question generation
- Support for text and multiple-choice questions
- Real-time conversation history

### Support
- Query submission system
- Automated department routing
- FAQ section

## License

MIT
