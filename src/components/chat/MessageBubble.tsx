// ============================================================
//  MessageBubble.tsx — Resonant Stark chat bubble
//  Renders a single AI or user message with markdown support.
//  Zero emojis. SVG icons only.
// ============================================================
'use client';

import { Fragment, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { ChatMessage } from '../../lib/types';
import { ChatVisualization } from './ChatVisualization';
import { QuickReplies } from './QuickReplies';

interface Props {
    message: ChatMessage;
    onQuickReply: (text: string) => void;
    chipsDisabled: boolean;
    onEdit?: (id: string, newText: string) => void;
}

function BotIcon({ size = 14 }: { size?: number }) {
    return (
        <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="#00DDB3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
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
        <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="#8B7AFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="8" cy="5" r="3" />
            <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" />
        </svg>
    );
}

function renderInlineMarkdown(text: string) {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        return <Fragment key={index}>{part}</Fragment>;
    });
}

function renderMarkdown(text: string) {
    const lines = text.split('\n');
    const nodes: ReactNode[] = [];
    let listItems: ReactNode[][] = [];
    let listKind: 'ul' | 'ol' | null = null;

    const flushList = () => {
        if (!listKind || listItems.length === 0) return;
        const Tag = listKind;
        nodes.push(
            <Tag key={`list-${nodes.length}`}>
                {listItems.map((item, index) => (
                    <li key={index}>{item}</li>
                ))}
            </Tag>,
        );
        listItems = [];
        listKind = null;
    };

    lines.forEach((line, index) => {
        const unordered = line.match(/^\s*[-*]\s+(.+)$/);
        const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);

        if (unordered || ordered) {
            const nextKind = unordered ? 'ul' : 'ol';
            if (listKind && listKind !== nextKind) flushList();
            listKind = nextKind;
            listItems.push(renderInlineMarkdown((unordered ?? ordered)![1]));
            return;
        }

        flushList();

        if (!line.trim()) {
            nodes.push(<br key={`br-${index}`} />);
            return;
        }

        nodes.push(
            <p key={`p-${index}`}>
                {renderInlineMarkdown(line)}
            </p>,
        );
    });

    flushList();
    return nodes;
}

function getMessageVisualizations(message: ChatMessage) {
    if (message.visualizations && message.visualizations.length > 0) {
        return message.visualizations;
    }
    return message.visualization ? [message.visualization] : [];
}

export function MessageBubble({ message, onQuickReply, chipsDisabled, onEdit }: Props) {
    const isAI = message.role === 'ai';
    const [editing, setEditing] = useState(false);
    const [editText, setEditText] = useState(message.text);
    const visualizations = isAI ? getMessageVisualizations(message) : [];

    const renderedContent = useMemo(
        () => isAI ? renderMarkdown(message.text) : null,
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
                                <span className="intake-msg__markdown">{renderedContent}</span>
                            ) : (
                                message.text
                            )}
                            {visualizations.map((visualization, index) => (
                                <ChatVisualization
                                    key={`${message.id}-${visualization.type}-${index}`}
                                    type={visualization.type}
                                />
                            ))}
                        </div>
                        {!isAI && onEdit && (
                            <button
                                className="intake-msg__edit-btn"
                                title="Edit this message"
                                aria-label="Edit this message"
                                onClick={() => { setEditing(true); setEditText(message.text); }}
                            >
                                <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 2l3 3-7 7H0V9l7-7z" /></svg>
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
