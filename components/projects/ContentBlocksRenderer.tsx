import React from 'react';
import { ContentBlock } from '@/types/project';

interface Props {
  blocks?: ContentBlock[];
}

export const ContentBlocksRenderer: React.FC<Props> = ({ blocks }) => {
  if (!blocks || blocks.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', margin: '40px 0' }}>
      {blocks.map((block) => {
        if (block.type === 'heading') {
          return (
            <h2
              key={block.id}
              style={{
                fontFamily: 'var(--serif)',
                fontSize: 'clamp(28px, 3vw, 40px)',
                fontWeight: 400,
                lineHeight: 1.15,
                margin: '16px 0 4px',
              }}
            >
              {block.text}
            </h2>
          );
        }

        if (block.type === 'subheading') {
          return (
            <h3
              key={block.id}
              style={{
                fontFamily: 'var(--mono)',
                fontSize: '12px',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
                margin: '12px 0 0',
              }}
            >
              {block.text}
            </h3>
          );
        }

        if (block.type === 'paragraph' || block.type === 'normal') {
          return (
            <p
              key={block.id}
              style={{
                fontSize: block.type === 'paragraph' ? '16px' : '14px',
                lineHeight: 1.85,
                color: '#2b2b2b',
                margin: 0,
                whiteSpace: 'pre-line',
              }}
            >
              {block.text}
            </p>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={block.id}
              style={{
                fontFamily: 'var(--serif)',
                fontSize: '22px',
                fontStyle: 'italic',
                lineHeight: 1.5,
                borderLeft: '2px solid #111',
                paddingLeft: '20px',
                margin: '12px 0',
                color: '#111',
              }}
            >
              {block.text}
            </blockquote>
          );
        }

        if (block.type === 'bullet_list') {
          return (
            <ul key={block.id} style={{ paddingLeft: '22px', margin: 0, display: 'flex', flexDirection: 'column', gap: '8px', lineHeight: 1.7 }}>
              {(block.items || []).map((it, i) => (
                <li key={i}>{it}</li>
              ))}
            </ul>
          );
        }

        if (block.type === 'numbered_list') {
          return (
            <ol key={block.id} style={{ paddingLeft: '22px', margin: 0, display: 'flex', flexDirection: 'column', gap: '8px', lineHeight: 1.7 }}>
              {(block.items || []).map((it, i) => (
                <li key={i}>{it}</li>
              ))}
            </ol>
          );
        }

        if (block.type === 'image' && block.mediaUrl) {
          return (
            <figure key={block.id} style={{ margin: '12px 0' }}>
              <img
                src={block.mediaUrl}
                alt={block.caption || 'Architectural plate'}
                style={{ width: '100%', maxHeight: '640px', objectFit: 'cover', border: '1px solid var(--line)' }}
              />
              {block.caption && (
                <figcaption style={{ fontFamily: 'var(--mono)', fontSize: '10.5px', color: 'var(--muted)', marginTop: '8px' }}>
                  {block.caption}
                </figcaption>
              )}
            </figure>
          );
        }

        if (block.type === 'chart' && block.chartData && block.chartData.length > 0) {
          const maxVal = Math.max(...block.chartData.map((d) => d.value), 1);
          return (
            <div key={block.id} style={{ padding: '24px', border: '1px solid var(--line)', background: '#fff' }}>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '0.14em', color: 'var(--muted)', marginBottom: '16px', textTransform: 'uppercase' }}>
                {block.chartTitle || 'ARCHITECTURAL METRICS'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {block.chartData.map((d, i) => (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '11px', marginBottom: '4px' }}>
                      <span>{d.label}</span>
                      <span>
                        {d.value}
                        {d.unit ? ` ${d.unit}` : ''}
                      </span>
                    </div>
                    <div style={{ height: '8px', background: '#eee', width: '100%' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(100, (d.value / maxVal) * 100)}%`,
                          background: '#111',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        if (block.type === 'timeline' && block.timelineItems && block.timelineItems.length > 0) {
          return (
            <div key={block.id} style={{ padding: '24px', border: '1px solid var(--line)', background: '#fff' }}>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '0.14em', color: 'var(--muted)', marginBottom: '16px' }}>
                PROJECT TIMELINE
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', borderLeft: '1px solid var(--line)', paddingLeft: '20px' }}>
                {block.timelineItems.map((t, i) => (
                  <div key={i}>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>{t.date}</div>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: '18px', margin: '2px 0' }}>{t.title}</div>
                    <div style={{ fontSize: '13px', color: '#444', lineHeight: 1.6 }}>{t.description}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
};
