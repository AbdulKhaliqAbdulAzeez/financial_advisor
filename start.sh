#!/bin/bash

# ============================================================
#  Wealthwise AI — Start Script
# ============================================================

cd "$(dirname "$0")"

BUILD_MODE=false
if [[ "$1" == "--build" ]]; then
    BUILD_MODE=true
fi

echo "💎 Initializing Wealthwise AI..."

if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

if [ "$BUILD_MODE" = true ]; then
    echo "🏗️ Building project for production..."
    npm run build
    
    echo "🚀 Starting Next.js production server..."
    echo "------------------------------------------------------------"
    echo "  App: http://localhost:3002 (Production)"
    echo "------------------------------------------------------------"
    npm run start
else
    echo "🚀 Starting Next.js dev server..."
    echo "------------------------------------------------------------"
    echo "  App: http://localhost:3002 (Development)"
    echo "  Hint: Use './start.sh --build' for production mode"
    echo "------------------------------------------------------------"
    npm run dev
fi
