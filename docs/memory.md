# Wealthwise AI — Implementation Memory
**Last updated:** March 2, 2026  
**Project:** financial_advisorV2 (IS219)

---

## Overview

This document tracks every item from the `review.md` UI/UX design review and the implementation status of each change across the codebase.

---

## 1. Landing Page (`LandingPage.tsx` + `index.css`)

| Review Item | Status | Details |
|---|---|---|
| Secondary CTA — lighten purple/add border | ✅ Done | `hero-cta-secondary` class has `border: 1.5px solid rgba(124,106,255,0.55)` and semi-transparent gradient background |
| Stats Bar — add more vertical padding | ✅ Done | `.landing-stats` has `padding: 44px 28px` |
| Testimonials — add 5-star icons above text | ✅ Done | Each testimonial card renders `<div className="testimonial-stars">★★★★★</div>` |
| Testimonials — increase line height | ✅ Done | `.testimonial-quote` has `line-height: 1.9` |

---

## 2. Chat Intake / Onboarding (`ChatIntake.tsx`, `LivePreviewPanel.tsx`, `QuickReplies.tsx`)

| Review Item | Status | Details |
|---|---|---|
| Split-screen layout | ✅ Done | `intake-split-layout` with `.intake-chat-col` and `.intake-preview-col`, mobile toggle via `showPreview` state |
| Empty state on right — skeleton loader | ✅ Done | `LivePreviewPanel` shows progressive placeholder cards (🔒 locked sections) as the user advances through phases |
| Quick-reply buttons look clickable | ✅ Done | `QuickReplies.tsx` uses `<button className="quick-chip">` with full hover/disabled states |
| Hide text input for choice-only steps | ✅ Done | `isChoicesOnly` flag: input area is hidden when the current step has `quickReplies` but no `placeholder` |
| "Start Over / Go Back" link | ✅ Done (newly added) | `chat-go-back-row` / `chat-go-back-btn` renders a subtle "↩ Start Over" text link below the input area that clears the draft and restarts the intro flow |

---

## 3. Dashboard (`Dashboard.tsx`)

| Review Item | Status | Details |
|---|---|---|
| Move "Personalised Action Plan" to top | ✅ Done | Action Plan is the **2nd section** rendered, directly after the KPI strip |
| Vary chart types — Debt as bar chart | ✅ Done | Debt Payoff is a stacked `BarChart` with `Principal` (teal) and `Interest` (pink) bars |
| Slider thumb hit area | ✅ Done | `.whatif-slider::-webkit-slider-thumb` is `26×26px` with hover scale animation |
| Card spacing | ✅ Done | `.dashboard-scroll` has `gap: 36px` between sections |
| Zero State for $0 savings + debt | ✅ Done (newly added) | Encouraging "🌱 Everyone Starts at Zero" card renders when `savings === 0 && debtAmount > 0`, showing first-win KPIs and a motivating tip |

---

## 4. Data Visualization & Fidelity (`Dashboard.tsx`)

| Review Item | Status | Details |
|---|---|---|
| Log scale toggle for Net Worth chart | ✅ Done | "📉 Log Scale / Linear Scale" toggle button next to the chart title; uses Recharts `scale="log"` |
| 5-Year zoom view for Net Worth chart | ✅ Done (newly added) | "🔍 Next 5 Yrs / 🔎 Full View" toggle button filters `netWorthData` to `year <= 5`, making early-career progress visible and motivating |
| Pie chart "Others" grouping (max 6-8 slices) | ✅ Done | `MAX_PIE_SLICES = 6` with `Others` aggregation in `budgetData` |
| Portfolio allocation — show AI-generated label | ✅ Done | `✶ AI-generated based on your {riskProfile} risk tolerance` displayed in purple above the allocation cards |

---

## 5. Interaction Testing & Error Prevention

| Review Item | Status | Details |
|---|---|---|
| "Start Over / Go Back" in chat | ✅ Done (newly added) | See §2 above |
| Zero State for $0 savings | ✅ Done (newly added) | See §3 above |

---

## 6. User Psychology & Flow (`ChatIntake.tsx`, `Dashboard.tsx`)

| Review Item | Status | Details |
|---|---|---|
| Step indicators instead of 0% percentages | ✅ Done | `Phase {phaseInfo.phase} of 4 · {phaseInfo.label}` shown in the chat header (e.g., "Phase 1 of 4 · The Basics") |
| Interactive checkboxes with celebration animation | ✅ Done | Clicking an action plan item toggles a ✓ mark, strikes through the text, and fires a 🎉 `celebrate-anim` CSS animation |

---

## Global UI/UX Notes (Referenced in Review)

| Review Item | Status | Details |
|---|---|---|
| WCAG AA contrast on gray text | ✅ Addressed | All subtext uses `var(--text-secondary)` / `var(--text-muted)` on dark backgrounds; primary data uses white/accent colors |
| Bold/monospaced font weights for numbers | ✅ Done | KPI values and chart labels use `var(--font-head)` (Inter) with `font-weight: 700` |

---

## Key Files Modified (This Session)

| File | Changes |
|---|---|
| `src/components/ChatIntake.tsx` | Added "↩ Start Over" button row below the input area |
| `src/components/Dashboard.tsx` | Added `fiveYearZoom` state, 5-year zoom button, zero-state encouraging card |
| `src/index.css` | Added `.chat-go-back-row` and `.chat-go-back-btn` styles |

---

## Architecture Notes

- **State management:** All state is local React (`useState`) + `localStorage` for draft persistence. No external store.
- **AI integration:** Gemini API via `geminiService.ts` enhances each step's template message. Server-side tools (BLS, HUD, Zillow proxies) are called via `fetchLookup` in `dataService.ts`.
- **Charts:** Recharts (`AreaChart`, `BarChart`, `PieChart`, `LineChart`) with custom `DollarTooltip` and `yAxisDollar` formatter.
- **Projections:** `projections.ts` contains all financial math — Monte Carlo, debt payoff, 401(k) growth, cash flow, milestones, action plan.
- **Auth:** Firebase Authentication via `AuthContext.tsx`.
- **Routing:** React Router v6 with routes in `App.tsx`.

---

## Brainstorm: New Dashboard Features & MCP Improvements
*Generated: March 2, 2026*

---

### The Core Problem to Solve

The 9 MCP tools (`get_market_data`, `get_market_news`, `get_housing_prices`, `calculate_taxes`, `get_mortgage_rates`, `get_insurance_quotes`, `get_job_market_data`, `analyze_rent_vs_buy`, `get_learning_resources`) are currently **only accessible via the freeform chat** (`PostIntakeChat.tsx`). The dashboard is entirely driven by static math from `projections.ts`.

This means a user can ask "should I rent or buy?" in the chat and get a rich answer — but the dashboard shows nothing from any live tool. The biggest opportunity is **bridging the tools directly into the dashboard UI**.

---

### Category 1: Surface MCP Data Directly on the Dashboard

These features require calling tools on dashboard load and rendering the results as new visual sections.

#### 1.1 — Salary Percentile Card (uses `get_job_market_data`)
**What:** A visual bell curve or percentile bar showing where the user's salary ranks against P25/P50/P75/P90 for their exact career + city.  
**Why:** The tool already has this data but it's buried in chat. This is the single most motivating piece of info a young professional wants to know: "Am I underpaid?"  
**UI:** A horizontal bar with four tick marks (P25, Median, P75, P90) and a glowing dot showing where the user lands. Color-coded: red if below median, teal if above P75.  
**MCP call:** `get_job_market_data({ career: profile.career, city: profile.futureCity || profile.currentCity, currentSalary: profile.salary })`

#### 1.2 — Live Market Conditions Banner (uses `get_market_data`)
**What:** A compact strip at the top of the dashboard showing: S&P 500 YTD, Fed Funds Rate, 10-Year Yield, HYSA APY, VIX, and CPI.  
**Why:** These numbers directly affect the user's projections. Showing a 4.5% HYSA rate next to the emergency fund section makes the advice tangible.  
**UI:** A horizontal scrolling ticker row of 6 mini KPI badges. Each badge with an up/down arrow and color. Clicking one opens the AI chat pre-filled with the relevant question.  
**MCP call:** `get_market_data({})` on mount, cached for the session.

#### 1.3 — Rent vs. Buy Decision Card (uses `analyze_rent_vs_buy` + `get_housing_prices`)
**What:** Surface a full breakeven analysis card on the dashboard for users whose profile has `homeTimeline: 'within5'` or `housing: 'buy'`.  
**Why:** This tool does a year-by-year comparison and recommends renting or buying — exactly what someone planning ahead needs. Currently it only appears if they specifically ask in chat.  
**UI:** A two-column card: left shows 5-year cumulative costs (rent vs. buy), right shows breakeven year highlighted on a timeline bar. A bold "Recommendation" tag (e.g., "🏠 Renting saves you $14K over 5 years given your timeline").  
**MCP call:** `analyze_rent_vs_buy({ city: profile.futureCity || profile.currentCity, yearsToStay: 5, savings: profile.savings })`

#### 1.4 — Mortgage Affordability Gauge (uses `get_mortgage_rates` + `get_housing_prices`)
**What:** For users who want to buy, show: what home price they can currently afford (28% DTI rule), vs. the median home price in their city, with a color-coded affordability gap.  
**Why:** The mortgage tool calculates "minimum income needed" for any home price. Flipping this to "max home you can afford on your income" makes it a dashboard widget.  
**UI:** A gauge/dial from $0 to the median home price, with a colored fill showing their max affordability. Below: "You can comfortably afford up to $XXX,XXX. Median home in [city] is $XXX,XXX — a gap of $XXX,XXX."  
**MCP calls:** Both tools called in parallel on mount.

#### 1.5 — State Tax Impact Card (uses `calculate_taxes`)
**What:** If the user is moving cities/states (answered `moveIntent: true`), show a side-by-side tax comparison: current state vs. destination state. Show the annual take-home delta.  
**Why:** Moving from NJ (10.75%) to TX (0%) might mean $12,000+ more in take-home on a $120K salary. This is a massive decision and currently buried.  
**UI:** Two cards side-by-side showing effective tax rates and annual take-home for current vs. future state. A bold green "+$X,XXX/yr take-home" or red delta badge.  
**MCP calls:** Two parallel `calculate_taxes` calls.

#### 1.6 — Insurance Age-26 Countdown Timer (uses `get_insurance_quotes`)
**What:** If the user is on their parents' plan and within 5 years of 26, show a countdown + cost estimate for when coverage ends.  
**Why:** The dashboard already shows a milestone for age 26 — but has no dollar figure. The insurance tool can quote exact premium estimates.  
**UI:** A timeline card: "You have X months until you need your own insurance. Estimated silver plan cost: $XXX/mo in [city]." With all three plan tiers (bronze/silver/gold) shown as a list.  
**MCP call:** `get_insurance_quotes({ age: 26, city: profile.futureCity || profile.currentCity })`

---

### Category 2: New Dashboard Sections (Pure Math / No MCP)

These use existing `projections.ts` data already computed — they just need new UI sections.

#### 2.1 — FIRE Number Tracker
**What:** "Your Financial Independence Number" — 25× annual expenses (4% safe withdrawal rate). A large progress bar from $0 to the FIRE number, with current net worth as the fill.  
**Why:** This is the most aspirational single number in personal finance. Seeing "You're 3.2% of the way to financial independence" is motivating in a way that abstract retirement age isn't.  
**UI:** A large circular progress ring with the FIRE number in the center. Sub-text shows estimated FIRE date at current trajectory.

#### 2.2 — Debt Avalanche vs. Snowball Comparison
**What:** Side-by-side comparison of the two debt payoff strategies, showing total interest paid and payoff date for each.  
**Why:** The current debt section only shows one path. Showing the explicit dollar savings of avalanche vs. snowball gives the user a concrete choice.  
**UI:** Two cards side by side. Avalanche (highest rate first) vs. Snowball (smallest balance first). Badge: "Avalanche saves you $X,XXX in interest."

#### 2.3 — Net Worth vs. National Average Benchmark
**What:** Plot the user's projected net worth trajectory against the Fed's median net worth by age cohort (e.g., Ed 25-34: $39K, 35-44: $135K, national data).  
**Why:** Benchmarking is psychologically powerful. A third line on the Monte Carlo chart labeled "US Median by Age" puts the user's trajectory in context.  
**UI:** Add a dashed gray "US Median Peer" line to the existing net worth chart.

#### 2.4 — Tax Bracket Visualizer
**What:** A stacked horizontal bar showing the user's income across federal brackets (10%, 12%, 22%, 24%...) with a bold "You're in the X% bracket" label. Show exactly how much more income hits the next bracket.  
**Why:** Most young workers don't understand marginal rates. Showing "Only $X of your income hits 22%" demystifies taxes.  
**UI:** A segmented horizontal bar, each segment colored differently, with dollar amounts in each segment. Below: "Contributing $X more to your 401(k) would drop $X of income from 22% → 12% bracket."

#### 2.5 — Side Income Impact Simulator
**What:** Three scenarios: "+$500/mo side income", "+$1,000/mo", "+$2,000/mo". For each, show the change in years-to-retirement and 10-year net worth delta.  
**Why:** Complements the existing What-If sliders but frames it as "how a side hustle changes your life" which is extremely relevant for the target demographic.  
**UI:** Three side-by-side cards, each with the scenario and two delta KPIs.

#### 2.6 — Savings Rate Progress Ring
**What:** A circular progress ring for their savings rate vs. the recommended target (15-20% for retirement + 3-6 months emergency). Color-coded: red (<5%), amber (5-14%), teal (15%+).  
**Why:** The current savings rate KPI is just a number. A ring makes the gap visceral.

---

### Category 3: MCP Architecture Improvements

These are changes to how the tools are invoked and managed, independent of UI.

#### 3.1 — Dashboard-Level Tool Prefetch
**What:** On `Dashboard.tsx` mount, fire 2-3 non-blocking tool calls in parallel via `fetch('/api/chat')` (or a new dedicated `fetchTools` endpoint), store results in component state, and use them to populate the new cards above.  
**Why:** Right now zero tools are called when the dashboard loads. The data is already available — it just needs to be connected.  
**How:** Add a `useEffect` in `Dashboard.tsx` that calls a new `/api/tools` route (or multiple chat calls with a `system: true` flag) and populates a `liveData` state object.

#### 3.2 — Dedicated `/api/tools/:name` Endpoint
**What:** A new Express route `GET /api/tools/:toolName?params=...` that calls a single tool by name and returns the raw JSON result.  
**Why:** The current `/api/chat` route runs full Gemini inference just to get tool data. For dashboard prefetching, we don't need AI text generation — just the raw tool result. This would be ~10× faster.  
**How:** In `server/routes/`, add `tools.js` that calls `executeTool(name, params)` directly.

#### 3.3 — Tool Result Caching Layer
**What:** Add an in-memory cache (or `localStorage` for client-side) with a 30-minute TTL for tool results keyed on tool name + params.  
**Why:** If the user navigates dashboard → chat → dashboard, all the tool calls fire again. Market data and housing prices don't change minute-to-minute.  
**How:** A simple `Map<string, { data, timestamp }>` in a `toolCache.ts` module, with `get(key, ttlMs)` and `set(key, data)` functions.

#### 3.4 — Proactive AI Insight Cards (uses multiple tools)
**What:** On dashboard load, trigger a background AI call that uses the full tool suite to generate 2-3 personalized "Insights of the Day" cards — short, actionable, profile-specific observations.  
**Example outputs:**  
  - "📰 Mortgage rates dropped 0.2% this week — your maximum home budget just increased by $18K."
  - "💼 Software engineers in Austin are earning 8% more than last year. You may be underpaid by $11K."
  - "📈 The S&P 500 is up 8.2% YTD — your projected retirement fund just got $22K larger than our baseline assumption."  
**Why:** This turns the dashboard from a static snapshot into a responsive, news-aware advisor.  
**How:** A new `generateDashboardInsights(profile)` function in `geminiService.ts` that calls the AI with a concise prompt and the user's profile.

#### 3.5 — `get_market_news` Tied to User's Situation
**What:** Instead of generic financial news, call `get_market_news` with a topic derived from the user's profile. Examples: if they have student debt → "student loan interest rates"; if they're a renter considering buying → "housing market"; if they're invested → "S&P 500 outlook".  
**Why:** The news tool currently takes an open-ended topic string and the AI decides. The dashboard could provide the contextually correct topic automatically.

#### 3.6 — `get_learning_resources` as a Dashboard "Learn" Section
**What:** A collapsible "📚 Learn More" panel at the bottom of relevant dashboard sections that auto-loads resources for the relevant topic at the user's literacy level.  
**Example:** The "401(k) Free Money" section gets a "Learn More" dropdown that calls `get_learning_resources({ topic: 'retirement', level: profile.financialLiteracy })`.  
**Why:** The education tool is currently only accessible via chat. Surfacing it contextually within the dashboard adds value without requiring the user to know to ask.

---

### Category 4: UX / Polish

#### 4.1 — Dashboard "Refresh Live Data" Button
A single button that re-fires all prefetched tool calls and refreshes market-dependent sections (HYSA rate, mortgage rates, salary benchmark). Shows a "Last updated: X minutes ago" timestamp.

#### 4.2 — Progressive Data Loading Skeletons
For tool-fetched sections, show a skeleton loader card while the API call is in-flight, then animate in the real data. Currently the dashboard either has data or not — no loading state.

#### 4.3 — Export Dashboard as PDF
Use `window.print()` or a library like `html2canvas` + `jsPDF` to let users export their full dashboard as a formatted PDF. Currently only JSON export exists.

#### 4.4 — "Share Your Plan" Link
Generate a shareable read-only URL encoding the profile as a compressed base64 query param. The recipient sees the dashboard in read-only mode. Useful for sharing with a financial advisor or partner.

#### 4.5 — Dark/Light Mode Toggle
The app is currently dark-mode only. A light mode would help accessibility and allow printing.

---

### Priority Stack Rank

| Priority | Feature | Effort | Impact |
|---|---|---|---|
| 🔥 P0 | 3.2 Dedicated `/api/tools/:name` endpoint | Low | Unlocks everything |
| 🔥 P0 | 3.3 Tool result caching | Low | Performance |
| 🔥 P0 | 1.1 Salary Percentile Card | Medium | High motivational value |
| ⚡ P1 | 3.1 Dashboard prefetch on mount | Medium | Foundation for all live cards |
| ⚡ P1 | 1.2 Live Market Conditions Banner | Low | Makes dashboard feel alive |
| ⚡ P1 | 1.3 Rent vs. Buy Decision Card | Medium | High-intent users |
| ⚡ P1 | 2.1 FIRE Number Tracker | Low | Aspirational, very sticky |
| ⚡ P1 | 2.4 Tax Bracket Visualizer | Medium | Educational |
| 🌱 P2 | 3.4 Proactive AI Insight Cards | High | WOW factor |
| 🌱 P2 | 1.4 Mortgage Affordability Gauge | Medium | Housing-intent users |
| 🌱 P2 | 1.5 State Tax Impact Card | Medium | Moving users |
| 🌱 P2 | 2.3 Net Worth vs. National Average | Low | Benchmarking |
| 🌱 P2 | 3.6 Learn More Panels | Medium | Retention |
| 💡 P3 | 4.3 Export as PDF | Medium | Utility |
| 💡 P3 | 2.2 Debt Avalanche vs Snowball | Medium | Debt-heavy users |
| 💡 P3 | 4.4 Share Your Plan | High | Viral potential |

---

## Session 3 — March 2, 2026: Three New Features

### Feature 1: Editable Chat Messages (`MessageBubble.tsx`, `PostIntakeChat.tsx`)

| File | Change |
|---|---|
| `src/components/chat/MessageBubble.tsx` | Added `onEdit?: (id, newText) => void` prop. User messages now show a `✏️` pencil button on hover. Clicking enters inline edit mode with a textarea + "✓ Resend" / "✕ Cancel" buttons. Enter key saves, Escape cancels. |
| `src/components/PostIntakeChat.tsx` | Added `handleEdit(msgId, newText)` callback: trims the message history up to the edited message, replaces its text, then calls `generateFreeformResponse` and appends the new AI reply. Pencil button is hidden for the initial welcome message. |
| `src/index.css` | Added `.msg-bubble-wrap`, `.msg-edit-btn` (hover-reveal), `.msg-edit-wrap`, `.msg-edit-textarea`, `.msg-edit-actions`, `.msg-edit-save`, `.msg-edit-cancel` styles. |

**Behaviour summary:** Clicking `✏️` on any user message replaces the bubble with an editable textarea pre-filled with the original text. Saving re-sends the edited message to Gemini and replaces all subsequent messages in the thread. The feature is scoped to `PostIntakeChat` (the post-intake free-form chat) — the step-locked `ChatIntake` flow is unaffected.

---

### Feature 2: Expanded Career Questions (`types.ts`, `steps.ts`, `ChatIntake.tsx`)

Three new intake steps added after `salary_growth`, before `side_income`:

| Step ID | Question | New Profile Field |
|---|---|---|
| `career_trajectory` | "Are you aiming for management/leadership or staying as an individual contributor?" | `careerTrajectory: 'management' | 'ic' | 'undecided'` |
| `career_company_type` | "What type of employer are you targeting?" (Big Tech / Startup / Government / Non-profit) | `careerCompanyType: 'startup' | 'bigtech' | 'government' | 'nonprofit' | 'other'` |
| `career_remote` | "Do you prefer remote, hybrid, or in-office work?" | `remotePreference: 'remote' | 'hybrid' | 'office'` |

**Updates required across files:**
- `src/lib/types.ts` — Added 3 fields to `UserProfile`, added 3 values to `StepId` union
- `src/lib/steps.ts` — Added 3 step definitions; updated `salary_growth.next` → `career_trajectory`; updated `STEP_ORDER`
- `src/components/ChatIntake.tsx` — `TOTAL_STEPS` bumped 31 → 34; `STEP_PROGRESS` updated with new indices 13-15; all lifecycle step numbers shifted +3; phase 2 boundary updated (≤16 → ≤19), phase 3 boundary (≤23 → ≤26)

---

### Feature 3: Scenario Planner Chatbot (`Dashboard.tsx`, `index.css`)

A new full `ScenarioPlannerChat` section added at the bottom of the Dashboard (after Portfolio Allocation).

**Component:** `ScenarioPlannerChat({ profile })` — sub-component in `Dashboard.tsx`

| Capability | Implementation |
|---|---|
| Profile-aware suggestions | `useMemo` builds 8 chips dynamically based on `profile.homeTimeline`, `careerTrajectory`, `careerCompanyType`, `remotePreference`, `debtAmount`, `riskProfile`, `kidsTimeline`, `employer401kMatch` |
| AI response | Calls `generateFreeformResponse(msg, profile, history)` — same Gemini + 9 MCP tools pipeline as PostIntakeChat |
| Message thread | Scrollable mini-chat (max-height 380px) with AI/user bubbles, markdown rendering, typing indicator dots |
| Follow-up chips | After first exchange, shows up to 4 unused suggestions inline above the input |
| Clear button | Resets conversation to show suggestion grid again |
| Input | Auto-expanding textarea, Enter to send, Shift+Enter for newline |

**Dashboard.tsx changes:**
- Added `import { generateFreeformResponse }` from geminiService
- Added `import type { ChatMessage }` from types
- Added `useRef` to React import
- Added `<ScenarioPlannerChat profile={profile} />` after `<PortfolioSection>`

**CSS added:** `.scenario-chat-section`, `.scenario-chip`, `.scenario-messages`, `.scenario-msg`, `.scenario-msg-ai/user`, `.scenario-msg-bubble`, `.scenario-typing` (with 3-dot bounce animation `@keyframes scenarioDot`), `.scenario-input-row`, `.scenario-textarea`, `.scenario-clear-btn`

---

## Session 4 — March 2, 2026: Audit Fixes (Phase A/B) + Dashboard Less-is-More

### Audit Fixes Applied

| # | Audit Item | Priority | Fix Applied |
|---|---|---|---|
| 2 | FICA cap missing | 🔴 RED | `estimateEffectiveTaxRate` now caps SS at `$176,100` wage base: `ficaBase * 0.062 + income * 0.0145` |
| 3 | 2024 vs 2025 tax bracket mismatch | 🔴 RED | Full progressive bracket calculation using 2025 thresholds + `$15,000` standard deduction; aligns with `TaxBracketCard` |
| 4 | Two divergent projection engines | 🔴 RED | `calcMilestones` now calls `runProjection` (same engine as Monte Carlo chart) — milestones and chart are guaranteed consistent |
| 5 | `calc401kGrowth` wrong FV formula | 🟠 ORANGE | Replaced fixed-payment annuity with **growing annuity FV**: `P × [(1+r)^n − (1+g)^n] / (r − g)`, captures 3%/yr salary growth; handles `r == g` via L'Hôpital |
| 12 | `TOTAL_STEPS = 34` magic constant | 🟡 YELLOW | Changed to `const TOTAL_STEPS = STEP_ORDER.length` — auto-updates when steps are added/removed |
| 13 | Hardcoded `localhost:3001` | 🟠 ORANGE | Both `geminiService.ts` and `dataService.ts` now use `import.meta.env.VITE_API_BASE ?? 'http://localhost:3001'` |
| 14 | No rate limiting on `/api/chat` | 🟠 ORANGE | Installed `express-rate-limit`; added `chatLimiter` (30 req/min per IP) in `server/index.js` on POST `/api/chat` |
| — | No `.env.example` | deployment | Created `.env.example` documenting `GEMINI_API_KEY`, `ALPHA_VANTAGE_KEY`, `ALLOWED_ORIGIN`, `VITE_API_BASE` |

**Not changed:**
- `horizonSigma = sigma / sqrt(T)` — after analysis, this is mathematically **correct** for the log-normal CAGR model: `CAGR_P10 ≈ mu − 1.282 × σ/√T` converts terminal-wealth percentiles back to an equivalent annual rate. The visual fan _does_ widen in dollar terms due to compounding. Code comment was updated to explain the rationale.
- `projectNetWorth` (old engine) left in place as it is still called by external code — it now uses the same tax logic since `estimateEffectiveTaxRate` is shared.

---

### Files Modified (Session 4 — Code Fixes)

| File | Change |
|---|---|
| `src/lib/projections.ts` | `estimateEffectiveTaxRate` rewritten with 2025 brackets + FICA cap; `calcMilestones` calls `runProjection`; `calc401kGrowth` uses growing annuity; horizonSigma comment improved |
| `src/lib/geminiService.ts` | `API_BASE` reads `VITE_API_BASE` env var with localhost fallback |
| `src/lib/dataService.ts` | Same `API_BASE` env var fix |
| `src/components/ChatIntake.tsx` | Import `STEP_ORDER`; `TOTAL_STEPS = STEP_ORDER.length` |
| `server/index.js` | Added `express-rate-limit` import; `chatLimiter` applied to `POST /api/chat` |
| `.env.example` | Created — documents all env vars with defaults |
| `package.json` | `express-rate-limit` added to dependencies |

---

### Dashboard "Less is More" Audit — March 2, 2026

**Principle applied:** Every section must earn its screen space. Remove duplicates, merge related info, replace embedded interactions with clear navigation to the correct page.

#### Sections Removed / Consolidated

| Section | Action | Rationale |
|---|---|---|
| **Zero State Card** (Row 3) | ❌ Removed | The Action Plan already handles zero-savings cases with appropriate first steps. Redundant introduction adds noise. |
| **401(k) Free Money card** (bento-2 alongside income chart) | ♻️ Merged into Income Growth footer | The `matchValue` bar is already stacked in the income chart. The projected retirement value is now shown as a single bold sentence in the chart footer, saving a full card width. |
| **ScenarioPlannerChat** (Row 13) | ❌ Removed (replaced) | Duplicated the `/chat` page entirely inside the dashboard. Users who want to chat should go to the chat page — mixing it into the dashboard creates context confusion and added ~380 lines of component code. |

#### Replacement Added

| New Element | Detail |
|---|---|
| **"Ask Your AI Advisor" CTA block** (Row 13) | Clean centered section with headline, description, and a single primary button navigating to `/chat`. Signals where to go without replicating the chat UI. |

#### Result

| Metric | Before | After |
|---|---|---|
| Dashboard.tsx lines | ~1,397 | ~1,010 (−387 lines) |
| Bento rows | 13 | 11 |
| JS bundle | 775.68 kB | 769.88 kB (−5.8 kB gzip) |
| Build | ✓ | ✓ zero errors |

#### Remaining "Less is More" Opportunities (not yet done)

- **Milestone Timeline**: Life events (kids, insurance, home) are inline JSX — moving them into the `calcMilestones` return would make the component ~40 lines shorter
- **WhatIfPanel**: 3 sliders is the right count; the KPI row at the bottom duplicates numbers already visible in the Financial Overview — could be simplified to just the delta
- **Dashboard.tsx God Class**: Still ~1,010 lines with 8+ embedded functions; the full sub-component extraction to `src/components/dashboard/` is a larger refactor (YELLOW priority)

