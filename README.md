# Delhivery One Logistics Command Center

Internal operations dashboard replacing manual Delhivery One Excel exports and ticket chasing.

## Architecture & Docs
- **PRD & Engineering Guide:** [Link to your Google Doc PRD]
- **Frontend:** Next.js (TypeScript + Tailwind CSS) in `/frontend`
- **Backend:** Python FastAPI + PostgreSQL + Redis + Playwright in `/backend`

## Local Setup
### Backend
\`\`\`bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
\`\`\`

### Frontend
\`\`\`bash
cd frontend
npm install
npm run dev
\`\`\`

## Workflow Rules
1. Never push to `main`. Branch off `main` using `feat/<feature-name>`.
2. Open a Pull Request and assign the other intern to test locally and approve.
