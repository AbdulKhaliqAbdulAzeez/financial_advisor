// ============================================================
//  TypingIndicator.tsx — Resonant Stark typing animation
// ============================================================

function BotIcon({ size = 14 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="#00DDB3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="5" width="12" height="8" rx="2" />
            <circle cx="5.5" cy="9" r="1" fill="#00DDB3" />
            <circle cx="10.5" cy="9" r="1" fill="#00DDB3" />
            <path d="M8 2v3" />
            <path d="M6 2h4" />
        </svg>
    );
}

export function TypingIndicator() {
    return (
        <div className="intake-msg intake-msg--ai" role="status" aria-live="polite" aria-label="Assistant is typing">
            <div className="intake-msg__icon">
                <BotIcon size={16} />
            </div>
            <div className="intake-typing">
                <span className="intake-typing__dot" aria-hidden="true" />
                <span className="intake-typing__dot" aria-hidden="true" />
                <span className="intake-typing__dot" aria-hidden="true" />
            </div>
        </div>
    );
}
