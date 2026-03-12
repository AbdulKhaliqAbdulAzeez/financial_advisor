# Wealthwise Intake Question Expansion Plan (2026-03-11)

## Why this document

You asked for a full review of the current intake questions and a better, expanded set that captures real user behavior (especially relationship/household and spending patterns like vehicle ownership vs lease).

This document:
- Audits the current intake flow in `src/lib/steps.ts`
- Identifies gaps that reduce forecast accuracy
- Proposes improved and expanded question sets
- Prioritizes implementation from highest impact to lowest

---

## 1) Current Intake Inventory (what we ask today)

Current flow uses 37 step IDs (including `intro` and `done`).

### Personal Info
- `age_retirement`
- `location_current`
- `location_move_intent`
- `location_destination`
- `relationship_status`
- `family_planning`

### Career & Income
- `career_college`
- `career_grad_school`
- `career_field`
- `career_salary_confirm`
- `career_salary_custom`
- `salary_growth`
- `career_trajectory`
- `career_company_type`
- `career_remote`
- `side_income`
- `employer_401k`
- `employer_benefits`
- `health_insurance`

### Lifestyle & Expenses
- `lifestyle_housing`
- `homeownership_goals`
- `lifestyle_transport`
- `lifestyle_food`
- `hobbies`
- `conveniences`
- `spending_awareness`

### Debt & Savings
- `lifestyle_debt`
- `debt_breakdown`
- `debt_payments`
- `investments_savings`
- `existing_accounts`
- `investments_risk`

### Goals & Wrap-up
- `short_term_goals`
- `financial_literacy`
- `safety_net`

---

## 2) Key Gaps Found

## A. Household/Partner Modeling Gap (High impact)
Current:
- Asks if user has partner (`relationship_status`)
- Never asks legal/household structure (dating, engaged, married, domestic partner)
- Does not ask whether finances are separate/partial/fully combined
- Does not ask partner income explicitly even though `partnerIncome` exists in profile/model

Impact:
- Forecasts understate or misstate household income and shared expense reality
- Poor recommendations for taxes, emergency fund size, and savings targets

## B. Transportation Cost Modeling Gap (High impact)
Current:
- Single transport question (`lifestyle_transport`) compresses many realities

Missing details:
- Own vs finance vs lease
- Monthly payment
- Lease term/mileage limits
- Insurance cost
- Fuel/charging and maintenance
- Car replacement cadence (how often user upgrades)

Impact:
- Transport cost is one of the largest budget drivers; current model can be materially wrong

## C. Spending Habit Resolution Gap (High impact)
Current:
- Broad buckets only (`food`, `hobbies`, `conveniences`, `spending_awareness`)

Missing details:
- How often user eats out/orders delivery
- Subscription count and monthly totals
- Travel/event frequency and annual spend
- Shopping impulse behavior and volatility
- Irregular annual expenses (gifts, holidays, medical, maintenance)

Impact:
- Monthly burn and savings rate uncertainty is too high

## D. Dependents/Family Cost Gap (Medium-high impact)
Current:
- `family_planning` asks timeline only

Missing details:
- Current dependents count
- Childcare expectation
- Shared custody/support obligations
- Elder care support

Impact:
- Strongly affects emergency fund, debt strategy, and retirement path

## E. Debt Detail Gap (Medium impact)
Current:
- Asks total debt + broad type

Missing details:
- Per-loan APR and minimum payment
- Private vs federal student loans
- Promo APR expiration for cards

Impact:
- Debt payoff plan may be directionally correct but suboptimal

---

## 3) Proposed Expanded Question Set (v2)

## Priority 0 (implement first)
Highest value per question, minimal complexity increase.

### 3.1 Household & Partner (replace/split `relationship_status`)

1) **Relationship status (legal/household context)**
- Prompt: “Which best describes your current household situation?”
- Options: Single, Dating but separate finances, Engaged, Married, Domestic partner, Co-parenting only
- Field(s): `relationshipStatus`

2) **Financial combination level**
- Prompt: “How are finances handled today (or planned in 12 months)?”
- Options: Fully separate, Split major bills, Mostly combined, Fully combined
- Field(s): `financeMergeLevel`

3) **Marriage/commitment timeline**
- Prompt: “Are you planning a marriage/legal union in the next 5 years?”
- Options: No, Maybe, Yes in 3–5 years, Yes in 1–2 years, Already married
- Field(s): `marriageTimeline`

4) **Partner income amount (conditional)**
- Asked if relationship is not single
- Prompt: “What is your partner’s gross annual income?”
- Input: amount or ranges
- Field(s): `partnerIncome`, `partnerIncomeConfidence`

5) **Partner debt impact (conditional)**
- Prompt: “Any partner debt that affects shared monthly cash flow?”
- Options: No, Yes (enter monthly payment)
- Field(s): `partnerDebtMonthly`

### 3.2 Transportation (replace `lifestyle_transport` with multi-step module)

1) **Primary transportation mode**
- Options: No car/transit, Own paid-off car, Financed car, Leased car, Company car, Mixed
- Field(s): `transportMode`

2) **Vehicle payment (conditional)**
- Prompt: “What is your monthly vehicle payment?”
- Field(s): `carPaymentMonthly`

3) **Insurance + fuel/charging + maintenance**
- Prompt: “Approx monthly for insurance, fuel/charging, and maintenance?”
- Field(s): `carInsuranceMonthly`, `fuelMonthly`, `maintenanceMonthly`

4) **Upgrade/replacement cadence**
- Prompt: “How often do you replace/upgrade your car?”
- Options: Every 3 years, 4–6 years, 7+ years, Only when needed
- Field(s): `vehicleReplacementCycleYears`

5) **Lease details (conditional)**
- Prompt: “Lease term and annual mileage cap?”
- Field(s): `leaseTermMonths`, `leaseMileageCap`

### 3.3 Spending Habits (split `spending_awareness`)

1) **Budgeting behavior**
- Prompt: “Which best describes your budgeting process?”
- Options: Detailed category budget, Loose monthly target, Check balance only, No tracking
- Field(s): `budgetingStyle`

2) **Dining frequency**
- Prompt: “How many meals per week are takeout/restaurant?”
- Field(s): `eatOutMealsPerWeek`

3) **Subscription spend**
- Prompt: “About how much per month on subscriptions/apps?”
- Field(s): `subscriptionMonthly`

4) **Shopping variability**
- Prompt: “How often do unplanned purchases exceed your plan by $100+?”
- Options: Rarely, Monthly, Weekly
- Field(s): `impulseSpendFrequency`

5) **Irregular annual costs**
- Prompt: “Any predictable annual costs? (travel, gifts, car registration, medical)”
- Field(s): `annualIrregularCosts`

---

## Priority 1 (second wave)

### 3.4 Dependents & Family Costs (expand `family_planning`)

Add:
- Current dependents count
- Childcare expectation (none, part-time, full-time)
- Planned first-child year range (if applicable)
- Elder/family support monthly contribution

Fields:
- `dependentsCount`
- `childcareMonthly`
- `firstChildTimeline`
- `familySupportMonthly`

### 3.5 Housing cost realism (expand `lifestyle_housing`)

Add:
- Current housing payment (rent or mortgage)
- Utilities + internet + parking separately
- Move probability in 24 months

Fields:
- `housingMonthly`
- `utilitiesMonthly`
- `internetMonthly`
- `parkingMonthly`
- `housingMoveRisk`

### 3.6 Debt optimization data (expand debt module)

Add (for each debt bucket):
- Balance
- APR
- Minimum payment
- Fixed/variable rate (if known)

Fields:
- `debtAccounts[]` with typed records

---

## Priority 2 (third wave)

### 3.7 Wealth-building preference detail
- Tax strategy preference (traditional vs Roth priority)
- Liquidity preference (cash buffer vs max investing)
- Auto-invest behavior

### 3.8 Career uncertainty/risk
- Layoff risk perception
- Industry volatility confidence
- Expected unemployment buffer months

---

## 4) Existing Step-by-Step Improvement Map

| Current Step | Keep / Revise / Split | What to improve |
|---|---|---|
| `age_retirement` | Revise | Add confidence in retirement age and fallback range |
| `location_current` | Keep | Keep as-is |
| `location_move_intent` | Revise | Ask move probability + timeline |
| `location_destination` | Revise | Capture backup destination |
| `relationship_status` | Split | Break into legal status + merge level + partner income |
| `family_planning` | Split | Separate current dependents vs future plans |
| `career_college` | Keep | Keep branching logic |
| `career_grad_school` | Revise | Add expected tuition/debt impact |
| `career_field` | Keep | Keep free text |
| `career_salary_confirm` | Revise | Add confidence score and comp components |
| `career_salary_custom` | Revise | Add gross vs net clarification |
| `salary_growth` | Keep | Keep with improved copy examples |
| `career_trajectory` | Keep | Keep as-is |
| `career_company_type` | Keep | Keep as-is |
| `career_remote` | Revise | Add commute cost/time if not remote |
| `side_income` | Revise | Add reliability/stability of side income |
| `employer_401k` | Revise | Ask vesting schedule if known |
| `employer_benefits` | Revise | Allow multi-select and dollar estimates |
| `health_insurance` | Revise | Add expected monthly premium |
| `lifestyle_housing` | Split | Separate housing type from actual monthly amount |
| `homeownership_goals` | Revise | Add down payment target amount |
| `lifestyle_transport` | Split | Own/finance/lease + monthly cost details |
| `lifestyle_food` | Revise | Add meals/week frequency metric |
| `hobbies` | Revise | Add monthly budget amount |
| `conveniences` | Revise | Convert to explicit monthly subscriptions estimate |
| `spending_awareness` | Split | Budget style + impulse frequency + irregular annual costs |
| `lifestyle_debt` | Revise | Encourage debt account breakdown capture |
| `debt_breakdown` | Split | Move to debt accounts array model |
| `debt_payments` | Revise | Ask exact monthly minimum and extra payment |
| `investments_savings` | Keep | Keep with confidence prompt |
| `existing_accounts` | Revise | Convert to multi-select accounts |
| `investments_risk` | Keep | Keep behavioral prompt |
| `short_term_goals` | Revise | Allow multiple goals and target amounts |
| `financial_literacy` | Keep | Keep as calibration signal |
| `safety_net` | Revise | Ask exact emergency fund months + current liquid cash |

---

## 5) Suggested New Fields (data model additions)

## Household
- `relationshipStatus`: 'single' | 'dating_separate' | 'engaged' | 'married' | 'domestic_partner' | 'coparent'
- `financeMergeLevel`: 'separate' | 'split_bills' | 'mostly_combined' | 'fully_combined'
- `marriageTimeline`: 'none' | 'maybe' | '1to2' | '3to5' | 'already'
- `partnerIncomeConfidence`: 'estimated' | 'known'
- `partnerDebtMonthly`: number

## Transportation
- `transportMode`: 'transit' | 'own_paid' | 'finance' | 'lease' | 'company' | 'mixed'
- `carPaymentMonthly`: number
- `carInsuranceMonthly`: number
- `fuelMonthly`: number
- `maintenanceMonthly`: number
- `vehicleReplacementCycleYears`: number
- `leaseTermMonths`: number
- `leaseMileageCap`: number

## Spending behavior
- `budgetingStyle`: 'detailed' | 'loose' | 'balance_check' | 'none'
- `eatOutMealsPerWeek`: number
- `subscriptionMonthly`: number
- `impulseSpendFrequency`: 'rare' | 'monthly' | 'weekly'
- `annualIrregularCosts`: number

## Family/dependents
- `dependentsCount`: number
- `childcareMonthly`: number
- `firstChildTimeline`: 'none' | '1to2' | '3to5' | '5plus'
- `familySupportMonthly`: number

---

## 6) Conversation Design Rules for Better Data Quality

1. Ask one concept per step when amount precision matters.
2. Use ranges first, then optional exact amount follow-up.
3. Keep quick replies, but always allow typed override.
4. Use conditional follow-ups only when relevant (to avoid fatigue).
5. For high-impact costs (housing, transport, childcare), ask both category and amount.
6. Mark uncertain answers with confidence flags instead of forcing false precision.

---

## 7) Rollout Plan (most important to least)

## Phase 1 (Immediate)
- Relationship/partner expansion
- Transportation split (own/finance/lease + monthly costs)
- Spending behavior split (budget style + dining + subscriptions + irregular annual costs)

## Phase 2
- Dependents and childcare details
- Housing amount granularity
- Debt account-level detail

## Phase 3
- Advanced optimization preferences and risk tolerance enrichment

---

## 8) Acceptance Criteria for the New Intake

- Partner households capture legal status + merge level + partner income explicitly
- Transportation captures ownership model and monthly burden components
- Spending section captures both habits and numeric spend anchors
- Forecast variance decreases due to better expense input granularity
- Intake completion rate remains acceptable (goal: no more than +15% average completion time)

---

## 9) Recommended first implementation tickets

1. **Replace `relationship_status` with 4-step household module**
2. **Replace `lifestyle_transport` with 5-step vehicle cost module**
3. **Split `spending_awareness` into 5-step spending behavior module**
4. **Add model fields and parser support for new inputs**
5. **Update LivePreviewPanel to show new household/transport spend details**
6. **Add tests for new branching and parser normalization**
