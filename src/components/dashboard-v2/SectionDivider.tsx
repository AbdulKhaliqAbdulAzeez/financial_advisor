'use client';
// ============================================================
//  SectionDivider — visual separator between domain sections
//  on the unified single-page dashboard. Shows a label +
//  subtle gradient line.
// ============================================================

export interface SectionDividerProps {
    /** The section title (e.g. "Cash Flow") */
    title: string;
    /** Optional subtitle / tagline */
    subtitle?: string;
    /** id for scroll-spy anchor targeting */
    id?: string;
}

export function SectionDivider({ title, subtitle, id }: SectionDividerProps) {
    return (
        <div className="v2-section-divider" id={id}>
            <div className="v2-section-divider__dot" aria-hidden="true" />
            <div className="v2-section-divider__line" aria-hidden="true" />
            <div className="v2-section-divider__content">
                <h2 className="v2-section-divider__title">{title}</h2>
                {subtitle && (
                    <p className="v2-section-divider__subtitle">{subtitle}</p>
                )}
            </div>
        </div>
    );
}

SectionDivider.displayName = 'SectionDivider';
