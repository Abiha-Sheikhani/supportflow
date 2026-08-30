# SupportFlow Frontend

Deploy this Next.js app to Vercel with the project root set to `frontend/` (or use the repository root with the workspace-aware build commands).

Required environment variables:

```env
NEXT_PUBLIC_API_URL=https://YOUR-BACKEND-DOMAIN/api
NEXT_PUBLIC_SOCKET_URL=https://YOUR-BACKEND-DOMAIN
```

The backend must allow the deployed frontend origin through `FRONTEND_URL`.
