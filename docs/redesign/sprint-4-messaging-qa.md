# Sprint 4 — Messaging Refresh & QA

**Status:** Completed  
**Goal:** Update copy across all three pages so users immediately understand the app's purpose and flow.

---

## Sign-In Page

**Old headline:** "Sign in to Wealthwise"  
**New headline:** "Build your financial roadmap in 15 minutes."

**New sub-heading:** "Answer a few questions about your life and finances. Get a personalized projection, action plan, and AI advisor — all private in your browser."

**Features section:**
- Personalized projections — Net worth trajectory, retirement readiness, and scenario analysis
- AI-powered advice — Ask anything backed by live data  
- 100% private by design — Data never leaves your browser

**Stats:** 15 min to your full plan · 31 financial data points · 9 live data tools

**Trust bar:** Data stays in your browser · Powered by Gemini 2.5 · Zero data sold

---

## Intake First Message

**Old:**  
> "👋 Welcome to Wealthwise AI! I'm your personal financial strategist. Instead of boring spreadsheets, I'm going to ask you a few questions about the life you want to build after graduation..."

**New:**  
> "Welcome to **Wealthwise AI** — your personal financial roadmap.
> 
> I'm going to ask you about 15 things: your age, where you live, what you do, and what matters to you financially. After each section I'll show you what your numbers look like in real time.
> 
> It takes about 10–15 minutes. Ready to get started?"

**Quick replies:** `Let's go` / `I'm ready` (removed emoji)

---

## Dashboard Section Subtitles

| Section | Old subtitle | New subtitle |
|---|---|---|
| Overview | "Your financial snapshot" | "Your net worth, financial health score, and key metrics at a glance" |
| Cash Flow | "Income, expenses & debt" | "See exactly where your money goes — and how much you keep each month" |
| Wealth Plan | "Projections & milestones" | "Your projected net worth across optimistic, median, and conservative scenarios" |
| Actions | "Your next steps" | "Prioritized steps to improve your financial position — starting today" |
| Intelligence | "Market & career data" | "Live market data, salary benchmarks, and economic signals relevant to you" |

---

## Files Changed

| File | Change |
|---|---|
| `src/lib/steps.ts` | Updated `intro.message` copy + quick replies |
| `src/components/dashboard-v2/DashboardV2Root.tsx` | Updated all 5 `SectionDivider` subtitle props |
| `src/components/auth/LoginPage.tsx` | Full redesign with value-prop copy |
| `src/components/auth/LoginPage.css` | Background + split layout |
