'use client';
// ============================================================
//  DashboardSkeleton — full-page skeleton loading placeholder
// ============================================================

export function DashboardSkeleton() {
    return (
        <>
            <div className="app-bg">
                <div className="blob blob-teal" /><div className="blob blob-purple" /><div className="blob blob-mid" />
            </div>
            <div className="app-shell">
                <div className="dashboard-scroll">
                    {/* Market Banner skeleton */}
                    <div className="bento-6">
                        <section className="dash-section market-banner-section">
                            <div className="skeleton-pulse skeleton-line skeleton-line-title" />
                            <div className="skeleton-pulse skeleton-line skeleton-line-alert" />
                            <div className="market-badges-row">
                                {Array.from({ length: 6 }, (_, i) => (
                                    <div key={i} className="market-badge market-badge-skeleton skeleton-pulse">
                                        <span className="market-badge-label skeleton-text">&nbsp;</span>
                                        <span className="market-badge-value skeleton-text">&nbsp;</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>

                    {/* KPI Strip skeleton */}
                    <div className="bento-6">
                        <section className="dash-section">
                            <div className="skeleton-pulse skeleton-line skeleton-line-title" />
                            <div className="kpi-row">
                                {Array.from({ length: 4 }, (_, i) => (
                                    <div key={i} className="kpi-card skeleton-pulse">
                                        <span className="kpi-label skeleton-text">&nbsp;</span>
                                        <span className="kpi-value skeleton-text">&nbsp;</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>

                    {/* Action Plan skeleton */}
                    <div className="bento-6">
                        <section className="dash-section">
                            <div className="skeleton-pulse skeleton-line skeleton-line-title" />
                            <div className="action-plan">
                                {Array.from({ length: 3 }, (_, i) => (
                                    <div key={i} className="action-step skeleton-pulse" style={{ height: 64 }} />
                                ))}
                            </div>
                        </section>
                    </div>

                    {/* Chart skeleton (net worth) */}
                    <div className="bento-6">
                        <section className="dash-section chart-section">
                            <div className="skeleton-pulse skeleton-line skeleton-line-title" />
                            <div className="skeleton-pulse skeleton-chart" />
                        </section>
                    </div>

                    {/* Two-column skeleton (salary + tax) */}
                    <div className="bento-3">
                        <section className="dash-section">
                            <div className="skeleton-pulse skeleton-line skeleton-line-title" />
                            <div className="skeleton-pulse skeleton-chart" style={{ height: 120 }} />
                        </section>
                    </div>
                    <div className="bento-3">
                        <section className="dash-section">
                            <div className="skeleton-pulse skeleton-line skeleton-line-title" />
                            <div className="skeleton-pulse skeleton-chart" style={{ height: 120 }} />
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
}

DashboardSkeleton.displayName = 'DashboardSkeleton';
