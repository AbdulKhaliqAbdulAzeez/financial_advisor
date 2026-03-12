'use client';
// ============================================================
//  DashboardV2Root — top-level layout for the V2 dashboard.
//  Renders ALL domain sections on a single scrollable page
//  with section dividers. The sidebar & header act as
//  scroll-spy jump links rather than tab switches.
//
//  Data layer mirrors legacy Dashboard.tsx:
//    1. useProfile()                   → UserProfile
//    2. buildDashboardProjectionModel  → DashboardProjectionModel
//    3. useDashboardLiveData           → market + job data
// ============================================================

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useProfile } from '../../contexts/ProfileContext';
import { useAuth } from '../../contexts/AuthContext';
import { buildDashboardProjectionModel } from '../../lib/dashboardModel';
import { useDashboardLiveData } from '../../hooks/useDashboardLiveData';
import { Shell } from './Shell';
import { SectionDivider } from './SectionDivider';
import { OverviewView } from './views/OverviewView';
import { CashFlowView } from './views/CashFlowView';
import { WealthPlanView } from './views/WealthPlanView';
import { ActionCenterView } from './views/ActionCenterView';
import { IntelligenceView } from './views/IntelligenceView';
import type { DomainId } from './Sidebar';
import type { DashboardProjectionModel } from '../../lib/dashboardModel';
import type { DashboardLiveDataState } from '../../hooks/useDashboardLiveData';
import type { UserProfile } from '../../lib/types';

/* ── Shared props that every domain view receives ── */

export interface V2ViewProps {
    profile: UserProfile;
    model: DashboardProjectionModel;
    liveData: DashboardLiveDataState;
}

/* ── Section metadata: id ↔ DomainId mapping ── */

export const SECTION_IDS: Record<Exclude<DomainId, 'advisor'>, string> = {
    overview:      'section-overview',
    cashflow:      'section-cashflow',
    wealth:        'section-wealth',
    actions:       'section-actions',
    intelligence:  'section-intelligence',
};

/* ── Root Component ── */

export function DashboardV2Root() {
    const router = useRouter();
    const { logout } = useAuth();

    /* ── Real data layer ── */
    const { profile: profileOrNull, clearProfile } = useProfile();
    const profile = profileOrNull!; // guarded by DashboardClient

    const model = useMemo(
        () => buildDashboardProjectionModel(profile),
        [profile],
    );

    const liveData = useDashboardLiveData(profile);

    const viewProps: V2ViewProps = useMemo(
        () => ({ profile, model, liveData }),
        [profile, model, liveData],
    );

    /* ── Handlers ── */
    const handleSignOut = useCallback(() => {
        logout();
        router.push('/login');
    }, [logout, router]);

    const handleRedoIntake = useCallback(() => {
        clearProfile();          // wipe localStorage so intake doesn't redirect back
        router.push('/intake');
    }, [clearProfile, router]);

    const handleAccount = useCallback(() => {
        router.push('/account');
    }, [router]);

    return (
        <Shell onSignOut={handleSignOut} onRedoIntake={handleRedoIntake} onAccount={handleAccount}>
            {/* ── Overview ── */}
            <SectionDivider id={SECTION_IDS.overview} title="Overview" subtitle="Your financial snapshot" />
            <OverviewView {...viewProps} />

            {/* ── Cash Flow ── */}
            <SectionDivider id={SECTION_IDS.cashflow} title="Cash Flow" subtitle="Income, expenses & debt" />
            <CashFlowView {...viewProps} />

            {/* ── Wealth Plan ── */}
            <SectionDivider id={SECTION_IDS.wealth} title="Wealth Plan" subtitle="Projections & milestones" />
            <WealthPlanView {...viewProps} />

            {/* ── Action Center ── */}
            <SectionDivider id={SECTION_IDS.actions} title="Actions" subtitle="Your next steps" />
            <ActionCenterView {...viewProps} />

            {/* ── Intelligence ── */}
            <SectionDivider id={SECTION_IDS.intelligence} title="Intelligence" subtitle="Market & career data" />
            <IntelligenceView {...viewProps} />
        </Shell>
    );
}

DashboardV2Root.displayName = 'DashboardV2Root';
