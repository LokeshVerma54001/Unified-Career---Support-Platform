Backend scaffold (stub)
======================

This frontend still calls Gemini directly from the browser. For production, add a small Node/Express gateway to hide keys and enable streaming.

Suggested routes
----------------
- `WS /interview` – stream next questions. Request: { resumeSummary, role, history, lastAnswer, proctorFlags }. Response: streamed tokens for the next question JSON.
- `POST /voice/stt` – accept audio (webm/wav) → transcript (Whisper/Deepgram/Gemini Audio).
- `POST /voice/tts` – proxy to Murf (keeps Murf API key server-side), return audio URL/base64.
- `POST /proctor/event` – log proctor signals (camera off, tab blur, inactivity).

Tech quickstart
---------------
1) `npm init -y && npm i express ws cors dotenv node-fetch`
2) Load `.env` with your API keys (GEMINI_API_KEY, MURF_API_KEY, etc.)
3) In the WS handler, forward payloads to Gemini (REST) and stream tokens back.
4) Serve audio uploads for STT and return transcripts; call Murf for TTS.

Security notes
--------------
- Keep all API keys on the server; do not expose to the client.
- Add CORS limits, auth (JWT/session), and rate limiting before shipping.

