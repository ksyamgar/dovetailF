'use client';

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { BeforeAfterComparison } from '@/types/project';

interface Props {
  comparison?: BeforeAfterComparison;
  projectName: string;
  compact?: boolean;
}

export const BeforeAfterSlider: React.FC<Props> = ({ comparison, projectName, compact = false }) => {
  const [position, setPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(0, Math.min(100, pct)));
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  if (!comparison?.beforeUrl || !comparison?.afterUrl) return null;

  const beforeLabel = comparison.beforeLabel || 'BEFORE';
  const afterLabel = comparison.afterLabel || 'AFTER';
  const title = comparison.title || 'BEFORE / AFTER';

  const renderStage = (fullscreenMode: boolean) => (
    <div
      ref={stageRef}
      tabIndex={0}
      role="slider"
      aria-label={`Before and after comparison for ${projectName}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(position)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setPosition((p) => Math.max(0, p - 4));
        if (e.key === 'ArrowRight') setPosition((p) => Math.min(100, p + 4));
      }}
      onPointerDown={(e) => {
        setIsDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (isDragging) updateFromClientX(e.clientX);
      }}
      onPointerUp={() => setIsDragging(false)}
      onPointerCancel={() => setIsDragging(false)}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: fullscreenMode ? '16 / 9' : compact ? '4 / 3' : '16 / 9',
        maxHeight: fullscreenMode ? '78vh' : compact ? '270px' : '540px',
        overflow: 'hidden',
        border: '1px solid var(--line)',
        background: '#111',
        cursor: 'ew-resize',
        userSelect: 'none',
        touchAction: 'none',
      }}
    >
      {/* Base Layer: AFTER */}
      <img
        src={comparison.afterUrl}
        alt={`${projectName} — ${afterLabel}`}
        draggable={false}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        }}
      />

      {/* Clipped Layer: BEFORE */}
      <img
        src={comparison.beforeUrl}
        alt={`${projectName} — ${beforeLabel}`}
        draggable={false}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
          clipPath: `inset(0 ${100 - position}% 0 0)`,
        }}
      />

      {/* Corner Badges */}
      <span
        style={{
          position: 'absolute',
          top: compact && !fullscreenMode ? '10px' : '16px',
          left: compact && !fullscreenMode ? '10px' : '16px',
          padding: compact && !fullscreenMode ? '3px 7px' : '5px 10px',
          background: 'rgba(17, 17, 17, 0.78)',
          backdropFilter: 'blur(6px)',
          color: '#fff',
          fontFamily: 'var(--mono)',
          fontSize: compact && !fullscreenMode ? '9px' : '10px',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          pointerEvents: 'none',
        }}
      >
        {beforeLabel}
      </span>

      <span
        style={{
          position: 'absolute',
          top: compact && !fullscreenMode ? '10px' : '16px',
          right: compact && !fullscreenMode ? '10px' : '16px',
          padding: compact && !fullscreenMode ? '3px 7px' : '5px 10px',
          background: 'rgba(255, 255, 255, 0.88)',
          backdropFilter: 'blur(6px)',
          color: '#111',
          fontFamily: 'var(--mono)',
          fontSize: compact && !fullscreenMode ? '9px' : '10px',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          pointerEvents: 'none',
        }}
      >
        {afterLabel}
      </span>

      {/* Divider Line & Handle */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: `${position}%`,
          width: '2px',
          background: '#fff',
          transform: 'translateX(-50%)',
          boxShadow: '0 0 12px rgba(0,0,0,0.45)',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: compact && !fullscreenMode ? '32px' : '44px',
            height: compact && !fullscreenMode ? '32px' : '44px',
            borderRadius: '50%',
            background: '#fff',
            color: '#111',
            border: '1px solid rgba(0,0,0,0.2)',
            boxShadow: '0 4px 18px rgba(0,0,0,0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--mono)',
            fontSize: compact && !fullscreenMode ? '10px' : '13px',
            fontWeight: 600,
            letterSpacing: '1px',
          }}
        >
          ◂▸
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ marginTop: compact ? '28px' : '48px', paddingTop: compact ? '20px' : 0, borderTop: compact ? '1px solid var(--line)' : 'none' }}>
      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '10px',
        }}
      >
        <div>
          <span
            style={{
              fontFamily: 'var(--mono)',
              fontSize: '9.5px',
              letterSpacing: '0.14em',
              color: 'var(--muted)',
              display: 'block',
            }}
          >
            {title.toUpperCase()}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsFullscreen(true)}
          style={{
            padding: '4px 9px',
            fontFamily: 'var(--mono)',
            fontSize: '9px',
            letterSpacing: '0.1em',
            border: '1px solid var(--line)',
            background: '#fff',
            color: 'var(--fg)',
            cursor: 'pointer',
          }}
        >
          ⛶ FULLSCREEN
        </button>
      </div>

      {!isFullscreen && renderStage(false)}

      {/* Quick Snap Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', gap: '6px' }}>
        <div style={{ display: 'flex', gap: '4px' }}>
          {[
            [100, beforeLabel],
            [50, '50/50'],
            [0, afterLabel],
          ].map(([pct, lbl]) => (
            <button
              key={String(lbl)}
              type="button"
              onClick={() => setPosition(Number(pct))}
              style={{
                padding: '4px 8px',
                fontFamily: 'var(--mono)',
                fontSize: '8.5px',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                border: '1px solid var(--line)',
                background: Math.abs(position - Number(pct)) < 2 ? '#111' : '#fff',
                color: Math.abs(position - Number(pct)) < 2 ? '#fff' : 'var(--fg)',
                cursor: 'pointer',
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {comparison.caption && (
        <p style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '8px', lineHeight: 1.5 }}>
          {comparison.caption}
        </p>
      )}

      {/* Fullscreen Modal */}
      {isFullscreen && (
        <div
          onClick={() => setIsFullscreen(false)}
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2500,
            background: 'rgba(12, 12, 12, 0.92)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: 'min(1280px, 95vw)', display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#fff' }}>
              <div>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: '#aaa', letterSpacing: '0.14em' }}>
                  {projectName.toUpperCase()} · {title.toUpperCase()}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {[
                  [100, beforeLabel],
                  [50, '50 / 50'],
                  [0, afterLabel],
                ].map(([pct, lbl]) => (
                  <button
                    key={`fs-${lbl}`}
                    type="button"
                    onClick={() => setPosition(Number(pct))}
                    style={{
                      padding: '5px 10px',
                      fontFamily: 'var(--mono)',
                      fontSize: '9.5px',
                      border: '1px solid #444',
                      background: Math.abs(position - Number(pct)) < 2 ? '#fff' : 'transparent',
                      color: Math.abs(position - Number(pct)) < 2 ? '#111' : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    {lbl}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  style={{
                    padding: '6px 14px',
                    fontFamily: 'var(--mono)',
                    fontSize: '10px',
                    background: '#fff',
                    color: '#111',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  CLOSE [ESC] ✕
                </button>
              </div>
            </div>

            {renderStage(true)}

            {comparison.caption && (
              <p style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#ccc', margin: 0 }}>
                {comparison.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
