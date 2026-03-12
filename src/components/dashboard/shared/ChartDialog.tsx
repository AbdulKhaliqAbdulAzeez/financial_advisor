'use client';
// ============================================================
//  ChartDialog — full-screen chart overlay
// ============================================================

import type { ReactNode } from 'react';

export interface ChartDialogProps {
    title: string;
    description: string;
    onClose: () => void;
    children: ReactNode;
    footer?: ReactNode;
}

export function ChartDialog({ title, description, onClose, children, footer }: ChartDialogProps) {
    return (
        <div className="chart-dialog-overlay" role="presentation" onClick={onClose}>
            <div
                className="chart-dialog"
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onClick={e => e.stopPropagation()}
            >
                <div className="chart-dialog-header">
                    <div>
                        <h3 className="chart-dialog-title">{title}</h3>
                        <p className="chart-description" style={{ marginBottom: 0 }}>{description}</p>
                    </div>
                    <button
                        type="button"
                        className="chart-dialog-close"
                        onClick={onClose}
                        aria-label={`Close full screen view for ${title}`}
                    >
                        ✕
                    </button>
                </div>
                <div className="chart-dialog-body">{children}</div>
                {footer && <div className="chart-dialog-footer">{footer}</div>}
            </div>
        </div>
    );
}

ChartDialog.displayName = 'ChartDialog';
