#!/bin/bash
# ============================================================
#  Wealthwise AI — Build & Run Script
#  Builds the Next.js app, runs tests, lint, and starts the
#  production server. Captures screenshots for visual QA.
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# ── Colours ─────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; BOLD='\033[1m'; NC='\033[0m'
step() { echo -e "\n${CYAN}${BOLD}▸ $1${NC}"; }
ok()   { echo -e "${GREEN}✓ $1${NC}"; }
fail() { echo -e "${RED}✗ $1${NC}"; exit 1; }

# ── 1. Dependencies ────────────────────────────────────────
step "Checking dependencies"
if [ ! -d "node_modules" ]; then
  echo "  node_modules not found — installing..."
  npm install || fail "npm install failed"
fi
ok "Dependencies ready"

# ── 2. Lint ─────────────────────────────────────────────────
step "Running ESLint"
npx eslint . && ok "Lint passed" || fail "Lint failed"

# ── 3. Tests ────────────────────────────────────────────────
step "Running Vitest (all tests)"
npx vitest run && ok "All tests passed" || fail "Tests failed"

# ── 4. Build ────────────────────────────────────────────────
step "Building Next.js production bundle"
npx next build && ok "Build succeeded" || fail "Build failed"

# ── 5. Start production server (background) ────────────────
step "Starting production server on port 3002"
npx next start -p 3002 &
SERVER_PID=$!

# Wait for server to be ready
echo "  Waiting for server..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:3002/api/health > /dev/null 2>&1; then
    ok "Server is live at http://localhost:3002"
    break
  fi
  if [ "$i" -eq 30 ]; then
    kill "$SERVER_PID" 2>/dev/null || true
    fail "Server did not start within 30 seconds"
  fi
  sleep 1
done

# ── 6. Screenshots (via CLI AI Toolkit + Puppeteer) ────────
step "Capturing screenshots"
node scripts/capture-all.mjs http://localhost:3002 \
  && ok "Screenshots saved to screenshots/" \
  || echo "  ⚠ Screenshot capture had errors (non-fatal)"

# ── 7. Summary ──────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}═══════════════════════════════════════════════${NC}"
echo -e "${GREEN}${BOLD}  Wealthwise AI — All systems go!${NC}"
echo -e "${GREEN}${BOLD}═══════════════════════════════════════════════${NC}"
echo ""
echo "  App:          http://localhost:3002"
echo "  Health API:   http://localhost:3002/api/health"
echo "  Screenshots:  screenshots/"
echo ""
echo "  Press Ctrl+C to stop the server."

# Keep the server in the foreground so Ctrl+C stops it
wait "$SERVER_PID"
