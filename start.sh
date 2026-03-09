#!/bin/bash

# ============================================================
#  Wealthwise AI — Project Launcher
# ============================================================

# Navigate to the project root
cd "$(dirname "$0")"

echo "💎 Initializing Wealthwise AI..."

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 node_modules not found. Installing dependencies..."
    npm install
fi

echo "🚀 Starting both UI and API servers..."
echo "------------------------------------------------------------"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:3001"
echo "------------------------------------------------------------"

# Run the concurrent development script
npm run dev:all
