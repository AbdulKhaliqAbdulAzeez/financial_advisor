// ============================================================
//  MessageBubble.tsx — Resonant Stark chat bubble
//  Renders a single AI or user message with markdown support.
//  Zero emojis. SVG icons only.
// ============================================================
'use client';

import { useMemo, useState } from 'react';
import type { ChatMessage } from '../../lib/types';
import { QuickReplies } from './QuickReplies';

interface Props {
    message: ChatMessage;
    onQuickReply: (text: string) => void;
    chipsDisabled: boolean;
    onEdit?: (id: string, newText: string) => void;
}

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

function UserIcon({ size = 14 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="#8B7AFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="8" cy="5" r="3" />
            <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" />
        </svg>
    );
}

/** Minimal markdown → HTML: bold, italic, bullet lists, line breaks */
function parseMarkdown(text: string): string {
    return text
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/^- (.+)$/gm, '<li>$1</li>')
        .replace(/((<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>')
        .replace(/\n/g, '<br />');
}

export function MessageBubble({ message, onQuickReply, chipsDisabled, onEdit }: Props) {
    const isAI = message.role === 'ai';
    const [editing, setEditing] = useState(false);
    const [editText, setEditText] = useState(message.text);

    const htmlContent = useMemo(
        () => isAI ? parseMarkdown(message.text) : null,
        [isAI, message.text],
    );

    const handleSaveEdit = () => {
        const trimmed = editText.trim();
        if (trimmed && onEdit) onEdit(message.id, trimmed);
        setEditing(false);
    };

    return (
        <div className={`intake-msg ${isAI ? 'intake-msg--ai' : 'intake-msg--user'}`}>
            <div className="intake-msg__icon">
                {isAI ? <BotIcon size={16} /> : <UserIcon size={16} />}
            </div>
            <div className="intake-msg__content">
                {!isAI && editing ? (
                    <div className="intake-msg__edit-wrap">
                        <textarea
                            className="intake-msg__edit-textarea"
                            value={editText}
                            onChange={e => setEditText(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSaveEdit(); }
                                if (e.key === 'Escape') { setEditing(false); setEditText(message.text); }
                            }}
                            autoFocus
                            rows={2}
                        />
                        <div className="intake-msg__edit-actions">
                            <button className="intake-msg__edit-save" onClick={handleSaveEdit}>Resend</button>
                            <button className="intake-msg__edit-cancel" onClick={() => { setEditing(false); setEditText(message.text); }}>Cancel</button>
                        </div>
                    </div>
                ) : (
                    <div className="intake-msg__bubble-wrap">
                        <div className="intake-msg__bubble">
                            {isAI ? (
                                <span dangerouslySetInnerHTML={{ __html: htmlContent! }} />
                            ) : (
                                message.text
                            )}
                        </div>
                        {!isAI && onEdit && (
                            <button
                                className="intake-msg__edit-btn"
                                title="Edit this message"
                                onClick={() => { setEditing(true); setEditText(message.text); }}
                            >
                                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 2l3 3-7 7H0V9l7-7z" /></svg>
                            </button>
                        )}
                    </div>
                )}
                {isAI && message.quickReplies && message.quickReplies.length > 0 && (
                    <QuickReplies
                        options={message.quickReplies}
                        onSelect={onQuickReply}
                        disabled={chipsDisabled}
                    />
                )}
            </div>
        </div>
    );
}
