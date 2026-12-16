'use client';

import React, { useEffect, useState } from 'react';
import { ConfirmOptions, registerConfirmListener } from '@/lib/ui/confirm';

interface PendingState {
  options: ConfirmOptions;
  resolve: (accepted: boolean) => void;
}

export default function ConfirmDialog() {
  const [pending, setPending] = useState<PendingState | null>(null);

  useEffect(() => {
    registerConfirmListener(setPending);
    return () => registerConfirmListener(null);
  }, []);

  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') pending.resolve(false);
      if (e.key === 'Enter') {
        e.preventDefault();
        pending.resolve(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pending]);

  if (!pending) return null;

  const { options, resolve } = pending;
  const tone = options.tone || 'danger';
  const accentColor = tone === 'danger' ? '#b91c1c' : tone === 'warn' ? '#d97706' : '#1a1a1a';
  const confirmBg = tone === 'danger' ? '#b91c1c' : tone === 'warn' ? '#b45309' : '#1a1a1a';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dovetail-confirm-title"
      onClick={() => resolve(false)}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        background: 'rgba(15, 15, 15, 0.48)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '460px',
          background: '#faf9f6',
          border: '1px solid #d8d5cc',
          borderLeft: `4px solid ${accentColor}`,
          boxShadow: '0 22px 54px rgba(0, 0, 0, 0.24)',
          padding: '24px 26px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div
          style={{
            fontFamily: "var(--font-mono, 'DM Mono', monospace)",
            fontSize: '9.5px',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: accentColor,
          }}
        >
          {tone === 'danger' ? 'DESTRUCTIVE ACTION · CONFIRMATION REQUIRED' : 'STUDIO CONFIRMATION'}
        </div>

        <h3
          id="dovetail-confirm-title"
          style={{
            fontFamily: "var(--font-serif, 'Cormorant Garamond', Georgia, serif)",
            fontSize: '24px',
            fontWeight: 400,
            lineHeight: 1.2,
            margin: 0,
            color: '#1a1a1a',
          }}
        >
          {options.title || 'Are you sure?'}
        </h3>

        <p
          style={{
            fontFamily: "var(--font-mono, 'DM Mono', monospace)",
            fontSize: '11.5px',
            lineHeight: 1.65,
            color: '#4a4a44',
            margin: 0,
            wordBreak: 'break-word',
          }}
        >
          {options.message}
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            paddingTop: '12px',
            marginTop: '4px',
            borderTop: '1px solid #e5e2d9',
          }}
        >
          <button
            type="button"
            onClick={() => resolve(false)}
            style={{
              background: '#fff',
              color: '#1a1a1a',
              border: '1px solid #d8d5cc',
              padding: '9px 18px',
              fontFamily: "var(--font-mono, 'DM Mono', monospace)",
              fontSize: '10px',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            {options.cancelLabel || 'CANCEL'}
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => resolve(true)}
            style={{
              background: confirmBg,
              color: '#fff',
              border: `1px solid ${confirmBg}`,
              padding: '9px 18px',
              fontFamily: "var(--font-mono, 'DM Mono', monospace)",
              fontSize: '10px',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            {options.confirmLabel || 'CONFIRM'}
          </button>
        </div>
      </div>
    </div>
  );
}
