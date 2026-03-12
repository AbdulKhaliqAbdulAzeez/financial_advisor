'use client';
// ============================================================
//  QuickReplies.tsx — Resonant Stark chip buttons
// ============================================================

interface Props {
    options: string[];
    onSelect: (text: string) => void;
    disabled: boolean;
}

export function QuickReplies({ options, onSelect, disabled }: Props) {
    return (
        <div className="intake-chips" role="group" aria-label="Quick reply options">
            {options.map(opt => (
                <button
                    key={opt}
                    type="button"
                    className="intake-chip"
                    disabled={disabled}
                    aria-label={`Choose quick reply: ${opt}`}
                    onClick={() => onSelect(opt)}
                >
                    {opt}
                </button>
            ))}
        </div>
    );
}
