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
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

### Getting Your Gemini API Key

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey) or [MakerSuite](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the API key and add it to your `.env` file

**Note**: Gemini API has a generous free tier that should be sufficient for development and testing.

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
