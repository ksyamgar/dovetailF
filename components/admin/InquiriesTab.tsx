'use client';

import React, { useState } from 'react';
import { InquirySubmission } from '@/types/project';
import { cmsStyles } from './AdminStyles';
import InfoHint from './InfoHint';

interface Props {
  inquiries: InquirySubmission[];
  onUpdate: (next: InquirySubmission[]) => void;
  onNotify?: (msg: string) => void;
}

interface SuggestedReply {
  subject: string;
  body: string;
  nextSteps: string[];
  cached?: boolean;
  tokensUsed?: number;
}

export default function InquiriesTab({ inquiries, onUpdate, onNotify }: Props) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'important' | 'archived'>('all');
  const [search, setSearch] = useState('');
  const [toneById, setToneById] = useState<Record<string, 'warm' | 'professional' | 'site_visit'>>({});
  const [replies, setReplies] = useState<Record<string, SuggestedReply>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const filtered = inquiries.filter((inq) => {
    if (filter === 'unread' && inq.status !== 'unread') return false;
    if (filter === 'important' && !inq.isImportant) return false;
    if (filter === 'archived' && inq.status !== 'archived') return false;
    if (filter !== 'archived' && inq.status === 'archived') return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        inq.fullName.toLowerCase().includes(q) ||
        inq.email.toLowerCase().includes(q) ||
        inq.message.toLowerCase().includes(q) ||
        (inq.location || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const setStatus = (id: string | undefined, status: InquirySubmission['status']) => {
    onUpdate(inquiries.map((i) => (i.id === id ? { ...i, status } : i)));
  };

  const toggleImportant = (id: string | undefined) => {
    onUpdate(inquiries.map((i) => (i.id === id ? { ...i, isImportant: !i.isImportant } : i)));
  };

  const suggestReply = async (inq: InquirySubmission, force = false) => {
    const id = inq.id || inq.email;
    const tone = toneById[id] || 'warm';
    setLoadingId(id);
    try {
      const res = await fetch('/api/ai/reply', {
        method: 'POST',
        signal: AbortSignal.timeout(28000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryId: id,
          fullName: inq.fullName,
          location: inq.location,
          serviceType: inq.serviceType,
          message: inq.message,
          tone,
          force,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'AI reply failed');
      setReplies((prev) => ({
        ...prev,
        [id]: { ...json.reply, cached: json.cached, tokensUsed: json.tokensUsed },
      }));
      onNotify?.(json.cached ? 'Loaded cached AI reply (0 tokens)' : `Suggested reply ready (${json.tokensUsed} tokens)`);
    } catch (e: unknown) {
      onNotify?.(e instanceof Error ? e.message : 'OpenRouter reply suggestion failed');
    } finally {
      setLoadingId(null);
    }
  };

  const openBlankComposer = (inq: InquirySubmission) => {
    const key = inq.id || inq.email;
    if (!replies[key]) {
      setReplies((prev) => ({
        ...prev,
        [key]: {
          subject: `Re: Dovetail Architecture Inquiry — ${inq.serviceType || 'Project Brief'}`,
          body: `Dear ${inq.fullName},\n\nThank you for reaching out to Dovetail Architecture.\n\nWarm regards,\nAr. Karan Sharma\nDovetail Architecture Studio`,
          nextSteps: [],
        },
      }));
    }
  };

  const sendEmailNow = async (inq: InquirySubmission) => {
    const key = inq.id || inq.email;
    const draft = replies[key];
    if (!draft?.body?.trim()) return;
    setSendingId(key);
    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: inq.email,
          subject: draft.subject || 'Re: Dovetail Architecture Inquiry',
          text: draft.body,
          inquiryId: inq.id,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Send failed');
      setStatus(inq.id, 'read');
      onNotify?.(`Email sent directly to ${inq.email}`);
    } catch (e: unknown) {
      onNotify?.(e instanceof Error ? e.message : 'Failed to send email');
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div style={cmsStyles.card}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h3 style={cmsStyles.sectionTitle}>
            Messages &amp; Client Inquiries
            <InfoHint
              title="Client Inbox & AI Reply Assistant"
              summary="Displays all project and contact inquiries submitted from your website. Reply directly by email or let the AI assistant draft a response."
              howToUse="Choose a reply tone and click '✨ SUGGEST AI REPLY' to draft an answer, review/edit the text, then click 'SEND EMAIL NOW ↗'."
            />
          </h3>
          <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
            AI reply drafts run ONLY when clicked and saved drafts are reused automatically to preserve your daily AI limit.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(['all', 'unread', 'important', 'archived'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              style={filter === f ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, location, or message..."
          style={cmsStyles.input}
        />
      </div>

      {filtered.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
          No inquiries match the current filter.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filtered.map((inq) => {
            const key = inq.id || inq.email;
            const suggestion = replies[key];
            const currentTone = toneById[key] || 'warm';

            return (
              <div
                key={key}
                style={{
                  padding: '16px',
                  background: inq.status === 'unread' ? '#faf9f6' : '#fff',
                  border: '1px solid var(--line)',
                  borderLeft: inq.status === 'unread' ? '3px solid #1a1a1a' : '1px solid var(--line)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: '17px', marginBottom: '4px' }}>
                      {inq.fullName}{' '}
                      {inq.isImportant && (
                        <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', background: '#1a1a1a', color: '#fff', padding: '2px 6px', marginLeft: '6px' }}>
                          PRIORITY
                        </span>
                      )}
                    </div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '10.5px', color: 'var(--muted)' }}>
                      {inq.email} {inq.phone ? `· ${inq.phone}` : ''} {inq.location ? `· ${inq.location}` : ''}
                      {inq.serviceType ? ` · ${inq.serviceType}` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      value={currentTone}
                      onChange={(e) => setToneById((prev) => ({ ...prev, [key]: e.target.value as 'warm' | 'professional' | 'site_visit' }))}
                      style={{ ...cmsStyles.input, width: 'auto', padding: '7px 10px' }}
                    >
                      <option value="warm">Warm Studio Tone</option>
                      <option value="professional">Formal Brief Tone</option>
                      <option value="site_visit">Site Visit Invite</option>
                    </select>
                    <button
                      type="button"
                      disabled={loadingId === key}
                      onClick={() => suggestReply(inq, false)}
                      style={cmsStyles.btnSecondary}
                    >
                      {loadingId === key ? 'THINKING...' : '✨ SUGGEST AI REPLY'}
                    </button>
                    <button type="button" onClick={() => toggleImportant(inq.id)} style={cmsStyles.btnSecondary}>
                      {inq.isImportant ? '★ STARRED' : '☆ STAR'}
                    </button>
                    <button type="button" onClick={() => setStatus(inq.id, inq.status === 'unread' ? 'read' : 'unread')} style={cmsStyles.btnSecondary}>
                      {inq.status === 'unread' ? 'MARK READ' : 'MARK UNREAD'}
                    </button>
                    <button type="button" onClick={() => setStatus(inq.id, inq.status === 'archived' ? 'read' : 'archived')} style={cmsStyles.btnSecondary}>
                      {inq.status === 'archived' ? 'UNARCHIVE' : 'ARCHIVE'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openBlankComposer(inq)}
                      style={cmsStyles.btnPrimary}
                    >
                      COMPOSE REPLY
                    </button>
                  </div>
                </div>

                <p style={{ fontFamily: 'var(--mono)', fontSize: '11.5px', lineHeight: 1.6, margin: '12px 0 0', color: 'var(--fg)' }}>
                  {inq.message}
                </p>

                {suggestion && (
                  <div style={{ marginTop: '14px', padding: '14px', background: '#fff', border: '1px solid var(--line)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
                        AI SUGGESTED REPLY · {suggestion.cached ? 'FROM CACHE (0 TOKENS)' : `${suggestion.tokensUsed || 0} TOKENS`}
                      </span>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          disabled={sendingId === key}
                          onClick={() => sendEmailNow(inq)}
                          style={cmsStyles.btnPrimary}
                        >
                          {sendingId === key ? 'SENDING...' : 'SEND EMAIL NOW ↗'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(suggestion.body);
                            onNotify?.('Suggested reply copied');
                          }}
                          style={cmsStyles.btnSecondary}
                        >
                          COPY TEXT
                        </button>
                        <button type="button" onClick={() => suggestReply(inq, true)} style={cmsStyles.btnSecondary}>
                          REGENERATE
                        </button>
                      </div>
                    </div>
                    <input
                      value={suggestion.subject}
                      onChange={(e) =>
                        setReplies((prev) => ({ ...prev, [key]: { ...suggestion, subject: e.target.value } }))
                      }
                      style={{ ...cmsStyles.input, marginBottom: '8px', fontWeight: 600 }}
                    />
                    <textarea
                      rows={5}
                      value={suggestion.body}
                      onChange={(e) =>
                        setReplies((prev) => ({ ...prev, [key]: { ...suggestion, body: e.target.value } }))
                      }
                      style={cmsStyles.textarea}
                    />
                    {suggestion.nextSteps?.length > 0 && (
                      <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '8px' }}>
                        Suggested Next Steps: {suggestion.nextSteps.join(' · ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
