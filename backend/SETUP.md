# Backend Setup Instructions

## Quick Start

1. **Create a `.env` file** in the `backend` directory:
   ```bash
   cd backend
   cp .env.example .env
   ```

2. **Add your OpenAI API Key**:
   - Open `backend/.env`
   - Replace `your_openai_api_key_here` with your actual OpenAI API key
   - Get your API key from: https://platform.openai.com/api-keys

3. **Optional: Configure MongoDB** (if you want to use database features):
   - Set `MONGODB_URI` to your MongoDB connection string
   - Example: `mongodb://localhost:27017` or your MongoDB Atlas connection string

4. **Start the backend server**:
   ```bash
   npm start
   # or
   node server.js
   ```

## Environment Variables

### Required
- `OPENAI_API_KEY` - Your OpenAI API key for ChatGPT integration

### Optional
- `MONGODB_URI` - MongoDB connection string (for user sessions and interview history)
- `MONGODB_DB` - MongoDB database name (defaults to 'ucsp')
- `PORT` - Server port (defaults to 4000)

## Getting Your OpenAI API Key

1. Go to https://platform.openai.com/
2. Sign up or log in
3. Navigate to API Keys: https://platform.openai.com/api-keys
4. Click "Create new secret key"
5. Copy the key and paste it into your `.env` file

**Important**: Never commit your `.env` file to git! It's already in `.gitignore`.

## Troubleshooting

- **500 Error on `/api/interview/chat`**: Make sure `OPENAI_API_KEY` is set in `backend/.env`
- **MongoDB warnings**: These are normal if you're not using MongoDB features
- **CORS errors**: Make sure your frontend is running on `http://localhost:3000` (or update CORS settings in `server.js`)
