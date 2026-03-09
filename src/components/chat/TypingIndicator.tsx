// ============================================================
//  TypingIndicator.tsx — Animated three-dot bounce indicator
// ============================================================

export function TypingIndicator() {
    return (
        <div className="msg msg-ai" role="status" aria-live="polite" aria-label="Assistant is typing">
            <div className="msg-icon">🤖</div>
            <div className="typing-indicator">
                <span className="typing-dot" aria-hidden="true" />
                <span className="typing-dot" aria-hidden="true" />
                <span className="typing-dot" aria-hidden="true" />
            </div>
        </div>
    );
}
