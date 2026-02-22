#!/bin/bash

# CodeMap — Start both backend and frontend
# Usage: ./run.sh

cd "$(dirname "$0")"

cleanup() {
  echo ""
  echo "Shutting down..."
  kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
  wait $BACKEND_PID $FRONTEND_PID 2>/dev/null
  echo "Done."
  exit 0
}

trap cleanup INT TERM

# Check if .env exists
if [ ! -f backend/.env ]; then
  echo "❌ backend/.env not found. Run: cp backend/.env.example backend/.env"
  echo "   Then add your ANTHROPIC_API_KEY."
  exit 1
fi

# Check if venv exists
if [ ! -d backend/venv ]; then
  echo "📦 Creating Python venv..."
  cd backend
  python3 -m venv venv
  source venv/bin/activate
  pip install -r requirements.txt
  cd ..
else
  source backend/venv/bin/activate
fi

# Check if node_modules exists
if [ ! -d frontend/node_modules ]; then
  echo "📦 Installing frontend dependencies..."
  cd frontend
  npm install
  cd ..
fi

# Start backend
echo "🚀 Starting backend on http://localhost:8000"
cd backend
python3 -m uvicorn app.main:app --reload --port 8000 &
BACKEND_PID=$!
cd ..

# Start frontend
echo "🚀 Starting frontend on http://localhost:5173"
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "✅ CodeMap is running!"
echo "   Open http://localhost:5173 in your browser"
echo "   Press Ctrl+C to stop both servers"
echo ""

wait
