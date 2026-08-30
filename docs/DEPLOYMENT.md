# Deployment checklist

## MongoDB Atlas
- Create production database/cluster
- Create an application database user
- Restrict network access appropriately
- Set `MONGO_URI` in backend host

## Backend
- `NODE_ENV=production`
- `FRONTEND_URL=https://your-frontend-domain`
- Strong random `JWT_SECRET`
- Rotated Gemini API key in server environment only
- `GEMINI_MODEL=gemini-3.6-flash`
- Verify `/health` returns `{ok:true}`

## Frontend
- `NEXT_PUBLIC_API_URL=https://your-backend-domain/api`
- `NEXT_PUBLIC_SOCKET_URL=https://your-backend-domain`
- Build and deploy to Vercel

## Post-deploy tests
- customer registration
- staff login
- ticket creation and AI triage
- message realtime sync
- status realtime sync
- resolve/reopen
- customer ownership isolation
- agent assignment authorization
- admin agent creation
