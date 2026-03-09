// ============================================================
//  MessageBubble.tsx — Pure chat bubble component
//  Renders a single AI or user message with markdown support.
// ============================================================

import { useMemo, useState } from 'react';
import type { ChatMessage } from '../../lib/types';
import { QuickReplies } from './QuickReplies';

interface Props {
    message: ChatMessage;
    onQuickReply: (text: string) => void;
    chipsDisabled: boolean;
    onEdit?: (id: string, newText: string) => void;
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
        <div className={`msg ${isAI ? 'msg-ai' : 'msg-user'}`}>
            <div className="msg-icon">{isAI ? '🤖' : '👤'}</div>
            <div className="msg-content">
                {!isAI && editing ? (
                    <div className="msg-edit-wrap">
                        <textarea
                            className="msg-edit-textarea"
                            value={editText}
                            onChange={e => setEditText(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSaveEdit(); }
                                if (e.key === 'Escape') { setEditing(false); setEditText(message.text); }
                            }}
                            autoFocus
                            rows={2}
                        />
                        <div className="msg-edit-actions">
                            <button className="msg-edit-save" onClick={handleSaveEdit}>✓ Resend</button>
                            <button className="msg-edit-cancel" onClick={() => { setEditing(false); setEditText(message.text); }}>✕ Cancel</button>
                        </div>
                    </div>
                ) : (
                    <div className="msg-bubble-wrap">
                        <div className="msg-bubble">
                            {isAI ? (
                                <span dangerouslySetInnerHTML={{ __html: htmlContent! }} />
                            ) : (
                                message.text
                            )}
                        </div>
                        {!isAI && onEdit && (
                            <button
                                className="msg-edit-btn"
                                title="Edit this message"
                                onClick={() => { setEditing(true); setEditText(message.text); }}
                            >✏️</button>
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
