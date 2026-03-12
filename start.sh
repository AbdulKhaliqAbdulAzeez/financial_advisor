#!/bin/bash

# ============================================================
#  Wealthwise AI — Quick Dev Start
# ============================================================

cd "$(dirname "$0")"

echo "💎 Initializing Wealthwise AI..."

if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

echo "🚀 Starting Next.js dev server..."
echo "------------------------------------------------------------"
echo "  App: http://localhost:3000"
echo "------------------------------------------------------------"

npm run dev
