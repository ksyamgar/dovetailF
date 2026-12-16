import React from 'react';
import type { Metadata } from 'next';
import { getApproachContent, getPageSeo } from '@/lib/data/site';

export const revalidate = 30;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo('approach');
  return {
    title: seo?.metaTitle || 'Approach — Dovetail Architecture',
    description:
      seo?.metaDescription ||
      'Himalayan architectural methodology grounded in Place, Time, and Continuity.',
    keywords: seo?.keywords ? seo.keywords.split(',').map((k) => k.trim()) : undefined,
  };
}

export default async function ApproachPage() {
  const approach = await getApproachContent();

  return (
    <div className="approach-page">
      <section
        className="approach-page-hero"
        style={{ maxWidth: '1600px', margin: '100px auto 0', padding: '60px 48px 80px', borderBottom: '1px solid var(--line)' }}
      >
        <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', letterSpacing: '0.18em', color: 'var(--muted)' }}>
          {approach.heroEyebrow}
        </span>
        <h1
          className="approach-page-title"
          style={{
            fontFamily: 'var(--serif)',
            fontSize: 'clamp(52px, 8vw, 108px)',
            fontWeight: 400,
            lineHeight: 0.95,
            letterSpacing: '-0.02em',
            margin: '24px 0 36px',
            whiteSpace: 'pre-line',
          }}
        >
          {approach.heroTitle}
        </h1>
        <p className="approach-page-intro" style={{ fontSize: '16px', lineHeight: 1.9, color: '#444', maxWidth: '720px', fontWeight: 300 }}>
          {approach.heroSubtitle}
        </p>
        {approach.methodologyText && (
          <p style={{ fontSize: '14px', lineHeight: 1.85, color: '#555', maxWidth: '720px', marginTop: '18px' }}>
            {approach.methodologyText}
          </p>
        )}
      </section>

      {/* Pillars Section */}
      <section className="approach-pillars-section" style={{ maxWidth: '1600px', margin: '0 auto', padding: '0 48px' }}>
        {approach.pillars.map((pillar, idx) => (
          <div
            key={pillar.id}
            className="pillar-row"
            style={{
              display: 'grid',
              gridTemplateColumns: '100px 1.2fr 1.8fr',
              gap: '60px',
              padding: '80px 0',
              borderBottom: '1px solid var(--line)',
            }}
          >
            <div className="pillar-index" style={{ fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '0.18em', color: 'var(--muted)' }}>
              {pillar.indexLabel || `0${idx + 1}`}
            </div>
            <div className="pillar-title-wrap">
              <h2 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(38px, 4vw, 56px)', fontWeight: 400, lineHeight: 1, marginBottom: '12px' }}>
                {pillar.title}
              </h2>
              {pillar.tagline && (
                <span className="pillar-tagline" style={{ fontFamily: 'var(--mono)', fontSize: '9px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted)' }}>
                  {pillar.tagline}
                </span>
              )}
            </div>
            <div className="pillar-content" style={{ fontSize: '14px', lineHeight: 1.95, color: '#333', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <p>{pillar.description}</p>
              {pillar.quote && (
                <blockquote
                  className="pillar-quote"
                  style={{ fontFamily: 'var(--serif)', fontSize: '20px', fontStyle: 'italic', lineHeight: 1.5, color: 'var(--ink)', borderLeft: '2px solid var(--ink)', paddingLeft: '20px', margin: '16px 0' }}
                >
                  &ldquo;{pillar.quote}&rdquo;
                </blockquote>
              )}
              {pillar.secondaryDescription && <p>{pillar.secondaryDescription}</p>}
              {pillar.image && (
                <img
                  src={pillar.image}
                  alt={pillar.title}
                  style={{ width: '100%', maxHeight: '380px', objectFit: 'cover', border: '1px solid var(--line)' }}
                />
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Research & Field Studies */}
      {approach.publications && approach.publications.length > 0 && (
        <section
          className="studio-research-section"
          style={{ maxWidth: '1600px', margin: '0 auto', padding: '80px 48px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '40px' }}
        >
          {approach.publications.map((pub) => (
            <article key={pub.id} className="research-card" style={{ borderTop: '1px solid var(--line-med)', paddingTop: '24px' }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>{pub.label}</span>
              <h3 style={{ fontFamily: 'var(--serif)', fontSize: '24px', margin: '8px 0' }}>{pub.title}</h3>
              <p style={{ fontSize: '13px', color: '#555', lineHeight: 1.7 }}>{pub.summary}</p>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
