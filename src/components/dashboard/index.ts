// ============================================================
//  Dashboard component barrel export
// ============================================================

// Shared
export { COLORS, PIE_COLORS, yAxisDollar, getTickInterval, buildDebtCurve, formatDollar, DollarTooltip, ChartTooltip, ChartDialog, AnimatedValue, useAnimatedNumber } from './shared';

// Chart components
export { NetWorthChart } from './NetWorthChart';
export { IncomeChart } from './IncomeChart';
export { BudgetChart, BudgetLegend } from './BudgetChart';
export { DebtPayoffChart } from './DebtPayoffChart';

// Card / section components
export { KPI } from './KPI';
export { KPIStrip } from './KPIStrip';
export { ActionPlan } from './ActionPlan';
export { MilestoneTimeline } from './MilestoneTimeline';
export { WhatIfPanel } from './WhatIfPanel';
export { PortfolioSection } from './PortfolioSection';
export { AskAICTA } from './AskAICTA';
export { MarketBanner } from './MarketBanner';
export { SalaryPercentileCard } from './SalaryPercentileCard';
export { TaxBracketCard } from './TaxBracketCard';

// Layout
export { SectionWrapper } from './SectionWrapper';
export { DashboardShell } from './DashboardShell';
export { DashboardSkeleton } from './DashboardSkeleton';
export { OnboardingTour, clearOnboardingState } from './OnboardingTour';
export { EmergencyFundCard } from './EmergencyFundCard';
export { FIRETracker } from './FIRETracker';
export { SavingsRateSparkline } from './SavingsRateSparkline';
