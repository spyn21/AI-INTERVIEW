# AI Interviewer

A full-stack AI interview experience for practicing technical interviews with an AI-engineer-focused twist. The app collects a GitHub profile, starts a voice-based interview flow, and produces feedback around retrieval, prompt design, and AI-system evaluation.

## Features

- GitHub-based interview kickoff
- Voice-style interview experience
- AI-engineer-oriented feedback and analysis
- Resume-aware interview questions using OpenAI embeddings and PostgreSQL pgvector
- RAG-inspired knowledge explorer for AI topics such as retrieval, prompt evaluation, and observability
- Modern frontend UI with a backend API

## Tech stack

- Frontend: React, TypeScript, Tailwind, shadcn-style UI components
- Backend: Express, Prisma, PostgreSQL-ready schema
- Runtime: Bun
- AI: Google Gemini integration for evaluation

## Screenshot

![AI Interviewer app preview](docs/app-screenshot.svg)

## Demo checklist

- Verify `bun` is installed and `bun --version` works.
- Ensure `apps/backend/.env` contains `DATABASE_URL`, `OPENAI_KEY`, and optionally `GEMINI_API_KEY`.
- Run `bun install` from the repo root.
- Start the app with `bun run demo`.
- Open the frontend at `http://localhost:3000`.
- If the app fails to load, check the backend on `http://localhost:3001` and confirm the required keys are configured.

## Prerequisites

- Node.js 18+
- Bun 1.3+
- A PostgreSQL database with the pgvector extension (for semantic resume retrieval)
- A Gemini API key if you want full AI-generated evaluation feedback

## Quick start

1. Clone the repository
   ```bash
   git clone <your-repo-url>
   cd "AI Interview"
   ```

2. Install dependencies
   ```bash
   bun install
   ```

3. Apply database migrations and generate the Prisma client
   ```bash
   cd apps/backend
   bunx prisma migrate deploy --schema prisma/schema.prisma
   bunx prisma generate --schema prisma/schema.prisma
   cd ../..
   ```

4. Set environment variables
   Create a `.env` file in the backend folder with:
   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/ai_interview
   GEMINI_API_KEY=your_gemini_api_key
   OPENAI_KEY=your_openai_api_key
   ```

   If both `GEMINI_API_KEY` and `OPENAI_KEY` are not set, AI-powered evaluation is disabled and the app will still start with a fallback message.

5. Start both services with the demo script
   ```bash
   bun run demo
   ```

6. Open the app
   - Frontend: http://localhost:3000
   - Backend: http://localhost:3001

## API overview

- `POST /api/v1/pre-interview` – start an interview session
- `POST /api/v1/session/:interviewId` – initialize the interview session
- `POST /api/v1/session/user/response/:interviewId` – save a user transcript message
- `GET /api/v1/result/:interviewId` – fetch interview feedback and transcript
- `GET /api/v1/knowledge` – search AI-engineering concepts such as RAG and prompt evaluation

## Notes

- The current app is configured to run without a Gemini key, but AI-generated evaluation will be disabled until a valid key is supplied.
- The frontend expects the backend on `http://localhost:3001`.
- If port 3001 is already occupied, stop the conflicting process and retry.

## Troubleshooting

- If Prisma complains about a missing generated client, run:
  ```bash
  cd apps/backend
  bunx prisma migrate deploy --schema prisma/schema.prisma
   bunx prisma generate --schema prisma/schema.prisma
  ```

- If the backend cannot start because port 3001 is in use, stop the process using that port and start again.

- If Bun is not installed, install it from https://bun.sh.