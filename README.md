# CircuitMind AI

AI-powered circuit debugger, component selector, and SPICE generator for electrical engineers.

## Stack
- **Frontend**: React + Vite, Zustand, React Router
- **Backend**: FastAPI, Motor (async MongoDB), JWT auth
- **AI**: Groq LLaMA 3.1 70B
- **DB**: MongoDB

## Project Structure
```
circuitmind/
├── backend/
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── middleware/
│   │   └── auth_middleware.py
│   ├── models/
│   │   ├── user.py
│   │   └── session.py
│   ├── routers/
│   │   ├── auth.py
│   │   ├── debugger.py
│   │   ├── components.py
│   │   └── spice.py
│   └── services/
│       └── groq_service.py
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── store/authStore.js
        ├── utils/api.js
        ├── components/Layout/
        │   ├── AppLayout.jsx
        │   └── Layout.module.css
        └── pages/
            ├── AuthPage.jsx
            ├── Dashboard.jsx
            ├── DebuggerPage.jsx
            ├── ComponentSelectorPage.jsx
            ├── SpiceGenPage.jsx
            └── HistoryPage.jsx
```

## Setup

### 1. Get a Groq API key
Go to https://console.groq.com → create a free account → copy API key.

### 2. Backend
```bash
cd backend
cp .env.example .env
# Edit .env: add your GROQ_API_KEY, change JWT_SECRET
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 3. MongoDB
Make sure MongoDB is running locally:
```bash
# If using Docker:
docker run -d -p 27017:27017 --name mongo mongo:7
# Or install MongoDB Community Edition
```

### 4. Frontend
```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:5173
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/register | No | Create account |
| POST | /api/auth/login | No | Login |
| GET | /api/auth/me | Yes | Get current user |
| POST | /api/debug/analyze | Yes | Analyze circuit |
| GET | /api/debug/history | Yes | Past debug sessions |
| POST | /api/components/search | Yes | Find components |
| POST | /api/spice/generate | Yes | Generate SPICE netlist |
| GET | /api/spice/history | Yes | Past SPICE sessions |

## Environment Variables

```env
MONGODB_URL=mongodb://localhost:27017
DB_NAME=circuitmind
JWT_SECRET=your-random-64-char-secret
GROQ_API_KEY=gsk_...
```

## Deployment
- Backend: Railway / Render (add env vars in dashboard)
- Frontend: Vercel / Netlify (set `VITE_API_URL` if needed)
- DB: MongoDB Atlas free tier
