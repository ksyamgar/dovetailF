'use client';

import React, { useState, useMemo } from 'react';
import { Project, ProjectCategory, PublishStatus } from '@/types/project';
import { cmsStyles } from './AdminStyles';

interface Props {
  projects: Project[];
  onNewProject: () => void;
  onEditProject: (project: Project) => void;
  onQuickUpdate: (project: Project) => Promise<void>;
}

const CATEGORY_LIST: { name: ProjectCategory; color: string }[] = [
  { name: 'Conservation', color: '#43A047' },
  { name: 'Residential', color: '#FBC02D' },
  { name: 'Hospitality', color: '#E53935' },
  { name: 'Interiors', color: '#8E24AA' },
  { name: 'Planning', color: '#FB8C00' },
  { name: 'Public', color: '#2d6a4f' },
];

type SortKey = 'order' | 'name' | 'year' | 'plates' | 'category';

const STATUS_COLORS: Record<string, { bg: string; fg: string; border: string }> = {
  published: { bg: '#edf7ed', fg: '#1e4620', border: '#c8e6c9' },
  scheduled: { bg: '#e3f2fd', fg: '#0d47a1', border: '#bbdefb' },
  hold: { bg: '#fff3e0', fg: '#e65100', border: '#ffe0b2' },
  private: { bg: '#fce4ec', fg: '#880e4f', border: '#f8bbd0' },
  unlisted: { bg: '#f3e5f5', fg: '#4a148c', border: '#e1bee7' },
  draft: { bg: '#f5f5f5', fg: '#616161', border: '#e0e0e0' },
};

export default function ProjectsTab({ projects, onNewProject, onEditProject, onQuickUpdate }: Props) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ProjectCategory>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | PublishStatus>('all');
  const [quickChip, setQuickChip] = useState<'none' | 'featured' | 'missing_seo' | 'has_pdf'>('none');
  const [sortBy, setSortBy] = useState<SortKey>('order');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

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
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'category') return a.category.localeCompare(b.category);
      if (sortBy === 'year') return (b.year || '').localeCompare(a.year || '');
      if (sortBy === 'plates') {
        const aLen = a.mediaItems?.length ?? a.images?.length ?? 0;
        const bLen = b.mediaItems?.length ?? b.images?.length ?? 0;
        return bLen - aLen;
      }
      return (a.sortOrder ?? 999) - (b.sortOrder ?? 999);
    });
  }, [projects, categoryFilter, statusFilter, quickChip, search, sortBy]);

  return (
    <div style={cmsStyles.card}>
      {/* Header Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h2 style={cmsStyles.sectionTitle}>Architectural Portfolio ({filtered.length} / {projects.length})</h2>
          <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
            Filter by typology, sort by plates or year, toggle featured status inline, or open the full studio editor.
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
          <option value="year">Sort: Year (Newest)</option>
          <option value="plates">Sort: Most Plates</option>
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
                  {p.heroImage ? (
                    <img
                      src={p.heroImage}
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
        /* TABLE / LIST VIEW WITH THUMBNAILS */
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--mono)', fontSize: '11px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'var(--muted)', fontSize: '9.5px', letterSpacing: '0.1em' }}>
                <th style={{ padding: '10px 8px' }}>THUMB</th>
                <th style={{ padding: '10px 8px' }}>PROJECT</th>
                <th style={{ padding: '10px 8px' }}>CATEGORY</th>
                <th style={{ padding: '10px 8px' }}>LOCATION</th>
                <th style={{ padding: '10px 8px' }}>STATUS</th>
                <th style={{ padding: '10px 8px' }}>DETAILS</th>
                <th style={{ padding: '10px 8px', textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const st = p.publishStatus || (p.published === false ? 'draft' : 'published');
                const stStyle = STATUS_COLORS[st] || STATUS_COLORS.draft;
                const plateCount = p.mediaItems?.length ?? p.images?.length ?? 0;

                return (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '8px' }}>
                      <img
                        src={p.heroImage || '/logo.png'}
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
          </table>
        </div>
      )}
    </div>
  );
}
