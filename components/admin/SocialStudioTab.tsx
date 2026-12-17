'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Project, BlogPost, ApproachPageContent, ContactPageContent } from '@/types/project';
import { cmsStyles } from './AdminStyles';
import type { SocialKitPayload } from '@/app/api/ai/social/route';
import InfoHint from './InfoHint';

interface Props {
  projects: Project[];
  blogPosts: BlogPost[];
  approach: ApproachPageContent;
  contact: ContactPageContent;
  onNotify: (msg: string) => void;
  onProjectsUpdated: () => Promise<void>;
}

type Platform = 'instagram' | 'linkedin' | 'twitter' | 'pinterest' | 'facebook';

interface PageSeoEntry {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
}

const STATIC_PAGES = [
  { slug: 'home', title: 'Home & 3D Topographic Map', context: 'Dovetail Architecture interactive 3D Himalayan map, projects, and practice overview.' },
  { slug: 'projects', title: 'Selected Works Archive', context: 'Full portfolio of conservation, residential, hospitality, interiors, and public architecture across Himachal, Ladakh, Uttarakhand.' },
  { slug: 'approach', title: 'Approach & Methodology', context: 'Place, Time, Continuity — topographic listening, kath-kuni timber stone craft, adaptive reuse.' },
  { slug: 'blog', title: 'Studio Journal & Field Notes', context: 'Architectural research, seismic resilience essays, field documentation monographs.' },
  { slug: 'contact', title: 'Contact & Commissions', context: 'Studio enquiry form, Palampur main studio, Himalayan architectural consultations.' },
];

export default function SocialStudioTab({
  projects,
  blogPosts,
  onNotify,
  onProjectsUpdated,
}: Props) {
  const [subMode, setSubMode] = useState<'social' | 'seo'>('social');

  // Social generator state
  const [sourceType, setSourceType] = useState<'project' | 'blog' | 'page'>('project');
  const [selectedSlug, setSelectedSlug] = useState<string>(projects[0]?.slug || 'shey-palace');
  const [tone, setTone] = useState<string>('editorial');
  const [platform, setPlatform] = useState<Platform>('instagram');
  const [kit, setKit] = useState<SocialKitPayload | null>(null);
  const [kitMeta, setKitMeta] = useState<{ cached?: boolean; tokensUsed?: number; model?: string } | null>(null);
  const [generatingSocial, setGeneratingSocial] = useState(false);
  const [socialError, setSocialError] = useState<string | null>(null);

  // SEO manager state
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model: string; cachedCount: number; totalTokens: number } | null>(null);
  const [pageSeo, setPageSeo] = useState<Record<string, PageSeoEntry>>({});
  const [busySeoKey, setBusySeoKey] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const loadSeoState = useCallback(async () => {
    try {
      const res = await fetch('/api/ai/seo');
      if (res.ok) {
        const json = await res.json();
        setAiStatus({
          configured: Boolean(json.configured),
          model: json.model || '',
          cachedCount: json.cachedCount || 0,
          totalTokens: json.totalTokens || 0,
        });
        if (json.pageSeo) setPageSeo(json.pageSeo);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadSeoState();
  }, [loadSeoState]);

  // Check cached social kit when selection changes (0 tokens!)
  useEffect(() => {
    if (!selectedSlug) return;
    const cacheKey = `social:${sourceType}:${selectedSlug}:${tone}`;
    fetch(`/api/ai/social?cacheKey=${encodeURIComponent(cacheKey)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.hit && d.payload) {
          setKit(d.payload);
          setKitMeta({ cached: true, tokensUsed: 0, model: d.model || 'cache' });
        } else {
          setKit(null);
          setKitMeta(null);
        }
      })
      .catch(() => {});
  }, [sourceType, selectedSlug, tone]);

  const currentItem = (() => {
    if (sourceType === 'project') {
      const p = projects.find((x) => x.slug === selectedSlug) || projects[0];
      return {
        slug: p?.slug || '',
        title: p?.name || '',
        location: p?.location || '',
        image: p?.heroImage || '/logo.png',
        gallery: (p?.images || []).slice(0, 8),
        summary: `${p?.type || ''} · ${p?.lead || ''} ${p?.description || ''}`,
        shareUrl: typeof window !== 'undefined' ? `${window.location.origin}/projects/${p?.slug}` : `/projects/${p?.slug}`,
      };
    }
    if (sourceType === 'blog') {
      const b = blogPosts.find((x) => x.slug === selectedSlug) || blogPosts[0];
      return {
        slug: b?.slug || '',
        title: b?.title || '',
        location: 'Dovetail Journal',
        image: b?.coverImage || '/logo.png',
        gallery: b?.coverImage ? [b.coverImage] : [],
        summary: `${b?.category || ''} · ${b?.excerpt || ''}`,
        shareUrl: typeof window !== 'undefined' ? `${window.location.origin}/blog/${b?.slug}` : `/blog/${b?.slug}`,
      };
    }
    const pg = STATIC_PAGES.find((x) => x.slug === selectedSlug) || STATIC_PAGES[0];
    return {
      slug: pg.slug,
      title: pg.title,
      location: 'Western Himalayas',
      image: projects[0]?.heroImage || '/logo.png',
      gallery: projects[0]?.heroImage ? [projects[0].heroImage] : [],
      summary: pg.context,
      shareUrl: typeof window !== 'undefined' ? `${window.location.origin}/${pg.slug === 'home' ? '' : pg.slug}` : '/',
    };
  })();

  const downloadImageFile = async (url: string, filename: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
      onNotify(`Downloaded ${filename}`);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleGenerateSocial = async (force = false) => {
    if (!currentItem.slug) return;
    setGeneratingSocial(true);
    setSocialError(null);
    try {
      const res = await fetch('/api/ai/social', {
        method: 'POST',
        signal: AbortSignal.timeout(30000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: sourceType,
          slug: currentItem.slug,
          title: currentItem.title,
          location: currentItem.location,
          summary: currentItem.summary,
          shareUrl: currentItem.shareUrl,
          tone,
          force,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Generation failed');
      setKit(json.kit);
      setKitMeta({ cached: json.cached, tokensUsed: json.tokensUsed, model: json.model });
      onNotify(json.cached ? 'Loaded saved social kit (0 tokens)' : `Generated social kit (${json.tokensUsed} tokens, cached in DB)`);
      loadSeoState();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'OpenRouter generation failed';
      setSocialError(msg);
      onNotify(msg);
    } finally {
      setGeneratingSocial(false);
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    onNotify(`${label} copied to clipboard`);
  };

  const downloadKit = () => {
    if (!kit) return;
    const text = [
      `DOVETAIL ARCHITECTURE — SOCIAL MEDIA KIT`,
      `Title: ${currentItem.title}`,
      `Link: ${currentItem.shareUrl}`,
      ``,
      `=== INSTAGRAM ===`,
      `Hook: ${kit.instagram.hook}`,
      `Caption:\n${kit.instagram.caption}`,
      `Slides: ${kit.instagram.carouselSlides.join(' | ')}`,
      `Hashtags: ${kit.instagram.hashtags}`,
      `Best Time: ${kit.instagram.bestTimeToPost}`,
      ``,
      `=== LINKEDIN ===`,
      `${kit.linkedin.headline}\n\n${kit.linkedin.postBody}\n\n${kit.linkedin.hashtags}`,
      ``,
      `=== X / TWITTER THREAD ===`,
      kit.twitter.thread.map((t, i) => `${i + 1}/ ${t}`).join('\n\n'),
      ``,
      `=== PINTEREST ===`,
      `Title: ${kit.pinterest.pinTitle}\nBoard: ${kit.pinterest.boardSuggestion}\n${kit.pinterest.pinDescription}`,
      ``,
      `=== FACEBOOK ===`,
      kit.facebook.postText,
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentItem.slug}-social-kit.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Downloaded full social kit (.txt)');
  };

  const handleGeneratePageSeo = async (pg: { slug: string; title: string; context: string }, force = false) => {
    setBusySeoKey(pg.slug);
    try {
      const res = await fetch('/api/ai/seo', {
        method: 'POST',
        signal: AbortSignal.timeout(28000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'single',
          targetType: 'page',
          slug: pg.slug,
          title: pg.title,
          contextText: pg.context,
          force,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'SEO generation failed');
      setPageSeo((prev) => ({ ...prev, [pg.slug]: json.seo }));
      onNotify(json.cached ? `Loaded cached SEO for /${pg.slug} (0 tokens)` : `Generated & saved SEO for /${pg.slug}`);
      loadSeoState();
    } catch (e: unknown) {
      onNotify(e instanceof Error ? e.message : 'SEO failed');
    } finally {
      setBusySeoKey(null);
    }
  };

  const handleBulkProjectSeo = async () => {
    setBulkBusy(true);
    try {
      const res = await fetch('/api/ai/seo', {
        method: 'POST',
        signal: AbortSignal.timeout(28000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'bulk_missing' }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Bulk SEO failed');
      onNotify(`SEO auto-filled for ${json.updatedCount} projects (${json.skippedCount} skipped, ${json.tokensUsed} tokens)`);
      await onProjectsUpdated();
      loadSeoState();
    } catch (e: unknown) {
      onNotify(e instanceof Error ? e.message : 'Bulk SEO failed');
    } finally {
      setBulkBusy(false);
    }
  };

  const projectsWithSeo = projects.filter((p) => p.seo?.metaDescription && p.seo?.metaTitle).length;
  const pagesWithSeo = STATIC_PAGES.filter((pg) => pageSeo[pg.slug]?.metaDescription).length;
  const totalTargets = projects.length + STATIC_PAGES.length;
  const seoScore = totalTargets > 0 ? Math.round(((projectsWithSeo + pagesWithSeo) / totalTargets) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Status & Switcher */}
      <div style={cmsStyles.card}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <h2 style={cmsStyles.sectionTitle}>
              AI Social Media Studio &amp; Google Search Reach
              <InfoHint
                title="AI Social Posts & Search Previews"
                summary="Automatically drafts ready-to-post captions (Instagram, LinkedIn, X, Pinterest, Facebook) and Google Search titles/descriptions for your studio."
                howToUse="Pick any Project, Journal article, or Page, choose a writing tone, and click Generate. Past drafts are saved so re-opening uses 0 daily AI credits."
              />
            </h2>
            <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
              AI Assistant: {aiStatus?.configured ? 'READY' : 'NEEDS API KEY IN SERVER SETUP'} ·
              Saved Drafts Reused: {aiStatus?.cachedCount ?? 0} · Search Optimization Score: {seoScore}%
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={() => setSubMode('social')} style={subMode === 'social' ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}>
              SOCIAL POST STUDIO
            </button>
            <button type="button" onClick={() => setSubMode('seo')} style={subMode === 'seo' ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}>
              PAGE SEO &amp; REACH ({seoScore}%)
            </button>
          </div>
        </div>
      </div>

      {subMode === 'social' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) minmax(360px, 1.5fr)', gap: '20px' }}>
          {/* Controls */}
          <div style={cmsStyles.card}>
            <h3 style={cmsStyles.sectionTitle}>1. Select Content &amp; Tone</h3>
            <p style={cmsStyles.sectionSub}>Saved drafts are reused automatically so reloading costs 0 daily AI credits.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={cmsStyles.label}>CONTENT SOURCE</label>
                <select
                  value={sourceType}
                  onChange={(e) => {
                    const nextType = e.target.value as 'project' | 'blog' | 'page';
                    setSourceType(nextType);
                    if (nextType === 'project') setSelectedSlug(projects[0]?.slug || '');
                    else if (nextType === 'blog') setSelectedSlug(blogPosts[0]?.slug || '');
                    else setSelectedSlug('home');
                  }}
                  style={cmsStyles.input}
                >
                  <option value="project">Architectural Project</option>
                  <option value="blog">Journal / Blog Post</option>
                  <option value="page">Website Page</option>
                </select>
              </div>

              <div>
                <label style={cmsStyles.label}>SELECT ITEM</label>
                <select value={selectedSlug} onChange={(e) => setSelectedSlug(e.target.value)} style={cmsStyles.input}>
                  {sourceType === 'project' &&
                    projects.map((p) => (
                      <option key={p.slug} value={p.slug}>{p.name}</option>
                    ))}
                  {sourceType === 'blog' &&
                    blogPosts.map((b) => (
                      <option key={b.slug} value={b.slug}>{b.title}</option>
                    ))}
                  {sourceType === 'page' &&
                    STATIC_PAGES.map((pg) => (
                      <option key={pg.slug} value={pg.slug}>{pg.title}</option>
                    ))}
                </select>
              </div>

              <div>
                <label style={cmsStyles.label}>CAMPAIGN TONE</label>
                <select value={tone} onChange={(e) => setTone(e.target.value)} style={cmsStyles.input}>
                  <option value="editorial">Editorial &amp; Tectonic</option>
                  <option value="storytelling">Human &amp; Cultural Storytelling</option>
                  <option value="technical">Material &amp; Engineering Focus</option>
                  <option value="launch">Project Reveal / Launch</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" disabled={generatingSocial} onClick={() => handleGenerateSocial(false)} style={{ ...cmsStyles.btnPrimary, flex: 1 }}>
                  {generatingSocial ? 'GENERATING...' : kit ? 'LOAD / REFRESH KIT' : '✨ GENERATE SOCIAL KIT'}
                </button>
                {kit && (
                  <button type="button" disabled={generatingSocial} onClick={() => handleGenerateSocial(true)} style={cmsStyles.btnSecondary}>
                    REGENERATE
                  </button>
                )}
              </div>

              {kitMeta && (
                <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
                  {kitMeta.cached ? 'Served from DB cache (0 tokens spent)' : `Generated via ${kitMeta.model} (${kitMeta.tokensUsed} tokens)`}
                </div>
              )}

              {socialError && (
                <div style={{ padding: '10px 12px', background: '#fff5f5', border: '1px solid #ef9a9a', color: '#c62828', fontFamily: 'var(--mono)', fontSize: '10.5px', lineHeight: 1.5 }}>
                  {socialError}
                </div>
              )}

              {kit?.reachTips && (
                <div style={{ padding: '12px', background: '#faf9f6', border: '1px solid var(--line)' }}>
                  <div style={{ ...cmsStyles.label, marginBottom: '6px' }}>HIGHEST REACH TIPS</div>
                  <ul style={{ margin: 0, paddingLeft: '16px', fontFamily: 'var(--mono)', fontSize: '10.5px', lineHeight: 1.6 }}>
                    {kit.reachTips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {kit && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button type="button" onClick={downloadKit} style={cmsStyles.btnSecondary}>
                    DOWNLOAD FULL KIT (.TXT) ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadImageFile(currentItem.image, `${currentItem.slug}-hero.webp`)}
                    style={cmsStyles.btnSecondary}
                  >
                    DOWNLOAD HERO IMAGE ↓
                  </button>
                </div>
              )}

              {currentItem.gallery.length > 0 && (
                <div style={{ paddingTop: '8px', borderTop: '1px solid var(--line)' }}>
                  <div style={{ ...cmsStyles.label, marginBottom: '8px' }}>
                    DOWNLOAD POST / CAROUSEL IMAGES ({currentItem.gallery.length})
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                    {currentItem.gallery.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => downloadImageFile(imgUrl, `${currentItem.slug}-slide-${idx + 1}.webp`)}
                        title={`Download image ${idx + 1}`}
                        style={{
                          position: 'relative',
                          padding: 0,
                          border: '1px solid var(--line)',
                          background: '#fff',
                          cursor: 'pointer',
                          overflow: 'hidden',
                          aspectRatio: '1 / 1',
                        }}
                      >
                        <img src={imgUrl} alt={`Slide ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        <span
                          style={{
                            position: 'absolute',
                            bottom: '3px',
                            right: '3px',
                            background: 'rgba(0,0,0,0.75)',
                            color: '#fff',
                            fontFamily: 'var(--mono)',
                            fontSize: '9px',
                            padding: '1px 4px',
                          }}
                        >
                          ↓
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Live Platform Previews */}
          <div style={cmsStyles.card}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <h3 style={{ ...cmsStyles.sectionTitle, marginBottom: 0 }}>2. Platform Preview &amp; Copy</h3>
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                {(['instagram', 'linkedin', 'twitter', 'pinterest', 'facebook'] as Platform[]).map((pl) => (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => setPlatform(pl)}
                    style={platform === pl ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}
                  >
                    {pl}
                  </button>
                ))}
              </div>
            </div>

            {!kit ? (
              <div style={{ padding: '60px 20px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)', border: '1px dashed var(--line)' }}>
                Click &ldquo;✨ GENERATE SOCIAL KIT&rdquo; to preview Instagram, LinkedIn, X, Pinterest, and Facebook posts.
              </div>
            ) : (
              <div style={{ border: '1px solid var(--line)', background: '#faf9f6', padding: '18px' }}>
                {platform === 'instagram' && (
                  <div style={{ maxWidth: '440px', margin: '0 auto', background: '#fff', border: '1px solid var(--line)' }}>
                    <div style={{ padding: '10px 14px', fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: 600, borderBottom: '1px solid var(--line)' }}>
                      dovetail.architecture · {currentItem.location}
                    </div>
                    <img src={currentItem.image} alt={currentItem.title} style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }} />
                    <div style={{ padding: '14px', fontSize: '13px', lineHeight: 1.6 }}>
                      <div style={{ fontWeight: 600, marginBottom: '6px' }}>{kit.instagram.hook}</div>
                      <p style={{ margin: '0 0 10px', whiteSpace: 'pre-line' }}>{kit.instagram.caption}</p>
                      <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: '#1565c0', marginBottom: '10px' }}>
                        {kit.instagram.hashtags}
                      </div>
                      <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginBottom: '10px' }}>
                        Carousel Ideas: {kit.instagram.carouselSlides.join(' · ')}
                        <br />
                        Best Time: {kit.instagram.bestTimeToPost}
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button type="button" onClick={() => copyText(`${kit.instagram.hook}\n\n${kit.instagram.caption}\n\n${kit.instagram.hashtags}`, 'Instagram post')} style={cmsStyles.btnPrimary}>
                          COPY POST + TAGS
                        </button>
                        <button type="button" onClick={() => copyText(kit.instagram.hashtags, 'Hashtags')} style={cmsStyles.btnSecondary}>
                          COPY TAGS
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {platform === 'linkedin' && (
                  <div style={{ maxWidth: '540px', margin: '0 auto', background: '#fff', border: '1px solid var(--line)', padding: '16px' }}>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: 600, marginBottom: '8px' }}>
                      Dovetail Architecture · Practice Update
                    </div>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: '18px', marginBottom: '8px' }}>{kit.linkedin.headline}</div>
                    <p style={{ fontSize: '13px', lineHeight: 1.65, whiteSpace: 'pre-line' }}>{kit.linkedin.postBody}</p>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '10.5px', color: '#1565c0', marginBottom: '12px' }}>{kit.linkedin.hashtags}</div>
                    <img src={currentItem.image} alt={currentItem.title} style={{ width: '100%', maxHeight: '220px', objectFit: 'cover', border: '1px solid var(--line)', marginBottom: '12px' }} />
                    <button type="button" onClick={() => copyText(`${kit.linkedin.headline}\n\n${kit.linkedin.postBody}\n\n${currentItem.shareUrl}\n\n${kit.linkedin.hashtags}`, 'LinkedIn post')} style={cmsStyles.btnPrimary}>
                      COPY LINKEDIN POST
                    </button>
                  </div>
                )}

                {platform === 'twitter' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {kit.twitter.thread.map((tweet, i) => (
                      <div key={i} style={{ background: '#fff', border: '1px solid var(--line)', padding: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginBottom: '6px' }}>
                          <span>TWEET {i + 1} / {kit.twitter.thread.length}</span>
                          <span>{tweet.length} / 280 chars</span>
                        </div>
                        <p style={{ margin: '0 0 8px', fontSize: '13.5px', lineHeight: 1.55 }}>{tweet}</p>
                        <button type="button" onClick={() => copyText(tweet, `Tweet ${i + 1}`)} style={cmsStyles.btnSecondary}>
                          COPY TWEET
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {platform === 'pinterest' && (
                  <div style={{ maxWidth: '340px', margin: '0 auto', background: '#fff', border: '1px solid var(--line)', padding: '14px' }}>
                    <img src={currentItem.image} alt={currentItem.title} style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', marginBottom: '10px' }} />
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)' }}>BOARD: {kit.pinterest.boardSuggestion}</div>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: '18px', margin: '4px 0' }}>{kit.pinterest.pinTitle}</div>
                    <p style={{ fontSize: '12.5px', lineHeight: 1.55 }}>{kit.pinterest.pinDescription}</p>
                    <button type="button" onClick={() => copyText(`${kit.pinterest.pinTitle}\n\n${kit.pinterest.pinDescription}\n${currentItem.shareUrl}`, 'Pinterest pin')} style={cmsStyles.btnPrimary}>
                      COPY PIN DETAILS
                    </button>
                  </div>
                )}

                {platform === 'facebook' && (
                  <div style={{ maxWidth: '520px', margin: '0 auto', background: '#fff', border: '1px solid var(--line)', padding: '16px' }}>
                    <p style={{ fontSize: '13.5px', lineHeight: 1.6, whiteSpace: 'pre-line', marginTop: 0 }}>{kit.facebook.postText}</p>
                    <div style={{ border: '1px solid var(--line)', marginBottom: '12px' }}>
                      <img src={currentItem.image} alt={currentItem.title} style={{ width: '100%', maxHeight: '220px', objectFit: 'cover' }} />
                      <div style={{ padding: '10px', background: '#faf9f6' }}>
                        <div style={{ fontFamily: 'var(--serif)', fontSize: '16px' }}>{currentItem.title}</div>
                        <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>{currentItem.shareUrl}</div>
                      </div>
                    </div>
                    <button type="button" onClick={() => copyText(`${kit.facebook.postText}\n\n${currentItem.shareUrl}`, 'Facebook post')} style={cmsStyles.btnPrimary}>
                      COPY FACEBOOK POST
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* PAGE SEO & ORGANIC REACH TAB */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={cmsStyles.card}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div>
                <h3 style={cmsStyles.sectionTitle}>
                  Google Search Visibility &amp; Project Descriptions
                  <InfoHint
                    title="Bulk Google Search Descriptions"
                    summary="Writes clear search titles, 150-character summaries, and keywords so clients find your projects on Google."
                    howToUse="Click Auto-Fill Missing Project SEO to generate only for projects that are still missing descriptions."
                  />
                </h3>
                <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
                  {projectsWithSeo}/{projects.length} projects &amp; {pagesWithSeo}/{STATIC_PAGES.length} pages have custom Google Search previews.
                  Bulk fill skips items that already have descriptions to save your daily AI limit.
                </p>
              </div>
              <button type="button" disabled={bulkBusy} onClick={handleBulkProjectSeo} style={cmsStyles.btnPrimary}>
                {bulkBusy ? 'WRITING MISSING SEO...' : '✨ AUTO-FILL MISSING PROJECT SEO'}
              </button>
            </div>
          </div>

          <div style={cmsStyles.card}>
            <h3 style={cmsStyles.sectionTitle}>
              Main Website Pages — Search &amp; Link Previews
              <InfoHint
                title="Page Search Titles & Descriptions"
                summary="Controls the title and snippet shown when your Home, Projects, Approach, Journal, or Contact page appears on Google or is shared on WhatsApp."
                howToUse="Click ✨ AUTO-SEO to generate an AI suggestion, edit freely, then click SAVE."
              />
            </h3>
            <p style={cmsStyles.sectionSub}>Customize search titles, descriptions, and keywords for every main page.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {STATIC_PAGES.map((pg) => {
                const entry = pageSeo[pg.slug] || { metaTitle: '', metaDescription: '', keywords: '' };
                return (
                  <div key={pg.slug} style={{ padding: '14px', background: '#faf9f6', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: 600 }}>
                        /{pg.slug === 'home' ? '' : pg.slug} — {pg.title}
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          disabled={busySeoKey === pg.slug}
                          onClick={() => handleGeneratePageSeo(pg, false)}
                          style={cmsStyles.btnSecondary}
                        >
                          {busySeoKey === pg.slug ? 'GENERATING...' : '✨ AUTO-SEO'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch('/api/ai/seo', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ mode: 'save_page_seo', pageSeoUpdate: pageSeo }),
                            });
                            onNotify(`Saved SEO for /${pg.slug}`);
                          }}
                          style={cmsStyles.btnPrimary}
                        >
                          SAVE
                        </button>
                      </div>
                    </div>
                    <input
                      value={entry.metaTitle}
                      onChange={(e) => setPageSeo({ ...pageSeo, [pg.slug]: { ...entry, metaTitle: e.target.value } })}
                      placeholder="Meta Title (50–60 chars)"
                      style={cmsStyles.input}
                    />
                    <textarea
                      rows={2}
                      value={entry.metaDescription}
                      onChange={(e) => setPageSeo({ ...pageSeo, [pg.slug]: { ...entry, metaDescription: e.target.value } })}
                      placeholder="Meta Description (140–158 chars)"
                      style={cmsStyles.textarea}
                    />
                    <input
                      value={entry.keywords}
                      onChange={(e) => setPageSeo({ ...pageSeo, [pg.slug]: { ...entry, keywords: e.target.value } })}
                      placeholder="Keywords (comma separated)"
                      style={cmsStyles.input}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
