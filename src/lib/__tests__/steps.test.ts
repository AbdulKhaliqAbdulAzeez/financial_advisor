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

  test('debt_breakdown routes to debt_payments, then to investments_savings', () => {
    expect(STEPS.debt_breakdown.next('All student loans 🎓', {})).toBe('debt_payments');
    expect(STEPS.debt_payments.next('Just minimums', {})).toBe('investments_savings');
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
      // Career & Income
      { step: 'career_college', input: 'Yes, in college / recent grad 🎓' },
      { step: 'career_grad_school', input: 'Straight to work 💼' },
      { step: 'career_field', input: 'Information Technology' },
      { step: 'career_salary_confirm', input: 'Use the estimate 📊' },
      { step: 'salary_growth', input: 'Steady raises 📈' },
      { step: 'side_income', input: 'No side income' },
      { step: 'employer_401k', input: 'Yes, they match up to 6%' },
      { step: 'employer_benefits', input: 'None of these' },
      { step: 'health_insurance', input: 'Employer plan 🏥' },
      // Lifestyle & Expenses
      { step: 'lifestyle_housing', input: 'Rent my own place 🔑' },
      { step: 'homeownership_goals', input: 'Someday, no rush 🤷' },
      { step: 'lifestyle_transport', input: 'Public transit 🚇' },
      { step: 'lifestyle_food', input: 'Mix of both 🌯' },
      { step: 'hobbies', input: 'A little of everything 🤹' },
      { step: 'conveniences', input: 'Just the basics (Music/TV) 📺' },
      { step: 'spending_awareness', input: 'I check occasionally 👀' },
      // Debt & Savings (with debt → branches to breakdown + payments)
      { step: 'lifestyle_debt', input: '$10K – $30K' },
      { step: 'debt_breakdown', input: 'All student loans 🎓' },
      { step: 'debt_payments', input: 'Just minimums' },
      { step: 'investments_savings', input: 'Under $5K' },
      { step: 'existing_accounts', input: 'Nothing yet' },
      { step: 'investments_risk', input: 'Hold steady and wait 😐' },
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
      { step: 'family_planning', input: 'Maybe in 5+ years' },
      { step: 'career_college', input: "No, I didn't go to college" },
      // Skips career_grad_school
      { step: 'career_field', input: 'Sales' },
      { step: 'career_salary_confirm', input: 'Enter a custom amount ✏️' },
      { step: 'career_salary_custom', input: '$55,000' },
      { step: 'salary_growth', input: 'Steady raises 📈' },
      { step: 'side_income', input: 'Under $500/mo' },
      { step: 'employer_401k', input: 'Not sure yet' },
      { step: 'employer_benefits', input: 'None of these' },
      { step: 'health_insurance', input: 'Employer plan 🏥' },
      { step: 'lifestyle_housing', input: 'Rent with roommates 🍕' },
      { step: 'homeownership_goals', input: 'Yes, within 5 years 🏠' },
      { step: 'lifestyle_transport', input: 'I already own a car ✅' },
      { step: 'lifestyle_food', input: 'Strictly groceries 🛒' },
      { step: 'hobbies', input: 'Sports & Fitness 🏋️' },
      { step: 'conveniences', input: 'Strictly lean 🧘' },
      { step: 'spending_awareness', input: 'I track everything 📊' },
      // No debt → skips debt_breakdown and debt_payments
      { step: 'lifestyle_debt', input: 'No debt 🎉' },
      { step: 'investments_savings', input: '$5K – $20K' },
      { step: 'existing_accounts', input: 'Brokerage / stocks 📈' },
      { step: 'investments_risk', input: "Buy more — it's on sale! 🤑" },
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