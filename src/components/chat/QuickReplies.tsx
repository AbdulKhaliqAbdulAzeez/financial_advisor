// ============================================================
//  QuickReplies.tsx — Chip button row for quick replies
// ============================================================

interface Props {
    options: string[];
    onSelect: (text: string) => void;
    disabled: boolean;
}

export function QuickReplies({ options, onSelect, disabled }: Props) {
    return (
        <div className="quick-replies" role="group" aria-label="Quick reply options">
            {options.map(opt => (
                <button
                    key={opt}
                    type="button"
                    className="quick-chip"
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
