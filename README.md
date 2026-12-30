# Muse · Groq MERN AI assistant

A full-stack conversational assistant built with MongoDB, Express, React, and Node.js. Groq requests run only on the server, so the API key never enters the browser bundle.

## Features

- Groq Chat Completions API integration with a configurable model
- MongoDB-backed conversations and message history
- Context-aware replies using the latest conversation turns
- New, reopen, and delete conversations
- Optimistic user messages, loading animation, and readable API errors
- Responsive React chat UI and server health endpoint

## Requirements

- Node.js 24
- MongoDB running locally or an Atlas connection string
- A Groq API key

## Run locally

1. Copy `server/.env.example` to `server/.env` and set `GROQ_API_KEY` and `MONGODB_URI`.
2. Install dependencies from the project root with `npm run install:all`.
3. Start MongoDB if using the local default URI.
4. Run `npm run dev` from the project root.
5. Open `http://localhost:5173`.

The Express API runs on `http://localhost:5000`. The Vite development server proxies `/api` requests to it.

## Deploy to Render

The root `render.yaml` deploys the React build and Express API as one Render web service. Push the repository to GitHub, then create a Blueprint in Render and select that repository. During Blueprint setup, provide `MONGODB_URI` and `GROQ_API_KEY` when prompted. Render builds the client and starts Express, which serves both the API and the built React app.

For MongoDB Atlas, create a database user and database, then use its connection string for `MONGODB_URI`. Configure Atlas network access to allow the Render service to connect. Keep the Groq key in Render's environment settings and never commit it to the repository.

The Blueprint uses Render's Free web service plan. Free services can spin down after inactivity, so the first request after a quiet period may take longer. A paid plan avoids that limitation.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | none | Server-side Groq key, required for replies |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Groq model identifier |
| `MONGODB_URI` | none | MongoDB connection string |
| `PORT` | `5000` | Express port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origins, comma-separated |
| `MAX_CONTEXT_MESSAGES` | `20` | Most recent messages sent to Groq, max 50 |

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API and database status |
| `GET` | `/api/conversations` | List recent conversations |
| `POST` | `/api/conversations` | Create a conversation |
| `GET` | `/api/conversations/:id` | Read conversation and messages |
| `POST` | `/api/conversations/:id/messages` | Save a user prompt and generate a reply |
| `DELETE` | `/api/conversations/:id` | Delete a conversation |

Message request body: `{ "content": "Your prompt" }`. The message endpoint returns `{ "conversation": { ... }, "reply": "..." }`.

## Notes

- Never put the Groq key in a `VITE_*` variable or commit `server/.env`.
- The starter has no user authentication. Add authentication and per-user ownership before exposing it publicly.
- User messages are saved before the Groq call. If the provider fails, the user prompt remains in history and can be retried by sending a follow-up.
