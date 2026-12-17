'use client';

import React, { useState } from 'react';

interface InfoHintProps {
  title: string;
  summary: string;
  howToUse?: string;
  align?: 'left' | 'right';
}

/**
 * Compact architectural `?` badge that reveals plain-language guidance
 * ("What it is" + "How to use") on hover or focus/click.
 */
export default function InfoHint({
  title,
  summary,
  howToUse,
  align = 'left',
}: InfoHintProps) {
  const [open, setOpen] = useState(false);

  return (
    <span
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', verticalAlign: 'middle', marginLeft: '6px' }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={`Info about ${title}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        style={{
          width: '16px',
          height: '16px',
          borderRadius: '50%',
          border: '1px solid #bdb9ae',
          background: open ? '#1a1a1a' : '#faf9f6',
          color: open ? '#fff' : '#5a5852',
          fontFamily: "var(--font-mono, 'DM Mono', monospace)",
          fontSize: '10px',
          lineHeight: 1,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'help',
          padding: 0,
        }}
      >
        ?
      </button>

      {open && (
        <div
          role="tooltip"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            ...(align === 'right' ? { right: 0 } : { left: 0 }),
            width: '280px',
            zIndex: 1200,
            background: '#faf9f6',
            border: '1px solid #1a1a1a',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.16)',
            padding: '12px 14px',
            textAlign: 'left',
            pointerEvents: 'none',
            textTransform: 'none',
            letterSpacing: 'normal',
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-serif, 'Cormorant Garamond', Georgia, serif)",
              fontSize: '15px',
              fontWeight: 600,
              color: '#1a1a1a',
              marginBottom: '6px',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontFamily: "var(--font-mono, 'DM Mono', monospace)",
              fontSize: '10.5px',
              lineHeight: 1.55,
              color: '#3a3935',
              marginBottom: howToUse ? '8px' : 0,
            }}
          >
            {summary}
          </div>
          {howToUse && (
            <div
              style={{
                borderTop: '1px solid #e2dfd5',
                paddingTop: '7px',
                fontFamily: "var(--font-mono, 'DM Mono', monospace)",
                fontSize: '10px',
                lineHeight: 1.5,
                color: '#5a5852',
              }}
            >
              <strong style={{ color: '#1a1a1a' }}>How to use:</strong> {howToUse}
            </div>
          )}
        </div>
      )}
    </span>
  );
}
