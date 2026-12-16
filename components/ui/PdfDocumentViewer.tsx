'use client';

import React, { useState } from 'react';
import { PdfAttachment } from '@/types/project';

interface PdfDocumentViewerProps {
  pdf: PdfAttachment;
  fallbackTitle?: string;
}

export const PdfDocumentViewer: React.FC<PdfDocumentViewerProps> = ({ pdf, fallbackTitle }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (!pdf?.url) return null;

  const isLandscape = pdf.orientation === 'landscape';
  const title = pdf.title || fallbackTitle || 'Architectural Dossier (PDF)';

  const resolvedUrl = pdf.url.includes('res.cloudinary.com')
    ? `/api/pdf/proxy?url=${encodeURIComponent(pdf.url)}`
    : pdf.url;

  // Hide browser PDF toolbar when downloads are disabled
  const embedSrc = pdf.allowDownload
    ? resolvedUrl
    : `${resolvedUrl}${resolvedUrl.includes('#') ? '&' : '#'}toolbar=0&navpanes=0&scrollbar=1`;

  return (
    <section
      style={{
        margin: '48px 0',
        border: '1px solid var(--line)',
        background: '#fff',
      }}
      onContextMenu={(e) => {
        if (!pdf.allowDownload) e.preventDefault();
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          padding: '14px 20px',
          borderBottom: '1px solid var(--line)',
          background: '#faf9f5',
        }}
      >
        <div>
          <span
            style={{
              fontFamily: 'var(--mono)',
              fontSize: '9.5px',
              letterSpacing: '0.14em',
              color: 'var(--muted)',
              textTransform: 'uppercase',
              display: 'block',
            }}
          >
            DOCUMENTATION READER · {pdf.orientation.toUpperCase()} FORMAT
          </span>
          <h3 style={{ fontFamily: 'var(--serif)', fontSize: '20px', fontWeight: 400, margin: '4px 0 0' }}>
            {title}
          </h3>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            style={{
              padding: '8px 14px',
              border: '1px solid var(--line)',
              background: '#fff',
              fontFamily: 'var(--mono)',
              fontSize: '10px',
              letterSpacing: '0.1em',
              cursor: 'pointer',
            }}
          >
            {isFullscreen ? 'EXIT FULLSCREEN' : 'READ FULLSCREEN'}
          </button>

          {pdf.allowDownload ? (
            <a
              href={pdf.url}
              download
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '8px 16px',
                background: '#111',
                color: '#fff',
                border: '1px solid #111',
                fontFamily: 'var(--mono)',
                fontSize: '10px',
                letterSpacing: '0.1em',
                textDecoration: 'none',
              }}
            >
              DOWNLOAD PDF ↓
            </a>
          ) : (
            <span
              style={{
                padding: '8px 12px',
                border: '1px solid var(--line)',
                fontFamily: 'var(--mono)',
                fontSize: '9.5px',
                color: 'var(--muted)',
                letterSpacing: '0.08em',
              }}
            >
              VIEW ONLY · DOWNLOAD DISABLED
            </span>
          )}
        </div>
      </div>

      {/* Viewer Container */}
      <div
        style={
          isFullscreen
            ? {
                position: 'fixed',
                inset: 0,
                zIndex: 2000,
                background: '#1a1a1a',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
              }
            : {
                padding: '20px',
                background: '#f3f2ee',
                display: 'flex',
                justifyContent: 'center',
              }
        }
      >
        {isFullscreen && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', color: '#fff' }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: '11px' }}>{title}</span>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              style={{
                padding: '6px 14px',
                background: '#fff',
                color: '#111',
                border: 'none',
                fontFamily: 'var(--mono)',
                fontSize: '10px',
                cursor: 'pointer',
              }}
            >
              CLOSE ×
            </button>
          </div>
        )}

        <iframe
          src={embedSrc}
          title={title}
          style={{
            width: isFullscreen ? '100%' : isLandscape ? '100%' : 'min(760px, 100%)',
            height: isFullscreen ? '100%' : isLandscape ? '560px' : '820px',
            border: '1px solid var(--line)',
            background: '#fff',
          }}
        />
      </div>
    </section>
  );
};
