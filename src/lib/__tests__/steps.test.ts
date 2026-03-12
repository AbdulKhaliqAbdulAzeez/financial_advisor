import { describe, expect, test } from 'vitest';
import type { StepId, UserProfile } from '../types';
import { DEFAULT_PROFILE } from '../types';
import { STEPS } from '../steps';

function profileWith(overrides: Partial<UserProfile>): Partial<UserProfile> {
  return { ...DEFAULT_PROFILE, ...overrides };
}

describe('Steps engine', () => {
  test('defines required step handlers for all steps', () => {
    const stepIds = Object.keys(STEPS) as StepId[];
    expect(stepIds.length).toBeGreaterThan(0);

    stepIds.forEach((stepId) => {
      const step = STEPS[stepId];
      expect(step.id).toBe(stepId);
      expect(typeof step.message).toBe('function');
      expect(typeof step.next).toBe('function');
      expect(typeof step.parse).toBe('function');
    });
  });

  test('handles move-intent branching correctly', () => {
    const movingInput = 'I am moving to a new city';
    const stayingInput = 'Staying put in my hometown';

    expect(STEPS.location_move_intent.next(movingInput, {})).toBe('location_destination');
    expect(STEPS.location_move_intent.next(stayingInput, {})).toBe('relationship_status');

    expect(STEPS.location_move_intent.parse(movingInput, {}).moveIntent).toBe(true);
    expect(STEPS.location_move_intent.parse(stayingInput, {}).moveIntent).toBe(false);
  });

  test('handles college branching correctly', () => {
    expect(STEPS.career_college.next('Yes, I am in college', {})).toBe('career_grad_school');
    expect(STEPS.career_college.next("No, I didn't go to college", {})).toBe('career_field');

    expect(STEPS.career_college.parse('college student', {}).wentToCollege).toBe(true);
    expect(STEPS.career_college.parse('did not go', {}).wentToCollege).toBe(false);
  });

  test('parses grad school intent levels', () => {
    expect(STEPS.career_grad_school.parse("Master's degree", {})).toEqual({
      pursuingGradSchool: true,
      gradLevel: 'masters',
    });
    expect(STEPS.career_grad_school.parse('Doctorate / PhD', {})).toEqual({
      pursuingGradSchool: true,
      gradLevel: 'doctorate',
    });
    expect(STEPS.career_grad_school.parse('Straight to work', {})).toEqual({
      pursuingGradSchool: false,
      gradLevel: 'none',
    });
  });

  test('branches salary confirmation and fills estimate fields', () => {
    const profile = profileWith({ currentCity: 'Jersey City, NJ', career: 'Information Technology' });
    expect(STEPS.career_salary_confirm.next('Enter a custom amount', profile)).toBe('career_salary_custom');
    expect(STEPS.career_salary_confirm.next('Use the estimate', profile)).toBe('salary_growth');

    const estimated = STEPS.career_salary_confirm.parse('Use the estimate', profile);
    expect(estimated.salaryConfirmed).toBe(true);
    expect((estimated.salary ?? 0)).toBeGreaterThan(0);
    expect((estimated.colMultiplier ?? 0)).toBeGreaterThan(0);
  });

  test('parses debt and savings quick-reply ranges', () => {
    expect(STEPS.lifestyle_debt.parse('No debt 🎉', {}).debtAmount).toBe(0);
    expect(STEPS.lifestyle_debt.parse('Under $10K', {}).debtAmount).toBe(7000);
    expect(STEPS.lifestyle_debt.parse('$10K – $30K', {}).debtAmount).toBe(20000);

    expect(STEPS.investments_savings.parse('Nothing yet', {}).savings).toBe(0);
    expect(STEPS.investments_savings.parse('Under $5K', {}).savings).toBe(2500);
    expect(STEPS.investments_savings.parse('$20K+', {}).savings).toBe(25000);
  });

  test('maps risk profile choices correctly', () => {
    expect(STEPS.investments_risk.parse('Sell to stop the bleeding 😨', {}).riskProfile).toBe('conservative');
    expect(STEPS.investments_risk.parse('Hold steady and wait 😐', {}).riskProfile).toBe('moderate');
    expect(STEPS.investments_risk.parse("Buy more — it's on sale! 🤑", {}).riskProfile).toBe('aggressive');
  });

  test('computes derived monthly expenses on safety-net step', () => {
    const profile = profileWith({
      currentCity: 'Jersey City, NJ',
      housing: 'solo_rent',
      transport: 'transit',
      food: 'mix',
      hobbies: 'everything',
      conveniences: 'basic_subs',
      healthInsurance: 'employer',
    });
    const parsed = STEPS.safety_net.parse('I have cash ready 💵', profile);

    expect(parsed.emergencyReady).toBe('cash');
    expect((parsed.derivedRent ?? 0)).toBeGreaterThan(0);
    expect((parsed.derivedMonthlyExpenses ?? 0)).toBeGreaterThan(0);
    expect((parsed.derivedHealthInsuranceCost ?? 0)).toBeGreaterThanOrEqual(0);
    expect(STEPS.safety_net.next('anything', profile)).toBe('done');
  });

  // -- Debt branching tests --
  test('debt branching: debt > 0 routes to debt_breakdown', () => {
    // Having debt → routes to breakdown
    expect(STEPS.lifestyle_debt.next('$10K – $30K', {})).toBe('debt_breakdown');
    expect(STEPS.lifestyle_debt.next('Under $10K', {})).toBe('debt_breakdown');
    expect(STEPS.lifestyle_debt.next('$30K+', {})).toBe('debt_breakdown');

    // No debt → skips to investments_savings
    expect(STEPS.lifestyle_debt.next('No debt 🎉', {})).toBe('investments_savings');
    expect(STEPS.lifestyle_debt.next('no debt at all', {})).toBe('investments_savings');
  });

  test('debt_breakdown routes to debt_payments, then to debt_account_details', () => {
    expect(STEPS.debt_breakdown.next('All student loans 🎓', {})).toBe('debt_payments');
    expect(STEPS.debt_payments.next('Just minimums', {})).toBe('debt_account_details');
  });

  // -- New question parsing tests --
  test('parses new personal info questions', () => {
    expect(STEPS.relationship_status.parse('With a partner 👫', {}).hasPartner).toBe(true);
    expect(STEPS.relationship_status.parse('Solo 🧍', {}).hasPartner).toBe(false);

    expect(STEPS.family_planning.parse('No kids planned 🚫', {}).kidsTimeline).toBe('none');
    expect(STEPS.family_planning.parse('Within 2–3 years', {}).kidsTimeline).toBe('2to3');
    expect(STEPS.family_planning.parse('Maybe in 5+ years', {}).kidsTimeline).toBe('5plus');
  });

  test('parses new career/income questions', () => {
    expect(STEPS.salary_growth.parse('Fast growth — promotions 🚀', {}).salaryGrowthRate).toBe('fast');
    expect(STEPS.salary_growth.parse('Mostly flat / public sector 📊', {}).salaryGrowthRate).toBe('flat');

    expect(STEPS.career_trajectory.parse('Management & leadership 👔', {}).careerTrajectory).toBe('management');
    expect(STEPS.career_company_type.parse('Startup / Scale-up 🚀', {}).careerCompanyType).toBe('startup');
    expect(STEPS.career_remote.parse('Fully remote 🏠', {}).remotePreference).toBe('remote');

    expect(STEPS.side_income.parse('No side income', {}).sideIncome).toBe(0);
    expect(STEPS.side_income.parse('$500–$2K/mo', {}).sideIncome).toBe(1000);

    expect(STEPS.employer_401k.parse('Yes, they match up to 6%', {}).employer401kMatch).toBe(0.06);
    expect(STEPS.employer_401k.parse('No match offered', {}).employer401kMatch).toBe(0);

    expect(STEPS.health_insurance.parse('Employer plan 🏥', {}).healthInsurance).toBe('employer');
    expect(STEPS.health_insurance.parse("Parents' plan until 26 👨‍👩‍👦", {}).healthInsurance).toBe('parents');
  });

  test('parses new lifestyle and goals questions', () => {
    expect(STEPS.spending_awareness.parse('I track everything 📊', {}).spendingAwareness).toBe('tracks');
    expect(STEPS.spending_awareness.parse('I have no idea where my money goes 😅', {}).spendingAwareness).toBe('unaware');

    expect(STEPS.existing_accounts.parse('I have a 401k started 🏦', {}).existingAccounts).toBe('401k');
    expect(STEPS.existing_accounts.parse('Nothing yet', {}).existingAccounts).toBe('none');

    expect(STEPS.short_term_goals.parse('Wedding 💍', {}).shortTermGoal).toBe('wedding');
    expect(STEPS.short_term_goals.parse('Nothing specific', {}).shortTermGoal).toBe('none');

    expect(STEPS.financial_literacy.parse('Total beginner 🐣', {}).financialLiteracy).toBe('beginner');
    expect(STEPS.financial_literacy.parse('Pretty savvy 🧠', {}).financialLiteracy).toBe('savvy');
  });

  test('walks a representative full path from intro to done (with debt)', () => {
    const sequence: Array<{ step: StepId; input: string }> = [
      { step: 'intro', input: "Let's build my future 🚀" },
      // Personal Info
      { step: 'age_retirement', input: '22, retire at 65' },
      { step: 'location_current', input: 'Jersey City, NJ' },
      { step: 'location_move_intent', input: 'Staying put 🏡' },
      { step: 'relationship_status', input: 'Solo 🧍' },
      { step: 'family_planning', input: 'No kids planned 🚫' },
      { step: 'family_support', input: 'No support obligations' },
      // Career & Income
      { step: 'career_college', input: 'Yes, in college / recent grad 🎓' },
      { step: 'career_grad_school', input: 'Straight to work 💼' },
      { step: 'career_field', input: 'Information Technology' },
      { step: 'career_salary_confirm', input: 'Use the estimate 📊' },
      { step: 'salary_growth', input: 'Steady raises 📈' },
      { step: 'career_trajectory', input: 'Individual contributor / specialist 🔬' },
      { step: 'career_company_type', input: 'Big Tech / Fortune 500 🏙️' },
      { step: 'career_remote', input: 'Hybrid (2–3 days/wk) 🔀' },
      { step: 'career_layoff_risk', input: 'Fairly secure — moderate risk ⚖️' },
      { step: 'career_industry_volatility', input: 'Somewhat cyclical 📊' },
      { step: 'career_unemployment_buffer', input: '3 months (standard)' },
      { step: 'side_income', input: 'No side income' },
      { step: 'employer_401k', input: 'Yes, they match up to 6%' },
      { step: 'employer_benefits', input: 'None of these' },
      { step: 'health_insurance', input: 'Employer plan 🏥' },
      // Lifestyle & Expenses
      { step: 'lifestyle_housing', input: 'Rent my own place 🔑' },
      { step: 'homeownership_goals', input: 'Someday, no rush 🤷' },
      { step: 'housing_monthly_amount', input: 'Use estimate ($1,200)' },
      { step: 'housing_utilities', input: '$150–$300/mo' },
      { step: 'housing_move_risk', input: 'Low — staying put' },
      { step: 'lifestyle_transport', input: 'Public transit 🚇' },
      { step: 'lifestyle_food', input: 'Mix of both 🌯' },
      { step: 'hobbies', input: 'A little of everything 🤹' },
      { step: 'conveniences', input: 'Just the basics (Music/TV) 📺' },
      { step: 'spending_budgeting_style', input: 'Check balance only' },
      { step: 'spending_dining_frequency', input: '2–4 meals' },
      { step: 'spending_subscription_amount', input: '$50–$150/mo' },
      { step: 'spending_impulse_frequency', input: 'Monthly' },
      { step: 'spending_irregular_costs', input: '$1,000–$4,000/yr' },
      // Debt & Savings (with debt → branches to breakdown + payments + account details)
      { step: 'lifestyle_debt', input: '$10K – $30K' },
      { step: 'debt_breakdown', input: 'All student loans 🎓' },
      { step: 'debt_payments', input: 'Just minimums' },
      { step: 'debt_account_details', input: 'Not sure — use estimates' },
      { step: 'investments_savings', input: 'Under $5K' },
      { step: 'existing_accounts', input: 'Nothing yet' },
      { step: 'investments_risk', input: 'Hold steady and wait 😐' },
      // Wealth-Building Preferences
      { step: 'wealth_tax_strategy', input: 'Not sure yet 🤷' },
      { step: 'wealth_liquidity_pref', input: 'Balanced approach ⚖️' },
      { step: 'wealth_auto_invest', input: "Haven't started investing yet 🌱" },
      // Goals & Wrap-up
      { step: 'short_term_goals', input: 'Nothing specific' },
      { step: 'financial_literacy', input: 'I know the basics 📖' },
      { step: 'safety_net', input: 'I have cash ready 💵' },
    ];

    let current: StepId = 'intro';
    let profile: Partial<UserProfile> = profileWith({});

    sequence.forEach(({ step, input }) => {
      expect(current).toBe(step);
      const parsed = STEPS[current].parse(input, profile);
      profile = { ...profile, ...parsed };
      current = STEPS[current].next(input, profile);
    });

    expect(current).toBe('done');
  });

  test('walks a no-debt path correctly (skips debt_breakdown and debt_payments)', () => {
    const sequence: Array<{ step: StepId; input: string }> = [
      { step: 'intro', input: "I'm ready!" },
      { step: 'age_retirement', input: '25, retire at 60' },
      { step: 'location_current', input: 'Austin, TX' },
      { step: 'location_move_intent', input: 'Staying put 🏡' },
      { step: 'relationship_status', input: 'With a partner 👫' },
      { step: 'relationship_finance_merge', input: 'Split major bills' },
      { step: 'relationship_marriage_timeline', input: 'Maybe' },
      { step: 'relationship_partner_income', input: '$80K+' },
      { step: 'relationship_partner_debt', input: 'No shared debt' },
      { step: 'family_planning', input: 'Maybe in 5+ years' },
      { step: 'family_support', input: 'Under $300/mo' },
      { step: 'career_college', input: "No, I didn't go to college" },
      // Skips career_grad_school
      { step: 'career_field', input: 'Sales' },
      { step: 'career_salary_confirm', input: 'Enter a custom amount ✏️' },
      { step: 'career_salary_custom', input: '$55,000' },
      { step: 'salary_growth', input: 'Steady raises 📈' },
      { step: 'career_trajectory', input: 'Management & leadership 👔' },
      { step: 'career_company_type', input: 'Startup / Scale-up 🚀' },
      { step: 'career_remote', input: 'Fully remote 🏠' },
      { step: 'career_layoff_risk', input: 'Very secure — low risk 🛡️' },
      { step: 'career_industry_volatility', input: 'Somewhat cyclical 📊' },
      { step: 'career_unemployment_buffer', input: '3 months (standard)' },
      { step: 'side_income', input: 'Under $500/mo' },
      { step: 'employer_401k', input: 'Not sure yet' },
      { step: 'employer_benefits', input: 'None of these' },
      { step: 'health_insurance', input: 'Employer plan 🏥' },
      { step: 'lifestyle_housing', input: 'Rent with roommates 🍕' },
      { step: 'homeownership_goals', input: 'Yes, within 5 years 🏠' },
      { step: 'housing_monthly_amount', input: 'Under $1,000/mo' },
      { step: 'housing_utilities', input: 'Under $150/mo' },
      { step: 'housing_move_risk', input: 'Medium — might move' },
      { step: 'lifestyle_transport', input: 'I already own a car ✅' },
      { step: 'transport_vehicle_payment', input: 'No payment' },
      { step: 'transport_running_costs', input: 'Moderate (~$450/mo)' },
      { step: 'transport_replacement_cycle', input: 'Every 7+ years' },
      { step: 'lifestyle_food', input: 'Strictly groceries 🛒' },
      { step: 'hobbies', input: 'Sports & Fitness 🏋️' },
      { step: 'conveniences', input: 'Strictly lean 🧘' },
      { step: 'spending_budgeting_style', input: 'Detailed category budget' },
      { step: 'spending_dining_frequency', input: '0–1 meals' },
      { step: 'spending_subscription_amount', input: 'Under $50/mo' },
      { step: 'spending_impulse_frequency', input: 'Rarely' },
      { step: 'spending_irregular_costs', input: 'Under $1,000/yr' },
      // No debt → skips debt_breakdown, debt_payments, and debt_account_details
      { step: 'lifestyle_debt', input: 'No debt 🎉' },
      { step: 'investments_savings', input: '$5K – $20K' },
      { step: 'existing_accounts', input: 'Brokerage / stocks 📈' },
      { step: 'investments_risk', input: "Buy more — it's on sale! 🤑" },
      { step: 'wealth_tax_strategy', input: 'Roth — tax-free later 🌱' },
      { step: 'wealth_liquidity_pref', input: 'Max investing — growth first 📈' },
      { step: 'wealth_auto_invest', input: 'Auto-invest (set and forget) 🤖' },
      { step: 'short_term_goals', input: 'Down payment on a house 🏠' },
      { step: 'financial_literacy', input: 'Pretty savvy 🧠' },
      { step: 'safety_net', input: "It's going on the card 💳" },
    ];

    let current: StepId = 'intro';
    let profile: Partial<UserProfile> = profileWith({});

    sequence.forEach(({ step, input }) => {
      expect(current).toBe(step);
      const parsed = STEPS[current].parse(input, profile);
      profile = { ...profile, ...parsed };
      current = STEPS[current].next(input, profile);
    });

    expect(current).toBe('done');
    // Verify key parsed fields
    expect(profile.hasPartner).toBe(true);
    expect(profile.debtAmount).toBe(0);
    expect(profile.existingAccounts).toBe('brokerage');
    expect(profile.shortTermGoal).toBe('house_down');
    expect(profile.homeTimeline).toBe('within5');
  });
});

// ============================================================
//  Phase 1 — Relationship/Household module
// ============================================================

describe('Phase 1 — Relationship module branching & parsing', () => {
  test('single user skips directly to family_planning', () => {
    const parsed = STEPS.relationship_status.parse('Single', {});
    expect(parsed.relationshipStatus).toBe('single');
    expect(parsed.hasPartner).toBe(false);

    const next = STEPS.relationship_status.next('Single', { ...parsed });
    expect(next).toBe('family_planning');
  });

  test('non-single user enters partner sub-flow', () => {
    const inputs = ['Dating (separate finances)', 'Engaged', 'Married / domestic partner', 'Co-parenting'];
    for (const input of inputs) {
      const parsed = STEPS.relationship_status.parse(input, {});
      expect(parsed.hasPartner).toBe(true);
      const next = STEPS.relationship_status.next(input, { ...parsed });
      expect(next).toBe('relationship_finance_merge');
    }
  });

  test('relationship_status parses all status options', () => {
    expect(STEPS.relationship_status.parse('Single', {}).relationshipStatus).toBe('single');
    expect(STEPS.relationship_status.parse('Dating (separate finances)', {}).relationshipStatus).toBe('dating_separate');
    expect(STEPS.relationship_status.parse('Engaged', {}).relationshipStatus).toBe('engaged');
    expect(STEPS.relationship_status.parse('Married / domestic partner', {}).relationshipStatus).toBe('married');
    expect(STEPS.relationship_status.parse('Co-parenting', {}).relationshipStatus).toBe('coparent');
  });

  test('finance_merge parses all merge levels', () => {
    expect(STEPS.relationship_finance_merge.parse('Fully separate', {}).financeMergeLevel).toBe('separate');
    expect(STEPS.relationship_finance_merge.parse('Split major bills', {}).financeMergeLevel).toBe('split_bills');
    expect(STEPS.relationship_finance_merge.parse('Mostly combined', {}).financeMergeLevel).toBe('mostly_combined');
    expect(STEPS.relationship_finance_merge.parse('Fully combined', {}).financeMergeLevel).toBe('fully_combined');

    // All partner steps set hasPartner = true
    expect(STEPS.relationship_finance_merge.parse('Fully separate', {}).hasPartner).toBe(true);
  });

  test('marriage_timeline parses all options', () => {
    expect(STEPS.relationship_marriage_timeline.parse('No', {}).marriageTimeline).toBe('none');
    expect(STEPS.relationship_marriage_timeline.parse('Maybe', {}).marriageTimeline).toBe('maybe');
    expect(STEPS.relationship_marriage_timeline.parse('Yes in 3–5 years', {}).marriageTimeline).toBe('3to5');
    expect(STEPS.relationship_marriage_timeline.parse('Yes in 1–2 years', {}).marriageTimeline).toBe('1to2');
    expect(STEPS.relationship_marriage_timeline.parse('Already married', {}).marriageTimeline).toBe('already');
  });

  test('partner_income parses range quick-replies', () => {
    const under40 = STEPS.relationship_partner_income.parse('Under $40K', {});
    expect(under40.partnerIncome).toBe(30000);
    expect(under40.partnerIncomeConfidence).toBe('known');

    const mid = STEPS.relationship_partner_income.parse('$40K–$80K', {});
    expect(mid.partnerIncome).toBe(60000);

    const high = STEPS.relationship_partner_income.parse('$80K+', {});
    expect(high.partnerIncome).toBe(95000);
  });

  test('partner_income parses custom dollar amount', () => {
    const parsed = STEPS.relationship_partner_income.parse('$72,000', {});
    expect(parsed.partnerIncome).toBe(72000);
    expect(parsed.partnerIncomeConfidence).toBe('known');
  });

  test('partner_income marks unsure answers as estimated', () => {
    const parsed = STEPS.relationship_partner_income.parse('Not sure (estimate)', {});
    expect(parsed.partnerIncomeConfidence).toBe('estimated');
    expect(parsed.partnerIncome).toBeGreaterThan(0);
  });

  test('partner_debt parses all options', () => {
    expect(STEPS.relationship_partner_debt.parse('No shared debt', {}).partnerDebtMonthly).toBe(0);
    expect(STEPS.relationship_partner_debt.parse('Under $300/mo', {}).partnerDebtMonthly).toBe(200);
    expect(STEPS.relationship_partner_debt.parse('$300–$800/mo', {}).partnerDebtMonthly).toBe(550);
    expect(STEPS.relationship_partner_debt.parse('$800+/mo', {}).partnerDebtMonthly).toBe(1000);
  });

  test('partner_debt zeros out when finances are separate and custom input given', () => {
    const parsed = STEPS.relationship_partner_debt.parse('$600/mo', { financeMergeLevel: 'separate' });
    expect(parsed.partnerDebtMonthly).toBe(0);
  });

  test('partner_debt uses custom amount when finances are shared', () => {
    const parsed = STEPS.relationship_partner_debt.parse('$600/mo', { financeMergeLevel: 'split_bills' });
    expect(parsed.partnerDebtMonthly).toBe(600);
  });

  test('finance_merge always routes to marriage_timeline', () => {
    expect(STEPS.relationship_finance_merge.next('Fully separate', {})).toBe('relationship_marriage_timeline');
  });

  test('marriage_timeline always routes to partner_income', () => {
    expect(STEPS.relationship_marriage_timeline.next('Already married', {})).toBe('relationship_partner_income');
  });

  test('partner_debt always routes to family_planning', () => {
    expect(STEPS.relationship_partner_debt.next('$800+/mo', {})).toBe('family_planning');
  });
});

// ============================================================
//  Phase 1 — Transport module
// ============================================================

describe('Phase 1 — Transport module branching & parsing', () => {
  test('transit user skips vehicle sub-steps', () => {
    const next = STEPS.lifestyle_transport.next('No car / transit 🚇', {});
    expect(next).toBe('lifestyle_food');
  });

  test('car user enters vehicle sub-flow', () => {
    for (const input of ['Own paid-off car ✅', 'Financed car 🚘', 'Leased car 📄', 'Company car 🏢']) {
      const next = STEPS.lifestyle_transport.next(input, {});
      expect(next).toBe('transport_vehicle_payment');
    }
  });

  test('lifestyle_transport parses all mode options', () => {
    expect(STEPS.lifestyle_transport.parse('No car / transit 🚇', {}).transportMode).toBe('transit');
    expect(STEPS.lifestyle_transport.parse('Own paid-off car ✅', {}).transportMode).toBe('own_paid');
    expect(STEPS.lifestyle_transport.parse('Financed car 🚘', {}).transportMode).toBe('finance');
    expect(STEPS.lifestyle_transport.parse('Leased car 📄', {}).transportMode).toBe('lease');
    expect(STEPS.lifestyle_transport.parse('Company car 🏢', {}).transportMode).toBe('company');
  });

  test('lifestyle_transport sets legacy transport field', () => {
    expect(STEPS.lifestyle_transport.parse('No car / transit 🚇', {}).transport).toBe('transit');
    expect(STEPS.lifestyle_transport.parse('Own paid-off car ✅', {}).transport).toBe('own_car');
    expect(STEPS.lifestyle_transport.parse('Financed car 🚘', {}).transport).toBe('car_finance');
  });

  test('vehicle_payment parses quick-reply ranges', () => {
    expect(STEPS.transport_vehicle_payment.parse('No payment', {}).carPaymentMonthly).toBe(0);
    expect(STEPS.transport_vehicle_payment.parse('Under $300/mo', {}).carPaymentMonthly).toBe(220);
    expect(STEPS.transport_vehicle_payment.parse('$300–$600/mo', {}).carPaymentMonthly).toBe(450);
    expect(STEPS.transport_vehicle_payment.parse('$600+/mo', {}).carPaymentMonthly).toBe(725);
  });

  test('vehicle_payment parses custom dollar amount', () => {
    expect(STEPS.transport_vehicle_payment.parse('$420/mo', {}).carPaymentMonthly).toBe(420);
  });

  test('running_costs parses preset levels', () => {
    const low = STEPS.transport_running_costs.parse('Low (~$250/mo)', {});
    expect(low.carInsuranceMonthly).toBe(110);
    expect(low.fuelMonthly).toBe(95);
    expect(low.maintenanceMonthly).toBe(45);

    const moderate = STEPS.transport_running_costs.parse('Moderate (~$450/mo)', {});
    expect(moderate.carInsuranceMonthly).toBe(170);
    expect(moderate.fuelMonthly).toBe(180);
    expect(moderate.maintenanceMonthly).toBe(100);

    const high = STEPS.transport_running_costs.parse('High (~$700/mo)', {});
    expect(high.carInsuranceMonthly).toBe(250);
    expect(high.fuelMonthly).toBe(280);
    expect(high.maintenanceMonthly).toBe(170);
  });

  test('running_costs parses three separate amounts', () => {
    const parsed = STEPS.transport_running_costs.parse('$180 insurance, $140 fuel, $70 maintenance', {});
    expect(parsed.carInsuranceMonthly).toBe(180);
    expect(parsed.fuelMonthly).toBe(140);
    expect(parsed.maintenanceMonthly).toBe(70);
  });

  test('running_costs splits a single total into proportions', () => {
    const parsed = STEPS.transport_running_costs.parse("I'll enter exact costs $500", {});
    expect(parsed.carInsuranceMonthly).toBe(Math.round(500 * 0.38));
    expect(parsed.fuelMonthly).toBe(Math.round(500 * 0.4));
    expect(parsed.maintenanceMonthly).toBe(Math.round(500 * 0.22));
  });

  test('running_costs routes lease users to lease_details', () => {
    expect(STEPS.transport_running_costs.next('Moderate', { transportMode: 'lease' })).toBe('transport_lease_details');
  });

  test('running_costs routes non-lease users to replacement_cycle', () => {
    expect(STEPS.transport_running_costs.next('Moderate', { transportMode: 'finance' })).toBe('transport_replacement_cycle');
    expect(STEPS.transport_running_costs.next('Moderate', { transportMode: 'own_paid' })).toBe('transport_replacement_cycle');
  });

  test('lease_details parses standard formats', () => {
    const parsed = STEPS.transport_lease_details.parse('36 months / 12k mi', {});
    expect(parsed.leaseTermMonths).toBe(36);
    expect(parsed.leaseMileageCap).toBe(12000);
  });

  test('lease_details uses defaults for unsure input', () => {
    const parsed = STEPS.transport_lease_details.parse('Not sure', {});
    expect(parsed.leaseTermMonths).toBe(36);
    expect(parsed.leaseMileageCap).toBe(12000);
  });

  test('replacement_cycle parses all options', () => {
    expect(STEPS.transport_replacement_cycle.parse('Every 3 years', {}).vehicleReplacementCycleYears).toBe(3);
    expect(STEPS.transport_replacement_cycle.parse('Every 4–6 years', {}).vehicleReplacementCycleYears).toBe(5);
    expect(STEPS.transport_replacement_cycle.parse('Every 7+ years', {}).vehicleReplacementCycleYears).toBe(8);
    expect(STEPS.transport_replacement_cycle.parse('Only when needed', {}).vehicleReplacementCycleYears).toBe(8);
  });

  test('replacement_cycle always routes to lifestyle_food', () => {
    expect(STEPS.transport_replacement_cycle.next('Every 3 years', {})).toBe('lifestyle_food');
  });

  test('walks lease path through transport_lease_details', () => {
    const sequence: Array<{ step: StepId; input: string }> = [
      { step: 'lifestyle_transport', input: 'Leased car 📄' },
      { step: 'transport_vehicle_payment', input: '$380/mo' },
      { step: 'transport_running_costs', input: 'Moderate (~$450/mo)' },
      { step: 'transport_lease_details', input: '24 months / 10k mi' },
      { step: 'transport_replacement_cycle', input: 'Every 3 years' },
    ];

    let current: StepId = 'lifestyle_transport';
    let profile: Partial<UserProfile> = profileWith({});

    sequence.forEach(({ step, input }) => {
      expect(current).toBe(step);
      const parsed = STEPS[current].parse(input, profile);
      profile = { ...profile, ...parsed };
      current = STEPS[current].next(input, profile);
    });

    expect(current).toBe('lifestyle_food');
    expect(profile.transportMode).toBe('lease');
    expect(profile.carPaymentMonthly).toBe(380);
    expect(profile.leaseTermMonths).toBe(24);
    expect(profile.leaseMileageCap).toBe(10000);
    expect(profile.vehicleReplacementCycleYears).toBe(3);
  });
});

// ============================================================
//  Phase 1 — Spending behavior module
// ============================================================

describe('Phase 1 — Spending module parsing', () => {
  test('budgeting_style parses all options and derives spending_awareness', () => {
    const detailed = STEPS.spending_budgeting_style.parse('Detailed category budget', {});
    expect(detailed.budgetingStyle).toBe('detailed');
    expect(detailed.spendingAwareness).toBe('tracks');

    const loose = STEPS.spending_budgeting_style.parse('Loose monthly target', {});
    expect(loose.budgetingStyle).toBe('loose');
    expect(loose.spendingAwareness).toBe('occasional');

    const balance = STEPS.spending_budgeting_style.parse('Check balance only', {});
    expect(balance.budgetingStyle).toBe('balance_check');
    expect(balance.spendingAwareness).toBe('occasional');

    const none = STEPS.spending_budgeting_style.parse('No tracking', {});
    expect(none.budgetingStyle).toBe('none');
    expect(none.spendingAwareness).toBe('unaware');
  });

  test('dining_frequency parses range options', () => {
    expect(STEPS.spending_dining_frequency.parse('0–1 meals', {}).eatOutMealsPerWeek).toBe(1);
    expect(STEPS.spending_dining_frequency.parse('2–4 meals', {}).eatOutMealsPerWeek).toBe(3);
    expect(STEPS.spending_dining_frequency.parse('5–7 meals', {}).eatOutMealsPerWeek).toBe(6);
    expect(STEPS.spending_dining_frequency.parse('8+ meals', {}).eatOutMealsPerWeek).toBe(9);
  });

  test('dining_frequency derives food type from meal count', () => {
    expect(STEPS.spending_dining_frequency.parse('0–1 meals', {}).food).toBe('strict_groceries');
    expect(STEPS.spending_dining_frequency.parse('2–4 meals', {}).food).toBe('mix');
    expect(STEPS.spending_dining_frequency.parse('8+ meals', {}).food).toBe('delivery_heavy');
  });

  test('subscription_amount parses range options', () => {
    expect(STEPS.spending_subscription_amount.parse('Under $50/mo', {}).subscriptionMonthly).toBe(35);
    expect(STEPS.spending_subscription_amount.parse('$50–$150/mo', {}).subscriptionMonthly).toBe(95);
    expect(STEPS.spending_subscription_amount.parse('$150+/mo', {}).subscriptionMonthly).toBe(185);
  });

  test('subscription_amount parses custom dollar value', () => {
    expect(STEPS.spending_subscription_amount.parse('$85/mo', {}).subscriptionMonthly).toBe(85);
  });

  test('subscription_amount derives conveniences tier', () => {
    expect(STEPS.spending_subscription_amount.parse('Under $50/mo', {}).conveniences).toBe('lean');
    expect(STEPS.spending_subscription_amount.parse('$50–$150/mo', {}).conveniences).toBe('basic_subs');
    expect(STEPS.spending_subscription_amount.parse('$150+/mo', {}).conveniences).toBe('heavy_delivery');
  });

  test('impulse_frequency parses all options', () => {
    expect(STEPS.spending_impulse_frequency.parse('Rarely', {}).impulseSpendFrequency).toBe('rare');
    expect(STEPS.spending_impulse_frequency.parse('Monthly', {}).impulseSpendFrequency).toBe('monthly');
    expect(STEPS.spending_impulse_frequency.parse('Weekly', {}).impulseSpendFrequency).toBe('weekly');
  });

  test('impulse_frequency derives spending_awareness', () => {
    expect(STEPS.spending_impulse_frequency.parse('Rarely', {}).spendingAwareness).toBe('tracks');
    expect(STEPS.spending_impulse_frequency.parse('Monthly', {}).spendingAwareness).toBe('occasional');
    expect(STEPS.spending_impulse_frequency.parse('Weekly', {}).spendingAwareness).toBe('unaware');
  });

  test('irregular_costs parses all options', () => {
    expect(STEPS.spending_irregular_costs.parse('Under $1,000/yr', {}).annualIrregularCosts).toBe(800);
    expect(STEPS.spending_irregular_costs.parse('$1,000–$4,000/yr', {}).annualIrregularCosts).toBe(2500);
    expect(STEPS.spending_irregular_costs.parse('$4,000+/yr', {}).annualIrregularCosts).toBe(5000);
    expect(STEPS.spending_irregular_costs.parse('Not sure', {}).annualIrregularCosts).toBe(1500);
  });

  test('irregular_costs parses custom dollar value', () => {
    expect(STEPS.spending_irregular_costs.parse('$2,500/year', {}).annualIrregularCosts).toBe(2500);
  });

  test('spending module step routing is correct', () => {
    expect(STEPS.spending_budgeting_style.next('anything', {})).toBe('spending_dining_frequency');
    expect(STEPS.spending_dining_frequency.next('anything', {})).toBe('spending_subscription_amount');
    expect(STEPS.spending_subscription_amount.next('anything', {})).toBe('spending_impulse_frequency');
    expect(STEPS.spending_impulse_frequency.next('anything', {})).toBe('spending_irregular_costs');
    expect(STEPS.spending_irregular_costs.next('anything', {})).toBe('lifestyle_debt');
  });
});

// ============================================================
//  Phase 2 — Dependents / Family Module
// ============================================================

describe('Phase 2 — Family / Dependents Module', () => {
  // -- Branching from family_planning --
  test('family_planning routes "already" to dependents_count', () => {
    expect(STEPS.family_planning.next('Already have kids', {})).toBe('family_dependents_count');
  });

  test('family_planning routes "already" using profile kidsTimeline', () => {
    expect(STEPS.family_planning.next('anything', profileWith({ kidsTimeline: 'already' }))).toBe('family_dependents_count');
  });

  test('family_planning routes "none" to family_support', () => {
    expect(STEPS.family_planning.next('No kids planned 🚫', {})).toBe('family_support');
  });

  test('family_planning routes "5plus" to family_support', () => {
    expect(STEPS.family_planning.next('Maybe in 5+ years', {})).toBe('family_support');
  });

  test('family_planning routes "2to3" to family_support', () => {
    expect(STEPS.family_planning.next('Within 2–3 years', {})).toBe('family_support');
  });

  // -- family_dependents_count --
  test('dependents_count parses quick reply options', () => {
    expect(STEPS.family_dependents_count.parse('1', {}).dependentsCount).toBe(1);
    expect(STEPS.family_dependents_count.parse('2', {}).dependentsCount).toBe(2);
    expect(STEPS.family_dependents_count.parse('3', {}).dependentsCount).toBe(3);
    expect(STEPS.family_dependents_count.parse('4+', {}).dependentsCount).toBe(4);
  });

  test('dependents_count routes to childcare', () => {
    expect(STEPS.family_dependents_count.next('2', {})).toBe('family_childcare');
  });

  // -- family_childcare --
  test('childcare parses "no" option', () => {
    expect(STEPS.family_childcare.parse('No childcare needed', {}).childcareMonthly).toBe(0);
  });

  test('childcare parses part-time option', () => {
    expect(STEPS.family_childcare.parse('Part-time (~$600/mo)', {}).childcareMonthly).toBe(600);
  });

  test('childcare parses full-time option', () => {
    expect(STEPS.family_childcare.parse('Full-time (~$1,300/mo)', {}).childcareMonthly).toBe(1300);
  });

  test('childcare parses high-cost option', () => {
    expect(STEPS.family_childcare.parse('$2,000+/mo', {}).childcareMonthly).toBe(2200);
  });

  test('childcare parses custom dollar amount', () => {
    expect(STEPS.family_childcare.parse('$1,400/mo', {}).childcareMonthly).toBe(1400);
  });

  test('childcare routes to family_support', () => {
    expect(STEPS.family_childcare.next('anything', {})).toBe('family_support');
  });

  // -- family_support --
  test('family_support parses "no" option', () => {
    expect(STEPS.family_support.parse('No support obligations', {}).familySupportMonthly).toBe(0);
  });

  test('family_support parses range options', () => {
    expect(STEPS.family_support.parse('Under $300/mo', {}).familySupportMonthly).toBe(200);
    expect(STEPS.family_support.parse('$300–$800/mo', {}).familySupportMonthly).toBe(550);
    expect(STEPS.family_support.parse('$800+/mo', {}).familySupportMonthly).toBe(1000);
  });

  test('family_support parses custom dollar amount', () => {
    expect(STEPS.family_support.parse('$200/mo to parents', {}).familySupportMonthly).toBe(200);
  });

  test('family_support routes to career_college', () => {
    expect(STEPS.family_support.next('anything', {})).toBe('career_college');
  });

  // -- Full path walks --
  test('already-has-kids path walks all family sub-steps', () => {
    const path: StepId[] = [];
    let step: StepId = 'family_planning';
    const p = profileWith({});
    let profile = { ...p };

    while (step !== 'career_college') {
      path.push(step);
      const parsed = STEPS[step].parse(
        step === 'family_planning' ? 'Already have kids'
          : step === 'family_dependents_count' ? '2'
          : step === 'family_childcare' ? 'Full-time (~$1,300/mo)'
          : 'No support obligations',
        profile,
      );
      profile = { ...profile, ...parsed };
      step = STEPS[step].next(
        step === 'family_planning' ? 'Already have kids'
          : step === 'family_dependents_count' ? '2'
          : step === 'family_childcare' ? 'Full-time (~$1,300/mo)'
          : 'No support obligations',
        profile,
      );
    }

    expect(path).toEqual([
      'family_planning',
      'family_dependents_count',
      'family_childcare',
      'family_support',
    ]);
    expect(profile.kidsTimeline).toBe('already');
    expect(profile.dependentsCount).toBe(2);
    expect(profile.childcareMonthly).toBe(1300);
    expect(profile.familySupportMonthly).toBe(0);
  });

  test('no-kids path skips dependents/childcare', () => {
    const path: StepId[] = [];
    let step: StepId = 'family_planning';
    let profile = profileWith({});

    while (step !== 'career_college') {
      path.push(step);
      const parsed = STEPS[step].parse(
        step === 'family_planning' ? 'No kids planned 🚫' : 'No support obligations',
        profile,
      );
      profile = { ...profile, ...parsed };
      step = STEPS[step].next(
        step === 'family_planning' ? 'No kids planned 🚫' : 'No support obligations',
        profile,
      );
    }

    expect(path).toEqual(['family_planning', 'family_support']);
    expect(profile.kidsTimeline).toBe('none');
  });
});

// ============================================================
//  Phase 2 — Housing Granularity Module
// ============================================================

describe('Phase 2 — Housing Granularity Module', () => {
  test('homeownership_goals routes to housing_monthly_amount', () => {
    expect(STEPS.homeownership_goals.next('Someday, no rush 🤷', {})).toBe('housing_monthly_amount');
  });

  // -- housing_monthly_amount --
  test('housing_monthly_amount parses "use estimate" option', () => {
    expect(STEPS.housing_monthly_amount.parse('Use estimate ($1,200)', {}).housingMonthly).toBe(0);
  });

  test('housing_monthly_amount parses range options', () => {
    expect(STEPS.housing_monthly_amount.parse('Under $1,000/mo', {}).housingMonthly).toBe(800);
    expect(STEPS.housing_monthly_amount.parse('$1,000–$2,000/mo', {}).housingMonthly).toBe(1500);
    expect(STEPS.housing_monthly_amount.parse('$2,000+/mo', {}).housingMonthly).toBe(2400);
  });

  test('housing_monthly_amount parses custom dollar amount', () => {
    expect(STEPS.housing_monthly_amount.parse('$1,450/mo', {}).housingMonthly).toBe(1450);
  });

  test('housing_monthly_amount routes to housing_utilities', () => {
    expect(STEPS.housing_monthly_amount.next('anything', {})).toBe('housing_utilities');
  });

  // -- housing_utilities --
  test('housing_utilities parses "included in rent" option', () => {
    const result = STEPS.housing_utilities.parse('Included in rent', {});
    expect(result.utilitiesMonthly).toBe(0);
    expect(result.internetMonthly).toBe(0);
    expect(result.parkingMonthly).toBe(0);
  });

  test('housing_utilities parses range options', () => {
    const under = STEPS.housing_utilities.parse('Under $150/mo', {});
    expect(under.utilitiesMonthly).toBe(80);
    expect(under.internetMonthly).toBe(55);

    const mid = STEPS.housing_utilities.parse('$150–$300/mo', {});
    expect(mid.utilitiesMonthly).toBe(130);

    const high = STEPS.housing_utilities.parse('$300+/mo', {});
    expect(high.utilitiesMonthly).toBe(200);
  });

  test('housing_utilities parses multiple numbers', () => {
    const result = STEPS.housing_utilities.parse('$120 utilities, $70 internet', {});
    expect(result.utilitiesMonthly).toBe(120);
    expect(result.internetMonthly).toBe(70);
  });

  test('housing_utilities routes to housing_move_risk', () => {
    expect(STEPS.housing_utilities.next('anything', {})).toBe('housing_move_risk');
  });

  // -- housing_move_risk --
  test('housing_move_risk parses all options', () => {
    expect(STEPS.housing_move_risk.parse('Low — staying put', {}).housingMoveRisk).toBe('low');
    expect(STEPS.housing_move_risk.parse('Medium — might move', {}).housingMoveRisk).toBe('medium');
    expect(STEPS.housing_move_risk.parse('High — actively planning to move', {}).housingMoveRisk).toBe('high');
  });

  test('housing_move_risk routes to lifestyle_transport', () => {
    expect(STEPS.housing_move_risk.next('anything', {})).toBe('lifestyle_transport');
  });

  // -- Full path walk --
  test('housing granularity full path walk', () => {
    const path: StepId[] = [];
    let step: StepId = 'homeownership_goals';
    let profile = profileWith({});

    while (step !== 'lifestyle_transport') {
      path.push(step);
      const input =
        step === 'homeownership_goals' ? 'Someday, no rush 🤷'
          : step === 'housing_monthly_amount' ? '$1,450/mo'
          : step === 'housing_utilities' ? '$150–$300/mo'
          : 'Low — staying put';
      const parsed = STEPS[step].parse(input, profile);
      profile = { ...profile, ...parsed };
      step = STEPS[step].next(input, profile);
    }

    expect(path).toEqual([
      'homeownership_goals',
      'housing_monthly_amount',
      'housing_utilities',
      'housing_move_risk',
    ]);
    expect(profile.housingMonthly).toBe(1450);
    expect(profile.utilitiesMonthly).toBe(130);
    expect(profile.housingMoveRisk).toBe('low');
  });
});

// ============================================================
//  Phase 2 — Debt Account Details Module
// ============================================================

describe('Phase 2 — Debt Account Details Module', () => {
  test('debt_payments routes to debt_account_details', () => {
    expect(STEPS.debt_payments.next('Just minimums', {})).toBe('debt_account_details');
  });

  test('debt_account_details routes to investments_savings', () => {
    expect(STEPS.debt_account_details.next('Not sure — use estimates', {})).toBe('investments_savings');
  });

  // -- Skip / use estimates --
  test('debt_account_details generates default accounts when skipped', () => {
    const result = STEPS.debt_account_details.parse('Not sure — use estimates', profileWith({ debtAmount: 25000, debtBreakdown: 'student' }));
    expect(result.debtAccounts).toBeDefined();
    expect(result.debtAccounts!.length).toBe(1);
    expect(result.debtAccounts![0].type).toBe('student');
    expect(result.debtAccounts![0].balance).toBe(25000);
    expect(result.debtAccounts![0].apr).toBeCloseTo(0.055, 3);
    expect(result.debtAccounts![0].minimumPayment).toBeGreaterThan(0);
  });

  test('debt_account_details generates mixed accounts when skipped', () => {
    const result = STEPS.debt_account_details.parse("Don't know", profileWith({ debtAmount: 30000, debtBreakdown: 'mixed' }));
    expect(result.debtAccounts!.length).toBe(2);
    expect(result.debtAccounts![0].type).toBe('student');
    expect(result.debtAccounts![1].type).toBe('credit_card');
    expect(result.debtAccounts![0].balance + result.debtAccounts![1].balance).toBe(30000);
  });

  // -- Single APR --
  test('debt_account_details parses single APR', () => {
    const result = STEPS.debt_account_details.parse('5.5% APR', profileWith({ debtAmount: 20000, debtBreakdown: 'student' }));
    expect(result.debtAccounts!.length).toBe(1);
    expect(result.debtAccounts![0].apr).toBeCloseTo(0.055, 3);
    expect(result.debtAccounts![0].balance).toBe(20000);
  });

  test('debt_account_details treats high APR as credit card type', () => {
    const result = STEPS.debt_account_details.parse('24%', profileWith({ debtAmount: 5000, debtBreakdown: 'credit_card' }));
    expect(result.debtAccounts![0].type).toBe('credit_card');
    expect(result.debtAccounts![0].apr).toBeCloseTo(0.24, 2);
  });

  // -- Multiple accounts --
  test('debt_account_details parses multiple accounts', () => {
    const result = STEPS.debt_account_details.parse(
      '$15K at 5.5%, $5K at 24%',
      profileWith({ debtAmount: 20000, debtBreakdown: 'mixed' }),
    );
    expect(result.debtAccounts!.length).toBe(2);
    expect(result.debtAccounts![0].balance).toBe(15000);
    expect(result.debtAccounts![0].apr).toBeCloseTo(0.055, 3);
    expect(result.debtAccounts![1].balance).toBe(5000);
    expect(result.debtAccounts![1].apr).toBeCloseTo(0.24, 2);
    expect(result.debtAccounts![1].type).toBe('credit_card');
  });

  // -- Quick reply options --
  test('debt_account_details parses federal student loan quick reply', () => {
    const result = STEPS.debt_account_details.parse('~5–6% (federal)', profileWith({ debtAmount: 28000, debtBreakdown: 'student' }));
    expect(result.debtAccounts!.length).toBe(1);
    expect(result.debtAccounts![0].apr).toBeCloseTo(0.05, 1);
  });

  test('debt_account_details parses credit card range quick reply', () => {
    const result = STEPS.debt_account_details.parse('~20–24% APR', profileWith({ debtAmount: 8000, debtBreakdown: 'credit_card' }));
    expect(result.debtAccounts!.length).toBe(1);
    expect(result.debtAccounts![0].apr).toBeCloseTo(0.20, 1);
  });

  test('debt_account_details generates car loan defaults', () => {
    const result = STEPS.debt_account_details.parse('Not sure — use estimates', profileWith({ debtAmount: 15000, debtBreakdown: 'car' }));
    expect(result.debtAccounts![0].type).toBe('car');
    expect(result.debtAccounts![0].apr).toBeCloseTo(0.065, 3);
  });

  // -- Full debt path walk --
  test('debt detail full path walk with account details', () => {
    const path: StepId[] = [];
    let step: StepId = 'lifestyle_debt';
    let profile = profileWith({});

    while (step !== 'investments_savings') {
      path.push(step);
      const input =
        step === 'lifestyle_debt' ? '$25,000 in student loans'
          : step === 'debt_breakdown' ? 'All student loans 🎓'
          : step === 'debt_payments' ? 'Just minimums'
          : '5.5% APR';
      const parsed = STEPS[step].parse(input, profile);
      profile = { ...profile, ...parsed };
      step = STEPS[step].next(input, profile);
    }

    expect(path).toEqual([
      'lifestyle_debt',
      'debt_breakdown',
      'debt_payments',
      'debt_account_details',
    ]);
    expect(profile.debtAmount).toBe(25000);
    expect(profile.debtBreakdown).toBe('student');
    expect(profile.debtPaymentPhase).toBe('minimum');
    expect(profile.debtAccounts!.length).toBe(1);
    expect(profile.debtAccounts![0].apr).toBeCloseTo(0.055, 3);
  });
});

// ============================================================
//  Phase 3 — Career Risk Assessment Module
// ============================================================

describe('Phase 3 — Career Risk Assessment Module', () => {
  test('career_remote routes to career_layoff_risk', () => {
    expect(STEPS.career_remote.next('Hybrid', {})).toBe('career_layoff_risk');
  });

  test('career_remote parses commute cost for non-remote', () => {
    const hybrid = STEPS.career_remote.parse('Hybrid (2–3 days/wk) 🔀', {});
    expect(hybrid.remotePreference).toBe('hybrid');
    expect(hybrid.commuteMonthly).toBe(150);

    const office = STEPS.career_remote.parse('In-office / on-site 🏢', {});
    expect(office.commuteMonthly).toBe(280);

    const remote = STEPS.career_remote.parse('Fully remote 🏠', {});
    expect(remote.commuteMonthly).toBe(0);
  });

  test('career_layoff_risk routes to career_industry_volatility', () => {
    expect(STEPS.career_layoff_risk.next('Very secure', {})).toBe('career_industry_volatility');
  });

  test('career_layoff_risk parses risk levels', () => {
    expect(STEPS.career_layoff_risk.parse('Very secure — low risk 🛡️', {}).layoffRiskPerception).toBe('low');
    expect(STEPS.career_layoff_risk.parse('Fairly secure — moderate risk ⚖️', {}).layoffRiskPerception).toBe('moderate');
    expect(STEPS.career_layoff_risk.parse('Uncertain — higher risk ⚠️', {}).layoffRiskPerception).toBe('high');
  });

  test('career_industry_volatility routes to career_unemployment_buffer', () => {
    expect(STEPS.career_industry_volatility.next('Stable', {})).toBe('career_unemployment_buffer');
  });

  test('career_industry_volatility parses volatility levels', () => {
    expect(STEPS.career_industry_volatility.parse('Very stable (healthcare, gov) 🏛️', {}).industryVolatility).toBe('stable');
    expect(STEPS.career_industry_volatility.parse('Somewhat cyclical 📊', {}).industryVolatility).toBe('moderate');
    expect(STEPS.career_industry_volatility.parse('Volatile (startup, crypto, oil) 🎢', {}).industryVolatility).toBe('volatile');
  });

  test('career_unemployment_buffer routes to side_income', () => {
    expect(STEPS.career_unemployment_buffer.next('3 months', {})).toBe('side_income');
  });

  test('career_unemployment_buffer parses month counts', () => {
    expect(STEPS.career_unemployment_buffer.parse('3 months (standard)', {}).unemploymentBufferMonths).toBe(3);
    expect(STEPS.career_unemployment_buffer.parse('6 months (cautious)', {}).unemploymentBufferMonths).toBe(6);
    expect(STEPS.career_unemployment_buffer.parse('9+ months (very cautious)', {}).unemploymentBufferMonths).toBe(9);
    expect(STEPS.career_unemployment_buffer.parse('12', {}).unemploymentBufferMonths).toBe(12);
  });

  test('career risk path walk: remote → layoff_risk → industry_volatility → unemployment_buffer → side_income', () => {
    const path: StepId[] = [];
    let step: StepId = 'career_remote';
    let profile = profileWith({ career: 'Software Engineering' });

    while (step !== 'side_income') {
      path.push(step);
      const input =
        step === 'career_remote' ? 'Hybrid (2–3 days/wk) 🔀'
          : step === 'career_layoff_risk' ? 'Fairly secure — moderate risk ⚖️'
          : step === 'career_industry_volatility' ? 'Somewhat cyclical 📊'
          : '6 months (cautious)';
      const parsed = STEPS[step].parse(input, profile);
      profile = { ...profile, ...parsed };
      step = STEPS[step].next(input, profile);
    }

    expect(path).toEqual([
      'career_remote',
      'career_layoff_risk',
      'career_industry_volatility',
      'career_unemployment_buffer',
    ]);
    expect(profile.remotePreference).toBe('hybrid');
    expect(profile.commuteMonthly).toBe(150);
    expect(profile.layoffRiskPerception).toBe('moderate');
    expect(profile.industryVolatility).toBe('moderate');
    expect(profile.unemploymentBufferMonths).toBe(6);
  });
});

// ============================================================
//  Phase 3 — Wealth-Building Preferences Module
// ============================================================

describe('Phase 3 — Wealth-Building Preferences Module', () => {
  test('investments_risk routes to wealth_tax_strategy', () => {
    expect(STEPS.investments_risk.next('Hold steady', {})).toBe('wealth_tax_strategy');
  });

  test('wealth_tax_strategy routes to wealth_liquidity_pref', () => {
    expect(STEPS.wealth_tax_strategy.next('Roth', {})).toBe('wealth_liquidity_pref');
  });

  test('wealth_tax_strategy parses preferences', () => {
    expect(STEPS.wealth_tax_strategy.parse('Traditional — tax break now 📉', {}).taxStrategyPreference).toBe('traditional');
    expect(STEPS.wealth_tax_strategy.parse('Roth — tax-free later 🌱', {}).taxStrategyPreference).toBe('roth');
    expect(STEPS.wealth_tax_strategy.parse('Mix of both ⚖️', {}).taxStrategyPreference).toBe('balanced');
    expect(STEPS.wealth_tax_strategy.parse('Not sure yet 🤷', {}).taxStrategyPreference).toBe('unsure');
  });

  test('wealth_liquidity_pref routes to wealth_auto_invest', () => {
    expect(STEPS.wealth_liquidity_pref.next('Balanced', {})).toBe('wealth_auto_invest');
  });

  test('wealth_liquidity_pref parses preferences', () => {
    expect(STEPS.wealth_liquidity_pref.parse('Max investing — growth first 📈', {}).liquidityPreference).toBe('max_invest');
    expect(STEPS.wealth_liquidity_pref.parse('Balanced approach ⚖️', {}).liquidityPreference).toBe('balanced');
    expect(STEPS.wealth_liquidity_pref.parse('Keep more cash on hand 💵', {}).liquidityPreference).toBe('cash_heavy');
  });

  test('wealth_auto_invest routes to short_term_goals', () => {
    expect(STEPS.wealth_auto_invest.next('Auto', {})).toBe('short_term_goals');
  });

  test('wealth_auto_invest parses behavior', () => {
    expect(STEPS.wealth_auto_invest.parse('Auto-invest (set and forget) 🤖', {}).autoInvestBehavior).toBe('auto');
    expect(STEPS.wealth_auto_invest.parse('Manual (I choose timing) 🎯', {}).autoInvestBehavior).toBe('manual');
    expect(STEPS.wealth_auto_invest.parse("Haven't started investing yet 🌱", {}).autoInvestBehavior).toBe('not_yet');
  });

  test('wealth path walk: investments_risk → tax → liquidity → auto → short_term_goals', () => {
    const path: StepId[] = [];
    let step: StepId = 'investments_risk';
    let profile = profileWith({ riskProfile: 'moderate' });

    while (step !== 'short_term_goals') {
      path.push(step);
      const input =
        step === 'investments_risk' ? 'Hold steady and wait 😐'
          : step === 'wealth_tax_strategy' ? 'Roth — tax-free later 🌱'
          : step === 'wealth_liquidity_pref' ? 'Balanced approach ⚖️'
          : 'Auto-invest (set and forget) 🤖';
      const parsed = STEPS[step].parse(input, profile);
      profile = { ...profile, ...parsed };
      step = STEPS[step].next(input, profile);
    }

    expect(path).toEqual([
      'investments_risk',
      'wealth_tax_strategy',
      'wealth_liquidity_pref',
      'wealth_auto_invest',
    ]);
    expect(profile.riskProfile).toBe('moderate');
    expect(profile.taxStrategyPreference).toBe('roth');
    expect(profile.liquidityPreference).toBe('balanced');
    expect(profile.autoInvestBehavior).toBe('auto');
  });
});

// ============================================================
//  Phase 3 — Step Revision Enrichments
// ============================================================

describe('Phase 3 — Step Revision Enrichments', () => {
  // age_retirement — confidence parsing
  test('age_retirement parses confidence from "definitely" as firm', () => {
    const result = STEPS.age_retirement.parse('22, definitely retire at 65', {});
    expect(result.age).toBe(22);
    expect(result.retirementAge).toBe(65);
    expect(result.retirementAgeConfidence).toBe('firm');
  });

  test('age_retirement parses confidence from "maybe" as unsure', () => {
    const result = STEPS.age_retirement.parse('22, maybe around 60', {});
    expect(result.retirementAgeConfidence).toBe('unsure');
  });

  test('age_retirement defaults to flexible confidence', () => {
    const result = STEPS.age_retirement.parse('22, retire at 65', {});
    expect(result.retirementAgeConfidence).toBe('flexible');
  });

  // side_income — stability parsing
  test('side_income parses stability as stable from context', () => {
    const result = STEPS.side_income.parse('$1,000/mo stable freelancing', {});
    expect(result.sideIncome).toBe(1000);
    expect(result.sideIncomeStability).toBe('stable');
  });

  test('side_income parses stability as seasonal', () => {
    const result = STEPS.side_income.parse('$500/mo summer only, seasonal', {});
    expect(result.sideIncome).toBe(500);
    expect(result.sideIncomeStability).toBe('seasonal');
  });

  test('side_income defaults stability to variable from quick reply', () => {
    const result = STEPS.side_income.parse('Under $500/mo', {});
    expect(result.sideIncomeStability).toBe('variable');
  });

  // employer_401k — vesting parsing
  test('employer_401k parses vesting schedule', () => {
    const result = STEPS.employer_401k.parse('Yes 6% match, 4 year vest', {});
    expect(result.employer401kMatch).toBe(0.06);
    expect(result.vestingScheduleYears).toBe(4);
  });

  test('employer_401k parses immediate vesting', () => {
    const result = STEPS.employer_401k.parse('Yes 6% match, immediate vesting', {});
    expect(result.employer401kMatch).toBe(0.06);
    expect(result.vestingScheduleYears).toBe(0);
  });

  // health_insurance — premium parsing
  test('health_insurance parses premium from dollar amount', () => {
    const result = STEPS.health_insurance.parse('Marketplace, about $320/mo', {});
    expect(result.healthInsurance).toBe('marketplace');
    expect(result.healthInsurancePremium).toBe(320);
  });

  test('health_insurance does not set premium from quick reply', () => {
    const result = STEPS.health_insurance.parse('Employer plan 🏥', {});
    expect(result.healthInsurance).toBe('employer');
    expect(result.healthInsurancePremium).toBeUndefined();
  });

  // homeownership_goals — down payment target
  test('homeownership_goals parses down payment target', () => {
    const result = STEPS.homeownership_goals.parse('Yes within 5 years, saving $50,000 for down payment', {});
    expect(result.homeTimeline).toBe('within5');
    expect(result.downPaymentTarget).toBe(50000);
  });

  test('homeownership_goals does not set target from quick reply', () => {
    const result = STEPS.homeownership_goals.parse('Someday, no rush 🤷', {});
    expect(result.homeTimeline).toBe('someday');
    expect(result.downPaymentTarget).toBeUndefined();
  });

  // short_term_goals — goal amount parsing
  test('short_term_goals parses goal amount', () => {
    const result = STEPS.short_term_goals.parse('Travel fund, saving $5,000', {});
    expect(result.shortTermGoal).toBe('travel');
    expect(result.shortTermGoalAmount).toBe(5000);
  });

  // safety_net — liquid cash + months parsing
  test('safety_net parses liquid cash amount', () => {
    const profile = profileWith({ currentCity: 'Austin, TX' });
    const result = STEPS.safety_net.parse('I have $3,000 cash ready', profile);
    expect(result.emergencyReady).toBe('cash');
    expect(result.liquidCash).toBe(3000);
  });

  test('safety_net parses emergency fund months', () => {
    const profile = profileWith({ currentCity: 'Austin, TX' });
    const result = STEPS.safety_net.parse('Cash ready, targeting 6 months', profile);
    expect(result.emergencyReady).toBe('cash');
    expect(result.emergencyFundMonths).toBe(6);
  });
});