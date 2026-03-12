'use client';
// ============================================================
//  Dashboard.tsx — Thin wrapper: context → DashboardShell
// ============================================================

import { useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { buildDashboardProjectionModel } from '../lib/dashboardModel';
import { downloadPlanAsJSON } from '../lib/exportPlan';
import { useDashboardLiveData } from '../hooks/useDashboardLiveData';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
import { Topbar } from './layout/Topbar';
import { DashboardShell } from './dashboard/DashboardShell';
import { clearOnboardingState } from './dashboard/OnboardingTour';

export function Dashboard() {
    const { profile: profileOrNull, clearProfile } = useProfile();
    const { logout } = useAuth();
    const router = useRouter();

    const profile = profileOrNull!;
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [showTour, setShowTour] = useState(false);

    const handleReplayTour = useCallback(() => {
        clearOnboardingState();
        setShowTour(true);
    }, []);
    const handleTourComplete = useCallback(() => setShowTour(false), []);

    const liveData = useDashboardLiveData(profile);
    const projectionModel = useMemo(() => buildDashboardProjectionModel(profile), [profile]);

    const handleReset = () => setShowResetConfirm(true);
    const confirmReset = () => {
        setShowResetConfirm(false);
        clearProfile();
        router.push('/intake');
    };

    const resetConfirmDialog = showResetConfirm ? (
        <div className="confirm-overlay" role="presentation">
            <div className="confirm-dialog glass-card" role="dialog" aria-modal="true" aria-labelledby="reset-confirm-title">
                <div className="confirm-icon">⚠️</div>
                <h3 id="reset-confirm-title" className="confirm-title">Start Over?</h3>
                <p className="confirm-body">
                    This will permanently delete your financial profile and all projections. You'll need to answer all 31 questions again.
                </p>
                <div className="confirm-actions">
                    <button type="button" className="confirm-btn-cancel" onClick={() => setShowResetConfirm(false)}>Cancel</button>
                    <button type="button" className="confirm-btn-danger" onClick={confirmReset}>↺ Yes, Start Over</button>
                </div>
            </div>
        </div>
    ) : null;

    const topbar = (
        <Topbar actions={
            <>
                <button type="button" className="topbar-badge dash-back-btn" onClick={handleReplayTour} aria-label="Replay the dashboard onboarding tour">🏕️ Tour</button>
                <button type="button" className="topbar-badge dash-back-btn" onClick={() => router.push('/chat')} aria-label="Open the AI advisor chat">💬 Ask AI</button>
                <button type="button" className="topbar-badge dash-back-btn" onClick={() => router.push('/intake')} aria-label="Redo the financial intake questionnaire">↩ Redo Intake</button>
                <button type="button" className="topbar-badge dash-back-btn" onClick={() => downloadPlanAsJSON(profile, projectionModel.milestones, projectionModel.cashFlow)} aria-label="Download your financial plan as JSON">📥 Download Plan</button>
                <button type="button" className="topbar-badge dash-back-btn" onClick={handleReset} style={{ opacity: 0.7 }} aria-label="Reset your dashboard and start over">↺ Start Over</button>
                <button type="button" className="topbar-badge dash-back-btn" onClick={logout} style={{ opacity: 0.75 }} aria-label="Sign out of Wealthwise AI">🚪 Sign Out</button>
                <button type="button" className="topbar-badge dash-back-btn" onClick={() => router.push('/dashboard?v2=true')} style={{ opacity: 0.55, fontSize: '0.7rem' }} aria-label="Preview the new V2 dashboard">✨ V2 Preview</button>
            </>
        } />
    );

    return (
        <DashboardShell
            profile={profile}
            model={projectionModel}
            liveData={liveData}
            onNavigate={(path) => router.push(path)}
            topbar={topbar}
            resetConfirmDialog={resetConfirmDialog}
            showTour={showTour}
            onTourComplete={handleTourComplete}
        />
    );
}

