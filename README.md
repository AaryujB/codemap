# 🧭 CodeMap — AI Codebase Onboarding Tool

Upload a GitHub repo → AI maps the architecture → Interactive visual diagram + guided tour.

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- Anthropic API key ([get one here](https://console.anthropic.com/))
- Git

### Setup (first time only)
```bash
cp backend/.env.example backend/.env
# Edit backend/.env and add your ANTHROPIC_API_KEY
```

### Run
```bash
chmod +x run.sh
./run.sh
```

That's it. The script handles everything: activates the Python venv, installs dependencies if missing, and starts both the backend and frontend servers. Open **http://localhost:5173** in your browser.

Press **Ctrl+C** to stop both servers.

### Manual Setup (if you prefer)

**Backend** (Terminal 1):
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
python3 -m uvicorn app.main:app --reload --port 8000
```

**Frontend** (Terminal 2):
```bash
cd frontend
npm install
npm run dev
```

## Architecture
```
frontend/          → React + Vite + React Flow (interactive diagrams)
backend/
  app/
    main.py        → FastAPI entry point
    routers/       → API endpoints
    services/      → Business logic
    analysis/      → AST parsing, dependency graph, AI summarization
    models/        → Pydantic schemas
```

## How It Works
1. **Ingest**: Clone repo, walk file tree, filter noise
2. **Analyze**: Parse ASTs, extract imports/exports, build dependency graph
3. **Summarize**: Claude AI generates file/module/architecture summaries
4. **Visualize**: React Flow renders interactive dependency diagram
5. **Tour**: AI generates a step-by-step walkthrough of the codebase
