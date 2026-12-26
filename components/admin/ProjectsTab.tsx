'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Project, ProjectCategory, PublishStatus, ProjectLayoutConfig } from '@/types/project';
import { cmsStyles } from './AdminStyles';
import { confirmAction } from '@/lib/ui/confirm';
import InfoHint from './InfoHint';
import { ResilientImg } from '@/components/ui/ResilientImg';
import ProjectLayoutBuilder, {
  DEFAULT_SECTION_ORDER,
  DEFAULT_ASIDE_ORDER,
  DEFAULT_NARRATIVE_ORDER,
  DEFAULT_GALLERY_CATEGORY_ORDER,
} from './ProjectLayoutBuilder';

interface Props {
  projects: Project[];
  globalLayout: ProjectLayoutConfig;
  onNewProject: () => void;
  onEditProject: (project: Project) => void;
  onQuickUpdate: (project: Project) => Promise<void>;
  onSaveGlobalLayout: (layout: ProjectLayoutConfig, overwriteAll: boolean) => Promise<void>;
}

const CATEGORY_LIST: { name: ProjectCategory; color: string }[] = [
  { name: 'Conservation', color: '#43A047' },
  { name: 'Residential', color: '#FBC02D' },
  { name: 'Hospitality', color: '#E53935' },
  { name: 'Interiors', color: '#8E24AA' },
  { name: 'Planning', color: '#FB8C00' },
  { name: 'Public', color: '#2d6a4f' },
];

type SortKey = 'order' | 'name' | 'year' | 'plates' | 'category' | 'location' | 'status' | 'views';

const STATUS_COLORS: Record<string, { bg: string; fg: string; border: string }> = {
  published: { bg: '#edf7ed', fg: '#1e4620', border: '#c8e6c9' },
  scheduled: { bg: '#e3f2fd', fg: '#0d47a1', border: '#bbdefb' },
  hold: { bg: '#fff3e0', fg: '#e65100', border: '#ffe0b2' },
  private: { bg: '#fce4ec', fg: '#880e4f', border: '#f8bbd0' },
  unlisted: { bg: '#f3e5f5', fg: '#4a148c', border: '#e1bee7' },
  draft: { bg: '#f5f5f5', fg: '#616161', border: '#e0e0e0' },
};

export default function ProjectsTab({
  projects,
  globalLayout,
  onNewProject,
  onEditProject,
  onQuickUpdate,
  onSaveGlobalLayout,
}: Props) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ProjectCategory>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | PublishStatus>('all');
  const [quickChip, setQuickChip] = useState<'none' | 'featured' | 'missing_seo' | 'has_pdf'>('none');
  const [sortBy, setSortBy] = useState<SortKey>('order');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [viewsBySlug, setViewsBySlug] = useState<Record<string, number>>({});
  const [showGlobalLayoutModal, setShowGlobalLayoutModal] = useState(false);
  const [draftGlobalLayout, setDraftGlobalLayout] = useState<ProjectLayoutConfig>(() => ({
    sectionOrder: globalLayout.sectionOrder || DEFAULT_SECTION_ORDER,
    asideOrder: globalLayout.asideOrder ?? DEFAULT_ASIDE_ORDER,
    narrativeOrder: globalLayout.narrativeOrder ?? DEFAULT_NARRATIVE_ORDER,
    galleryCategoryOrder: globalLayout.galleryCategoryOrder || DEFAULT_GALLERY_CATEGORY_ORDER,
    galleryStyle: globalLayout.galleryStyle || 'justified',
  }));
  const [savingGlobalLayout, setSavingGlobalLayout] = useState(false);

  useEffect(() => {
    setDraftGlobalLayout({
      sectionOrder: globalLayout.sectionOrder || DEFAULT_SECTION_ORDER,
      asideOrder: globalLayout.asideOrder ?? DEFAULT_ASIDE_ORDER,
      narrativeOrder: globalLayout.narrativeOrder ?? DEFAULT_NARRATIVE_ORDER,
      galleryCategoryOrder: globalLayout.galleryCategoryOrder || DEFAULT_GALLERY_CATEGORY_ORDER,
      galleryStyle: globalLayout.galleryStyle || 'justified',
    });
  }, [globalLayout]);

  useEffect(() => {
    fetch('/api/analytics/stats')
      .then((r) => r.json())
      .then((d) => {
        const pages: { path: string; views: number }[] = d?.stats?.topPages || [];
        const map: Record<string, number> = {};
        for (const pg of pages) {
          if (pg.path.startsWith('/projects/')) {
            const slug = pg.path.replace('/projects/', '').split('/')[0];
            map[slug] = (map[slug] || 0) + pg.views;
          }
        }
        setViewsBySlug(map);
      })
      .catch(() => {});
  }, []);

  const toggleColumnSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir(key === 'views' || key === 'plates' || key === 'year' ? 'desc' : 'asc');
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of projects) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [projects]);

  const filtered = useMemo(() => {
    const list = projects.filter((p) => {
      const st = p.publishStatus || (p.published === false ? 'draft' : 'published');
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (quickChip === 'featured' && !p.featured) return false;
      if (quickChip === 'missing_seo' && p.seo?.metaDescription) return false;
      if (quickChip === 'has_pdf' && !p.pdf?.url) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.year.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortBy === 'category') return a.category.localeCompare(b.category) * dir;
      if (sortBy === 'location') return a.location.localeCompare(b.location) * dir;
      if (sortBy === 'status') {
        const aSt = a.publishStatus || (a.published === false ? 'draft' : 'published');
        const bSt = b.publishStatus || (b.published === false ? 'draft' : 'published');
        return aSt.localeCompare(bSt) * dir;
      }
      if (sortBy === 'year') return (a.year || '').localeCompare(b.year || '') * dir;
      if (sortBy === 'views') return ((viewsBySlug[a.slug] || 0) - (viewsBySlug[b.slug] || 0)) * dir;
      if (sortBy === 'plates') {
        const aLen = a.mediaItems?.length ?? a.images?.length ?? 0;
        const bLen = b.mediaItems?.length ?? b.images?.length ?? 0;
        return (aLen - bLen) * dir;
      }
      return ((a.sortOrder ?? 999) - (b.sortOrder ?? 999)) * dir;
    });
  }, [projects, categoryFilter, statusFilter, quickChip, search, sortBy, sortDir, viewsBySlug]);

  const totals = useMemo(() => {
    let plates = 0;
    let views = 0;
    let featured = 0;
    let seoCount = 0;
    for (const p of filtered) {
      plates += p.mediaItems?.length ?? p.images?.length ?? 0;
      views += viewsBySlug[p.slug] || 0;
      if (p.featured) featured++;
      if (p.seo?.metaDescription) seoCount++;
    }
    return { count: filtered.length, plates, views, featured, seoCount };
  }, [filtered, viewsBySlug]);

  return (
    <div style={cmsStyles.card}>
      {/* Header Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h2 style={cmsStyles.sectionTitle}>
            Architectural Portfolio ({filtered.length} / {projects.length})
            <InfoHint
              title="Managing Studio Projects"
              summary="Add new projects, edit photos/drawings/PDFs, set Featured stars, or arrange how every project page is structured."
              howToUse="Click any thumbnail to edit, click the ★ badge to highlight on the homepage slideshow, or use 'GLOBAL LAYOUT & SEQUENCE' to reorder sections across all projects."
            />
          </h2>
          <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
            Filter by typology, sort by plates or views, toggle featured status inline, or open the full studio editor.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div style={{ display: 'flex', border: '1px solid var(--line)' }}>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              style={{
                ...cmsStyles.btnSecondary,
                border: 'none',
                background: viewMode === 'grid' ? '#1a1a1a' : '#fff',
                color: viewMode === 'grid' ? '#fff' : 'var(--fg)',
              }}
            >
              GRID
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{
                ...cmsStyles.btnSecondary,
                border: 'none',
                background: viewMode === 'table' ? '#1a1a1a' : '#fff',
                color: viewMode === 'table' ? '#fff' : 'var(--fg)',
              }}
            >
              LIST
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowGlobalLayoutModal(true)}
            style={cmsStyles.btnSecondary}
          >
            GLOBAL LAYOUT &amp; SEQUENCE
          </button>
          <button type="button" onClick={onNewProject} style={cmsStyles.btnPrimary}>
            + NEW PROJECT
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
        <button
          type="button"
          onClick={() => setCategoryFilter('ALL')}
          style={{
            ...(categoryFilter === 'ALL' ? cmsStyles.btnPrimary : cmsStyles.btnSecondary),
            padding: '6px 12px',
            fontSize: '9.5px',
          }}
        >
          ALL ({projects.length})
        </button>
        {CATEGORY_LIST.map((cat) => {
          const active = categoryFilter === cat.name;
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => setCategoryFilter(active ? 'ALL' : cat.name)}
              style={{
                ...(active ? cmsStyles.btnPrimary : cmsStyles.btnSecondary),
                padding: '6px 12px',
                fontSize: '9.5px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: cat.color, display: 'inline-block' }} />
              {cat.name.toUpperCase()} ({categoryCounts[cat.name] || 0})
            </button>
          );
        })}
      </div>

      {/* Search, Status, Sort & Quick Chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '18px', alignItems: 'center' }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, location, typology, year..."
          style={{ ...cmsStyles.input, flex: '1 1 240px' }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | PublishStatus)}
          style={{ ...cmsStyles.input, width: '155px' }}
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="scheduled">Scheduled</option>
          <option value="hold">On Hold</option>
          <option value="private">Private</option>
          <option value="unlisted">Unlisted</option>
          <option value="draft">Draft</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          style={{ ...cmsStyles.input, width: '175px' }}
        >
          <option value="order">Sort: Studio Order</option>
          <option value="name">Sort: Name (A–Z)</option>
          <option value="year">Sort: Year</option>
          <option value="plates">Sort: Plates</option>
          <option value="views">Sort: Views</option>
          <option value="category">Sort: Category</option>
        </select>

        {(
          [
            ['featured', '★ FEATURED'],
            ['missing_seo', 'MISSING SEO'],
            ['has_pdf', 'HAS PDF'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setQuickChip(quickChip === key ? 'none' : key)}
            style={{
              ...(quickChip === key ? cmsStyles.btnPrimary : cmsStyles.btnSecondary),
              padding: '8px 10px',
              fontSize: '9.5px',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div style={{ padding: '48px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)', border: '1px dashed var(--line)' }}>
          No projects match your current filters.
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '16px' }}>
          {filtered.map((p) => {
            const st = p.publishStatus || (p.published === false ? 'draft' : 'published');
            const stStyle = STATUS_COLORS[st] || STATUS_COLORS.draft;
            const plateCount = p.mediaItems?.length ?? p.images?.length ?? 0;
            const hasSeo = Boolean(p.seo?.metaDescription);

            return (
              <div
                key={p.id}
                style={{
                  border: '1px solid var(--line)',
                  background: '#faf9f6',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                }}
              >
                {/* Thumbnail */}
                <div
                  onClick={() => onEditProject(p)}
                  style={{ position: 'relative', aspectRatio: '16 / 10', background: '#eae8e1', cursor: 'pointer', overflow: 'hidden' }}
                >
                  {p.heroImage || (p.images && p.images.length > 0) || (p.mediaItems && p.mediaItems.length > 0) ? (
                    <ResilientImg
                      src={p.heroImage}
                      fallbacks={[
                        ...(p.images || []),
                        ...(p.mediaItems || []).map((m) => m.url),
                        p.videoPoster,
                      ]}
                      alt={p.name}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
                      NO HERO IMAGE
                    </div>
                  )}

                  {/* Top Left Status Pill */}
                  <span
                    style={{
                      position: 'absolute',
                      top: '8px',
                      left: '8px',
                      padding: '3px 7px',
                      fontFamily: 'var(--mono)',
                      fontSize: '8.5px',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      background: stStyle.bg,
                      color: stStyle.fg,
                      border: `1px solid ${stStyle.border}`,
                    }}
                  >
                    {st}
                  </span>

                  {/* Top Right Featured Star */}
                  <button
                    type="button"
                    title={p.featured ? 'Remove from Featured' : 'Mark as Featured'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickUpdate({ ...p, featured: !p.featured });
                    }}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: p.featured ? '#1a1a1a' : 'rgba(255,255,255,0.9)',
                      color: p.featured ? '#fbc02d' : '#555',
                      border: '1px solid var(--line)',
                      padding: '3px 7px',
                      fontSize: '11px',
                      cursor: 'pointer',
                    }}
                  >
                    {p.featured ? '★' : '☆'}
                  </button>
                </div>

                {/* Card Body */}
                <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: p.color }} />
                      {p.category.toUpperCase()}
                    </span>
                    <span>{p.year}</span>
                  </div>

                  <div
                    onClick={() => onEditProject(p)}
                    style={{ fontFamily: 'var(--serif)', fontSize: '20px', lineHeight: 1.2, cursor: 'pointer' }}
                  >
                    {p.name}
                  </div>

                  <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)' }}>
                    {p.location}
                  </div>

                  {/* Badges */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', padding: '2px 6px', background: '#fff', border: '1px solid var(--line)' }}>
                      {plateCount} PLATES
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--mono)',
                        fontSize: '9px',
                        padding: '2px 6px',
                        background: hasSeo ? '#edf7ed' : '#fff3e0',
                        color: hasSeo ? '#1e4620' : '#e65100',
                        border: `1px solid ${hasSeo ? '#c8e6c9' : '#ffe0b2'}`,
                      }}
                    >
                      {hasSeo ? 'SEO ✓' : 'SEO !'}
                    </span>
                    {p.pdf?.url && (
                      <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', padding: '2px 6px', background: '#fff', border: '1px solid var(--line)' }}>
                        PDF
                      </span>
                    )}
                    {p.model3dUrl && (
                      <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', padding: '2px 6px', background: '#fff', border: '1px solid var(--line)' }}>
                        3D
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '6px', marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid var(--line)' }}>
                    <button
                      type="button"
                      onClick={() => onEditProject(p)}
                      style={{ ...cmsStyles.btnPrimary, flex: 1, padding: '7px 10px', fontSize: '9.5px' }}
                    >
                      EDIT PROJECT
                    </button>
                    <a
                      href={`/projects/${p.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ ...cmsStyles.btnSecondary, padding: '7px 10px', fontSize: '9.5px', textDecoration: 'none' }}
                    >
                      VIEW ↗
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE / LIST VIEW WITH THUMBNAILS, SORTABLE HEADERS, VIEWS & TOTAL ROW */
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--mono)', fontSize: '11px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'var(--muted)', fontSize: '9.5px', letterSpacing: '0.1em' }}>
                <th style={{ padding: '10px 8px' }}>THUMB</th>
                {(
                  [
                    ['name', 'PROJECT'],
                    ['category', 'CATEGORY'],
                    ['location', 'LOCATION'],
                    ['status', 'STATUS'],
                    ['plates', 'DETAILS'],
                    ['views', 'VIEWS'],
                  ] as [SortKey, string][]
                ).map(([colKey, colLabel]) => (
                  <th
                    key={colKey}
                    onClick={() => toggleColumnSort(colKey)}
                    style={{ padding: '10px 8px', cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                    title={`Sort by ${colLabel}`}
                  >
                    {colLabel} {sortBy === colKey ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
                  </th>
                ))}
                <th style={{ padding: '10px 8px', textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const st = p.publishStatus || (p.published === false ? 'draft' : 'published');
                const stStyle = STATUS_COLORS[st] || STATUS_COLORS.draft;
                const plateCount = p.mediaItems?.length ?? p.images?.length ?? 0;
                const viewCount = viewsBySlug[p.slug] || 0;

                return (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '8px' }}>
                      <ResilientImg
                        src={p.heroImage}
                        fallbacks={[
                          ...(p.images || []),
                          ...(p.mediaItems || []).map((m) => m.url),
                          p.videoPoster,
                        ]}
                        alt={p.name}
                        onClick={() => onEditProject(p)}
                        style={{ width: '64px', height: '42px', objectFit: 'cover', border: '1px solid var(--line)', cursor: 'pointer', display: 'block' }}
                      />
                    </td>
                    <td style={{ padding: '10px 8px' }}>
                      <div style={{ fontWeight: 600, cursor: 'pointer' }} onClick={() => onEditProject(p)}>
                        {p.featured ? '★ ' : ''}{p.name}
                      </div>
                      <div style={{ fontSize: '9.5px', color: 'var(--muted)' }}>{p.year} · {p.type}</div>
                    </td>
                    <td style={{ padding: '10px 8px' }}>
                      <span style={{ display: 'inline-block', width: '7px', height: '7px', borderRadius: '50%', background: p.color, marginRight: '6px' }} />
                      {p.category}
                    </td>
                    <td style={{ padding: '10px 8px', color: 'var(--muted)' }}>{p.location}</td>
                    <td style={{ padding: '10px 8px' }}>
                      <span
                        style={{
                          padding: '3px 7px',
                          fontSize: '9px',
                          textTransform: 'uppercase',
                          background: stStyle.bg,
                          color: stStyle.fg,
                          border: `1px solid ${stStyle.border}`,
                        }}
                      >
                        {st}
                      </span>
                    </td>
                    <td style={{ padding: '10px 8px', color: 'var(--muted)', fontSize: '10px' }}>
                      {plateCount} plates · {p.seo?.metaDescription ? 'SEO ✓' : 'SEO !'}
                      {p.pdf?.url ? ' · PDF' : ''}
                    </td>
                    <td style={{ padding: '10px 8px', fontWeight: 600 }}>
                      {viewCount.toLocaleString()}
                    </td>
                    <td style={{ padding: '10px 8px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => onQuickUpdate({ ...p, featured: !p.featured })}
                        title="Toggle Featured"
                        style={{ ...cmsStyles.btnSecondary, padding: '6px 8px', marginRight: '6px' }}
                      >
                        {p.featured ? '★' : '☆'}
                      </button>
                      <button type="button" onClick={() => onEditProject(p)} style={cmsStyles.btnSecondary}>
                        EDIT
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ background: '#faf9f6', borderTop: '2px solid var(--line)', fontWeight: 600, fontSize: '11px' }}>
                <td style={{ padding: '12px 8px' }}>TOTAL</td>
                <td style={{ padding: '12px 8px' }}>{totals.count} Projects ({totals.featured} ★)</td>
                <td style={{ padding: '12px 8px' }}>—</td>
                <td style={{ padding: '12px 8px' }}>—</td>
                <td style={{ padding: '12px 8px' }}>—</td>
                <td style={{ padding: '12px 8px' }}>{totals.plates} plates · {totals.seoCount}/{totals.count} SEO</td>
                <td style={{ padding: '12px 8px' }}>{totals.views.toLocaleString()} views</td>
                <td style={{ padding: '12px 8px' }} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Global Layout & Sequence Modal for ALL Project Pages */}
      {showGlobalLayoutModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,15,15,0.58)',
            backdropFilter: 'blur(3px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '1160px',
              background: '#fff',
              height: '90vh',
              border: '1px solid var(--line)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
            }}
          >
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)', letterSpacing: '0.12em' }}>
                  ALL PROJECT PAGES TEMPLATE
                </span>
                <h2 style={{ fontFamily: 'var(--serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0' }}>
                  Global Project Layout &amp; Sequence Builder
                </h2>
              </div>
              <button type="button" onClick={() => setShowGlobalLayoutModal(false)} style={cmsStyles.btnSecondary}>
                CLOSE ×
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
              <ProjectLayoutBuilder
                project={{
                  ...(projects[0] || {
                    id: 'global',
                    slug: 'project-slug',
                    name: 'All Projects Template',
                    type: 'Architecture',
                    category: 'Conservation',
                    color: '#43A047',
                    year: '2026',
                    location: 'Western Himalayas',
                    lat: 32.12,
                    lng: 76.53,
                    alt: '1,300 m',
                    lead: '',
                    description: '',
                    heroImage: '/logo.png',
                    images: [],
                  }),
                  slug: 'all-projects-template',
                  layoutConfig: draftGlobalLayout,
                }}
                onChange={setDraftGlobalLayout}
              />
            </div>

            <div style={{ padding: '14px 24px', borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setShowGlobalLayoutModal(false)} style={cmsStyles.btnSecondary}>
                CANCEL
              </button>
              <button
                type="button"
                disabled={savingGlobalLayout}
                onClick={async () => {
                  setSavingGlobalLayout(true);
                  await onSaveGlobalLayout(draftGlobalLayout, false);
                  setSavingGlobalLayout(false);
                  setShowGlobalLayoutModal(false);
                }}
                style={cmsStyles.btnSecondary}
              >
                SAVE AS GLOBAL DEFAULT
              </button>
              <button
                type="button"
                disabled={savingGlobalLayout}
                onClick={async () => {
                  const confirmed = await confirmAction({
                    title: 'Overwrite All Project Layouts',
                    message: 'Apply this layout & gallery sequence to ALL projects (overwriting any custom per-project layout)?',
                    confirmLabel: 'APPLY TO ALL PROJECTS',
                    tone: 'warn',
                  });
                  if (!confirmed) return;
                  setSavingGlobalLayout(true);
                  await onSaveGlobalLayout(draftGlobalLayout, true);
                  setSavingGlobalLayout(false);
                  setShowGlobalLayoutModal(false);
                }}
                style={cmsStyles.btnPrimary}
              >
                {savingGlobalLayout ? 'APPLYING...' : 'APPLY TO ALL PROJECTS NOW'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
