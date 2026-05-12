'use client';

interface ChatHeroProps {
    isProfileReady?: boolean;
}

export function ChatHero({ isProfileReady = false }: ChatHeroProps) {
    const scrollToIntake = () => {
        const target = document.querySelector('.chat-page-intake-section');
        target?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <section className="chat-hero" aria-labelledby="chat-hero-title">
            <div className="chat-hero__media" aria-hidden="true" />
            <div className="chat-hero__overlay" aria-hidden="true" />
            <div className="chat-hero__content">
                <div className="chat-hero__topline">
                    <p className="chat-hero__eyebrow">AI Financial Advisor</p>
                    <span className="chat-hero__user">
                        {isProfileReady ? 'Local plan activated' : 'Profile setup'}
                    </span>
                </div>
                <h1 id="chat-hero-title" className="chat-hero__title">Build a financial plan you can actually use.</h1>
                <p className="chat-hero__subtitle">
                    Wealthwise AI turns your profile into projections, action steps, live data checks,
                    and an advisor chat that can explain every tradeoff.
                </p>
                <div className="chat-hero__pills" aria-label="Advisor capabilities">
                    <span>Live market data</span>
                    <span>Tax and housing tools</span>
                    <span>Personal projections</span>
                </div>
            </div>

            <button type="button" className="chat-hero__scroll-hint" onClick={scrollToIntake} aria-label="Scroll to profile intake">
                <span className="chat-hero__scroll-text">Start profile</span>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 13l5 5 5-5M7 6l5 5 5-5" />
                </svg>
            </button>
        </section>
    );
}
