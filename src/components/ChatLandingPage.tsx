'use client';

import { ChatHero } from './ChatHero';
import { ChatIntake } from './ChatIntake';
import { PostIntakeChat } from './PostIntakeChat';
import { useProfile } from '../contexts/ProfileContext';
import './ChatLandingPage.css';

export function ChatLandingPage() {
    const { profile, isDone } = useProfile();
    const isProfileReady = Boolean(profile && isDone);

    return (
        <div className="chat-page-shell">
            <ChatHero isProfileReady={isProfileReady} />
            <section
                className={`chat-page-intake-section${isProfileReady ? ' chat-page-intake-section--complete' : ''}`}
                aria-label={isProfileReady ? 'Completed profile' : 'Financial profile intake'}
            >
                <div className="chat-page-intake-inner">
                    {isProfileReady ? (
                        <PostIntakeChat mode="embedded" />
                    ) : (
                        <ChatIntake mode="embedded" />
                    )}
                </div>
            </section>
        </div>
    );
}
