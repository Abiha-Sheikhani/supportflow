# SupportFlow

AI-assisted customer support operations platform built as a modular monolith for real-world use: customer intake, AI triage, human review, agent assignment, realtime conversations, resolution workflows, and supervisor controls.

## What is included
- Customer self-registration and protected customer workspace
- Private agent and admin accounts (no public staff signup)
- MongoDB Atlas persistence
- Gemini AI triage with structured output validation and manual fallback
- Category, priority and summary suggestions with human approval
- Automatic agent assignment by department with fallback coverage
- Realtime ticket messages and status updates with Socket.IO
- Resolution-note enforcement and reopen workflow
- Agent queue, search, filters and live statistics
- Admin supervisor console with agent provisioning/activation
- Secure HTTP-only session cookie, role authorization, Helmet, CORS and rate limiting
- Postman collection and API documentation
- Docker Compose is included only as an optional local database alternative; MongoDB Atlas is the recommended setup for this project.

## Roles
### Customer
Customers can create accounts publicly, submit tickets, view only their own tickets, and communicate with support staff.

### Agent
Agents are staff accounts. They should **not** be created through public signup. The seeded environment contains two agents, and administrators can provision more from the Admin workspace.

### Administrator
Administrators can view the complete ticket workspace and manage active agent accounts.

## Seed credentials
Run `npm run seed` from the repository root. This resets development data and creates:

| Role | Email | Password |
|---|---|---|
| Admin | admin@supportflow.local | Admin123! |
| Customer | customer@supportflow.local | Customer123! |
| Agent | agent@supportflow.local | Agent123! |
| Agent | agent2@supportflow.local | Agent123! |

Change all passwords before production use.

## Local setup
1. Install Node.js 20.9+.
2. Create `backend/.env` from `backend/.env.example`.
3. Put your MongoDB Atlas URI in `MONGO_URI`.
4. Put your rotated Gemini API key in `GEMINI_API_KEY`. Keep this key server-side only.
5. Create `frontend/.env.local` from `frontend/.env.local.example`.
6. Install dependencies from the repository root with `npm install`.
7. Seed development data with `npm run seed`.
8. Run the full app with `npm run dev`.

## Gemini
The backend uses the official `@google/genai` SDK and the Interactions API. The project is configured for `gemini-3.6-flash` by default. Keep AI use intentionally lightweight: one triage call on ticket creation, stored results, and an explicit retry path for failures.

The application is designed to continue manually when AI is unavailable, times out, or reaches a usage limit.

## Environment variables
### Backend
```env
PORT=4000
NODE_ENV=development
MONGO_URI=mongodb+srv://.../supportflow
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000
GEMINI_API_KEY=your-server-side-key
GEMINI_MODEL=gemini-3.6-flash
COOKIE_NAME=supportflow_token
```

### Frontend
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
```

## Production deployment
- Frontend: Vercel
- Backend: Render/Railway/another Node-compatible service
- Database: MongoDB Atlas
- AI: Gemini API via backend only

Set the frontend build environment variable to the production API URL and the backend variables to the production frontend origin, Atlas URI, JWT secret, Gemini key and model. The backend exposes `/health` for health checks. A sample `render.yaml` is included.

## API
See `docs/API.md` and import `postman/SupportFlow.postman_collection.json` into Postman.

## Architecture
```text
Browser
  |
  +--> Next.js frontend
  |      |
  |      +--> REST API -----------+
  |      +--> Socket.IO ----------|----> Express backend
  |                               |         |
  |                               |         +--> MongoDB Atlas
  |                               |         +--> Gemini API
  |                               |
  +<------------------------------+
```

## Security notes
- Do not commit `.env` or `.env.local`.
- Never expose `GEMINI_API_KEY` in frontend code.
- Rotate any API key that has been pasted into chat, source control, screenshots or browser code.
- Public registration always creates `customer` accounts. Staff roles are provisioned internally.
