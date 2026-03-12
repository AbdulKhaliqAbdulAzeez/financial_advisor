'use client';
// ============================================================
//  EditProfilePage — Edit individual intake responses in-place.
//  Groups all profile fields into 5 collapsible accordion
//  sections so users can update one answer without redoing
//  the entire 35-step chat intake.
// ============================================================

import { useState, useCallback, type ChangeEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useProfile } from '@/contexts/ProfileContext';
import type { UserProfile } from '@/lib/types';
import './EditProfilePage.css';

/* ─────────────────────────────────────────────
   Primitive form components
───────────────────────────────────────────── */

interface FieldRowProps {
    label: string;
    hint?: string;
    children: ReactNode;
}

function FieldRow({ label, hint, children }: FieldRowProps) {
    return (
        <div className="ep-field">
            <label className="ep-field__label">
                {label}
                {hint && <span className="ep-field__hint">{hint}</span>}
            </label>
            <div className="ep-field__control">{children}</div>
        </div>
    );
}

interface InputProps {
    value: string | number;
    type?: 'text' | 'number';
    placeholder?: string;
    min?: number;
    max?: number;
    step?: number;
    onChange: (v: string) => void;
    prefix?: string;
    suffix?: string;
}

function TextInput({ value, type = 'text', placeholder, min, max, step, onChange, prefix, suffix }: InputProps) {
    return (
        <div className="ep-input-wrap">
            {prefix && <span className="ep-input-affix ep-input-affix--pre">{prefix}</span>}
            <input
                className={`ep-input ${prefix ? 'ep-input--has-pre' : ''} ${suffix ? 'ep-input--has-suf' : ''}`}
                type={type}
                value={value}
                placeholder={placeholder}
                min={min}
                max={max}
                step={step}
                onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
            />
            {suffix && <span className="ep-input-affix ep-input-affix--suf">{suffix}</span>}
        </div>
    );
}

interface SelectProps<T extends string> {
    value: T;
    options: { value: T; label: string }[];
    onChange: (v: T) => void;
}

function SelectInput<T extends string>({ value, options, onChange }: SelectProps<T>) {
    return (
        <div className="ep-select-wrap">
            <select
                className="ep-select"
                value={value}
                onChange={(e) => onChange(e.target.value as T)}
            >
                {options.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                ))}
            </select>
            <svg className="ep-select-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </div>
    );
}

/* ─────────────────────────────────────────────
   Accordion Section
───────────────────────────────────────────── */

interface SectionProps {
    title: string;
    subtitle: string;
    icon: ReactNode;
    defaultOpen?: boolean;
    children: ReactNode;
    badge?: number; // number of fields
}

function AccordionSection({ title, subtitle, icon, defaultOpen = false, children, badge }: SectionProps) {
    const [open, setOpen] = useState(defaultOpen);

    return (
        <div className={`ep-section ${open ? 'ep-section--open' : ''}`}>
            <button
                type="button"
                className="ep-section__header"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
            >
                <span className="ep-section__icon" aria-hidden="true">{icon}</span>
                <span className="ep-section__meta">
                    <span className="ep-section__title">{title}</span>
                    <span className="ep-section__sub">{subtitle}</span>
                </span>
                {badge !== undefined && (
                    <span className="ep-section__badge">{badge} fields</span>
                )}
                <svg
                    className="ep-section__chevron"
                    width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"
                >
                    <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>
            {open && <div className="ep-section__body">{children}</div>}
        </div>
    );
}

/* ─────────────────────────────────────────────
   Main Component
───────────────────────────────────────────── */

export function EditProfilePage() {
    const router = useRouter();
    const { profile, setProfile } = useProfile();

    // Work on a local draft — only persists on explicit Save
    const [draft, setDraft] = useState<Partial<UserProfile>>(profile ?? {});
    const [dirty, setDirty] = useState(false);
    const [saved, setSaved] = useState(false);

    const set = useCallback(<K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
        setDraft((prev) => ({ ...prev, [key]: value }));
        setDirty(true);
        setSaved(false);
    }, []);

    const num = (raw: string, fallback = 0): number => {
        const n = parseFloat(raw.replace(/[^0-9.]/g, ''));
        return isNaN(n) ? fallback : n;
    };

    const handleSave = () => {
        if (!profile) return;
        // Merge draft over current profile, preserving fields not shown in the form
        setProfile({ ...profile, ...draft });
        setDirty(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    const handleDiscard = () => {
        setDraft(profile ?? {});
        setDirty(false);
    };

    if (!profile) {
        return (
            <div className="ep-shell dash-v2">
                <div className="ep-empty">
                    <p>No profile found. Please complete the intake first.</p>
                    <button className="ep-btn ep-btn--primary" onClick={() => router.push('/intake')}>
                        Start Intake
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="ep-shell dash-v2">
            {/* Ambient blobs */}
            <div className="ep-ambient" aria-hidden="true">
                <div className="ep-blob ep-blob--teal" />
                <div className="ep-blob ep-blob--purple" />
            </div>

            {/* Top bar */}
            <header className="ep-topbar">
                <button
                    type="button"
                    className="ep-topbar__back"
                    onClick={() => router.back()}
                    aria-label="Go back"
                >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Back
                </button>
                <span className="ep-topbar__title">Edit Profile</span>
                <div className="ep-topbar__actions">
                    {dirty && (
                        <button type="button" className="ep-topbar__discard" onClick={handleDiscard}>
                            Discard
                        </button>
                    )}
                </div>
            </header>

            {/* Sticky save bar */}
            {dirty && (
                <div className="ep-savebar" role="status">
                    <span className="ep-savebar__msg">You have unsaved changes</span>
                    <button type="button" className="ep-btn ep-btn--primary ep-btn--sm" onClick={handleSave}>
                        Save Changes
                    </button>
                </div>
            )}
            {saved && (
                <div className="ep-savebar ep-savebar--success" role="status">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M3 8l3.5 3.5L13 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>Profile saved — dashboard updated</span>
                    <button type="button" className="ep-btn ep-btn--ghost ep-btn--sm" onClick={() => router.push('/dashboard')}>
                        Go to Dashboard
                    </button>
                </div>
            )}

            {/* Intro */}
            <div className="ep-content">
                <div className="ep-intro">
                    <h1 className="ep-intro__title">Edit Your Profile</h1>
                    <p className="ep-intro__sub">Update any answer below. Your dashboard recalculates automatically when you save. Fields marked with <span className="ep-intro__star">★</span> have the most impact on your projections.</p>
                </div>

                {/* ════════════════════════════════════
                    SECTION 1 — Personal
                ════════════════════════════════════ */}
                <AccordionSection
                    defaultOpen
                    title="Personal"
                    subtitle="Age, location, and family situation"
                    badge={6}
                    icon={
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <circle cx="9" cy="6" r="4" stroke="currentColor" strokeWidth="1.4" />
                            <path d="M2 17c0-3.314 3.134-6 7-6s7 2.686 7 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        </svg>
                    }
                >
                    <FieldRow label="Current Age ★" hint="years">
                        <TextInput
                            type="number" min={16} max={80} step={1}
                            value={draft.age ?? 22}
                            onChange={(v) => set('age', num(v, 22))}
                        />
                    </FieldRow>

                    <FieldRow label="Target Retirement Age ★" hint="years">
                        <TextInput
                            type="number" min={40} max={80} step={1}
                            value={draft.retirementAge ?? 65}
                            onChange={(v) => set('retirementAge', num(v, 65))}
                        />
                    </FieldRow>

                    <FieldRow label="Current City" hint="e.g. New York, NY">
                        <TextInput
                            value={draft.currentCity ?? ''}
                            placeholder="City, State"
                            onChange={(v) => set('currentCity', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Relationship Status">
                        <SelectInput
                            value={draft.relationshipStatus ?? 'single'}
                            options={[
                                { value: 'single',           label: 'Single' },
                                { value: 'dating_separate',  label: 'Dating (separate finances)' },
                                { value: 'engaged',          label: 'Engaged' },
                                { value: 'married',          label: 'Married' },
                                { value: 'domestic_partner', label: 'Domestic Partner' },
                                { value: 'coparent',         label: 'Co-parenting' },
                            ]}
                            onChange={(v) => {
                                set('relationshipStatus', v);
                                set('hasPartner', v !== 'single');
                            }}
                        />
                    </FieldRow>

                    <FieldRow label="Partner's Annual Income" hint="$0 if not applicable">
                        <TextInput
                            type="number" min={0} step={1000}
                            value={draft.partnerIncome ?? 0}
                            prefix="$"
                            onChange={(v) => set('partnerIncome', num(v))}
                        />
                    </FieldRow>

                    <FieldRow label="Dependents (children / others you support)" hint="count">
                        <TextInput
                            type="number" min={0} max={10} step={1}
                            value={draft.dependentsCount ?? 0}
                            onChange={(v) => set('dependentsCount', num(v))}
                        />
                    </FieldRow>
                </AccordionSection>

                {/* ════════════════════════════════════
                    SECTION 2 — Career & Income
                ════════════════════════════════════ */}
                <AccordionSection
                    title="Career & Income"
                    subtitle="Job, salary, and benefits"
                    badge={7}
                    icon={
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <rect x="2" y="6" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.4" />
                            <path d="M6 6V4a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                            <path d="M9 11v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                        </svg>
                    }
                >
                    <FieldRow label="Career / Job Title" hint="e.g. Software Engineer">
                        <TextInput
                            value={draft.career ?? ''}
                            placeholder="Job title or field"
                            onChange={(v) => set('career', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Annual Salary ★">
                        <TextInput
                            type="number" min={0} step={1000}
                            value={draft.salary ?? 65000}
                            prefix="$"
                            onChange={(v) => set('salary', num(v, 65000))}
                        />
                    </FieldRow>

                    <FieldRow label="Salary Growth Expectation ★">
                        <SelectInput
                            value={draft.salaryGrowthRate ?? 'steady'}
                            options={[
                                { value: 'fast',   label: 'Fast (10%+/yr — startup, high-demand field)' },
                                { value: 'steady', label: 'Steady (4–7%/yr — typical career growth)' },
                                { value: 'flat',   label: 'Flat (<3%/yr — stable/government role)' },
                            ]}
                            onChange={(v) => set('salaryGrowthRate', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Monthly Side Income" hint="freelance, gigs, etc.">
                        <TextInput
                            type="number" min={0} step={100}
                            value={draft.sideIncome ?? 0}
                            prefix="$"
                            suffix="/mo"
                            onChange={(v) => set('sideIncome', num(v))}
                        />
                    </FieldRow>

                    <FieldRow label="Employer 401(k) Match" hint="% of salary">
                        <TextInput
                            type="number" min={0} max={20} step={0.5}
                            value={draft.employer401kMatch ?? 0}
                            suffix="%"
                            onChange={(v) => set('employer401kMatch', num(v))}
                        />
                    </FieldRow>

                    <FieldRow label="Health Insurance">
                        <SelectInput
                            value={draft.healthInsurance ?? 'employer'}
                            options={[
                                { value: 'employer',    label: 'Through employer' },
                                { value: 'parents',     label: 'On parents\' plan' },
                                { value: 'marketplace', label: 'Marketplace / ACA' },
                                { value: 'none',        label: 'Uninsured' },
                            ]}
                            onChange={(v) => set('healthInsurance', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Layoff Risk Perception">
                        <SelectInput
                            value={draft.layoffRiskPerception ?? 'moderate'}
                            options={[
                                { value: 'low',      label: 'Low — stable industry / tenure' },
                                { value: 'moderate', label: 'Moderate — typical risk' },
                                { value: 'high',     label: 'High — volatile industry / startup' },
                            ]}
                            onChange={(v) => set('layoffRiskPerception', v)}
                        />
                    </FieldRow>
                </AccordionSection>

                {/* ════════════════════════════════════
                    SECTION 3 — Housing & Lifestyle
                ════════════════════════════════════ */}
                <AccordionSection
                    title="Housing & Lifestyle"
                    subtitle="Rent, transport, food, and discretionary spending"
                    badge={8}
                    icon={
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <path d="M2 8L9 2l7 6v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                            <path d="M7 17V11h4v6" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                        </svg>
                    }
                >
                    <FieldRow label="Housing Situation ★">
                        <SelectInput
                            value={draft.housing ?? 'solo_rent'}
                            options={[
                                { value: 'roommates', label: 'Renting with roommates' },
                                { value: 'solo_rent', label: 'Renting solo' },
                                { value: 'buy',       label: 'Buying / own a home' },
                            ]}
                            onChange={(v) => set('housing', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Monthly Housing Cost ★" hint="rent or mortgage">
                        <TextInput
                            type="number" min={0} step={50}
                            value={draft.housingMonthly ?? 0}
                            prefix="$"
                            suffix="/mo"
                            onChange={(v) => set('housingMonthly', num(v))}
                        />
                    </FieldRow>

                    <FieldRow label="Transport Type">
                        <SelectInput
                            value={draft.transport ?? 'transit'}
                            options={[
                                { value: 'transit',      label: 'Public transit' },
                                { value: 'own_car',      label: 'Own car (paid off)' },
                                { value: 'car_finance',  label: 'Car loan / lease' },
                            ]}
                            onChange={(v) => set('transport', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Monthly Car Payment" hint="$0 if transit/paid off">
                        <TextInput
                            type="number" min={0} step={25}
                            value={draft.carPaymentMonthly ?? 0}
                            prefix="$"
                            suffix="/mo"
                            onChange={(v) => set('carPaymentMonthly', num(v))}
                        />
                    </FieldRow>

                    <FieldRow label="Food & Dining Habits">
                        <SelectInput
                            value={draft.food ?? 'mix'}
                            options={[
                                { value: 'strict_groceries', label: 'Mostly cook at home' },
                                { value: 'mix',              label: 'Mix of cooking and dining out' },
                                { value: 'delivery_heavy',   label: 'Heavy on delivery / restaurants' },
                            ]}
                            onChange={(v) => set('food', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Hobbies & Social Life">
                        <SelectInput
                            value={draft.hobbies ?? 'everything'}
                            options={[
                                { value: 'tech_gaming',     label: 'Tech / gaming' },
                                { value: 'sports_fitness',  label: 'Sports / fitness' },
                                { value: 'travel_events',   label: 'Travel / events' },
                                { value: 'everything',      label: 'Mix of everything' },
                            ]}
                            onChange={(v) => set('hobbies', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Monthly Subscriptions" hint="streaming, software, etc.">
                        <TextInput
                            type="number" min={0} step={5}
                            value={draft.subscriptionMonthly ?? 0}
                            prefix="$"
                            suffix="/mo"
                            onChange={(v) => set('subscriptionMonthly', num(v))}
                        />
                    </FieldRow>

                    <FieldRow label="Annual Irregular Expenses" hint="travel, gifts, car maintenance">
                        <TextInput
                            type="number" min={0} step={500}
                            value={draft.annualIrregularCosts ?? 0}
                            prefix="$"
                            suffix="/yr"
                            onChange={(v) => set('annualIrregularCosts', num(v))}
                        />
                    </FieldRow>
                </AccordionSection>

                {/* ════════════════════════════════════
                    SECTION 4 — Debt & Savings
                ════════════════════════════════════ */}
                <AccordionSection
                    title="Debt & Savings"
                    subtitle="Outstanding debt, current savings, and investment risk"
                    badge={6}
                    icon={
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.4" />
                            <path d="M9 5v4l3 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    }
                >
                    <FieldRow label="Total Debt Balance ★">
                        <TextInput
                            type="number" min={0} step={500}
                            value={draft.debtAmount ?? 0}
                            prefix="$"
                            onChange={(v) => set('debtAmount', num(v))}
                        />
                    </FieldRow>

                    <FieldRow label="Primary Debt Type">
                        <SelectInput
                            value={draft.debtBreakdown ?? 'student'}
                            options={[
                                { value: 'student',      label: 'Student loans' },
                                { value: 'credit_card',  label: 'Credit card' },
                                { value: 'car',          label: 'Auto loan' },
                                { value: 'mixed',        label: 'Multiple / mixed' },
                            ]}
                            onChange={(v) => set('debtBreakdown', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Debt Repayment Phase">
                        <SelectInput
                            value={draft.debtPaymentPhase ?? 'minimum'}
                            options={[
                                { value: 'deferment',   label: 'In deferment / grace period' },
                                { value: 'minimum',     label: 'Paying minimums' },
                                { value: 'accelerated', label: 'Aggressively paying down' },
                            ]}
                            onChange={(v) => set('debtPaymentPhase', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Current Savings / Cash ★" hint="checking + savings + emergency">
                        <TextInput
                            type="number" min={0} step={500}
                            value={draft.savings ?? 0}
                            prefix="$"
                            onChange={(v) => set('savings', num(v))}
                        />
                    </FieldRow>

                    <FieldRow label="Existing Investment Accounts">
                        <SelectInput
                            value={draft.existingAccounts ?? 'none'}
                            options={[
                                { value: 'none',      label: 'None yet' },
                                { value: '401k',      label: '401(k) only' },
                                { value: 'ira',       label: 'IRA / Roth IRA' },
                                { value: 'brokerage', label: 'Brokerage / taxable account' },
                                { value: 'crypto',    label: 'Crypto / alternative assets' },
                            ]}
                            onChange={(v) => set('existingAccounts', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Investment Risk Tolerance ★">
                        <SelectInput
                            value={draft.riskProfile ?? 'moderate'}
                            options={[
                                { value: 'conservative', label: 'Conservative — preserve capital' },
                                { value: 'moderate',     label: 'Moderate — balanced growth' },
                                { value: 'aggressive',   label: 'Aggressive — maximize growth' },
                            ]}
                            onChange={(v) => set('riskProfile', v)}
                        />
                    </FieldRow>
                </AccordionSection>

                {/* ════════════════════════════════════
                    SECTION 5 — Goals & Safety Net
                ════════════════════════════════════ */}
                <AccordionSection
                    title="Goals & Safety Net"
                    subtitle="Short-term goals, emergency fund, and financial literacy"
                    badge={5}
                    icon={
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <path d="M9 2l1.8 5h5.2l-4.2 3 1.6 5L9 12l-4.4 3 1.6-5L2 7h5.2L9 2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                        </svg>
                    }
                >
                    <FieldRow label="Top Short-Term Goal">
                        <SelectInput
                            value={draft.shortTermGoal ?? 'none'}
                            options={[
                                { value: 'none',        label: 'No specific goal right now' },
                                { value: 'travel',      label: 'Travel / experiences' },
                                { value: 'wedding',     label: 'Wedding / engagement' },
                                { value: 'house_down',  label: 'Home down payment' },
                                { value: 'car',         label: 'Buy a car' },
                            ]}
                            onChange={(v) => set('shortTermGoal', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Short-Term Goal Amount" hint="how much you need">
                        <TextInput
                            type="number" min={0} step={500}
                            value={draft.shortTermGoalAmount ?? 0}
                            prefix="$"
                            onChange={(v) => set('shortTermGoalAmount', num(v))}
                        />
                    </FieldRow>

                    <FieldRow label="Emergency Fund Target" hint="months of expenses">
                        <TextInput
                            type="number" min={1} max={24} step={1}
                            value={draft.emergencyFundMonths ?? 3}
                            suffix="months"
                            onChange={(v) => set('emergencyFundMonths', num(v, 3))}
                        />
                    </FieldRow>

                    <FieldRow label="Homeownership Timeline">
                        <SelectInput
                            value={draft.homeTimeline ?? 'someday'}
                            options={[
                                { value: 'within5', label: 'Within the next 5 years' },
                                { value: 'someday', label: 'Eventually / someday' },
                                { value: 'never',   label: 'Not planning to buy' },
                                { value: 'already', label: 'Already own a home' },
                            ]}
                            onChange={(v) => set('homeTimeline', v)}
                        />
                    </FieldRow>

                    <FieldRow label="Financial Literacy Level">
                        <SelectInput
                            value={draft.financialLiteracy ?? 'basic'}
                            options={[
                                { value: 'beginner', label: 'Beginner — just getting started' },
                                { value: 'basic',    label: 'Basic — know the fundamentals' },
                                { value: 'savvy',    label: 'Savvy — comfortable with investing' },
                                { value: 'expert',   label: 'Expert — deep financial knowledge' },
                            ]}
                            onChange={(v) => set('financialLiteracy', v)}
                        />
                    </FieldRow>
                </AccordionSection>

                {/* ════════════════════════════════════
                    Footer Actions
                ════════════════════════════════════ */}
                <div className="ep-footer">
                    <button
                        type="button"
                        className="ep-btn ep-btn--primary ep-btn--lg"
                        onClick={handleSave}
                        disabled={!dirty}
                    >
                        {dirty ? 'Save Changes' : 'No Changes'}
                    </button>
                    <button
                        type="button"
                        className="ep-btn ep-btn--ghost"
                        onClick={() => router.push('/dashboard')}
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        </div>
    );
}

EditProfilePage.displayName = 'EditProfilePage';
