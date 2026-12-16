'use client';

import React, { useState } from 'react';
import {
  Project,
  ProjectLayoutConfig,
  ProjectSectionKey,
  ProjectModuleSlot,
  MediaCategory,
  GalleryLayoutStyle,
  GalleryGroupingMode,
  GalleryCategoryGroup,
} from '@/types/project';
import { cmsStyles } from './AdminStyles';

interface Props {
  project: Project;
  onChange: (next: ProjectLayoutConfig) => void;
}

export const DEFAULT_SECTION_ORDER: ProjectSectionKey[] = [
  'hero',
  'specs_narrative',
  'model_3d',
  'pdf',
  'gallery',
];

export const DEFAULT_ASIDE_ORDER: ProjectSectionKey[] = ['before_after'];
export const DEFAULT_NARRATIVE_ORDER: ProjectSectionKey[] = [];

export const DEFAULT_GALLERY_CATEGORY_ORDER: MediaCategory[] = [
  'hero',
  'real',
  'render',
  'drawing',
  '3d_model',
  'old_site',
  'diagram',
];

const SECTION_META: Record<ProjectSectionKey, { label: string; movable: boolean }> = {
  hero: { label: 'Hero Image / Video', movable: false },
  specs_narrative: { label: 'Specs & Narrative Grid', movable: false },
  before_after: { label: 'Before / After Slider', movable: true },
  model_3d: { label: 'Interactive 3D Model', movable: true },
  pdf: { label: 'PDF Dossier Reader', movable: true },
  gallery: { label: 'Gallery & Field Docs', movable: true },
};

const CATEGORY_LABELS: Record<MediaCategory, string> = {
  hero: 'Hero Image',
  real: 'Real / Built Photo',
  render: '3D Render',
  drawing: 'Architectural Drawing / Plan',
  '3d_model': '3D Model Snapshot',
  old_site: 'Old Site / Archive Photo',
  diagram: 'Diagram / Analysis',
};

const GALLERY_STYLES: { value: GalleryLayoutStyle; label: string; desc: string }[] = [
  { value: 'justified', label: 'Justified Mosaic', desc: 'Variable-width editorial rows' },
  { value: 'grid-3', label: '3-Col Uniform Boxes', desc: 'Crisp 3-column architectural grid' },
  { value: 'grid-2', label: '2-Col Large Boxes', desc: 'High-impact 2-column monograph' },
  { value: 'boxes-compact', label: '4-Col Contact Sheet', desc: 'Dense archive contact grid' },
];

export default function ProjectLayoutBuilder({ project, onChange }: Props) {
  // Normalize across the 3 zones so every key appears in exactly one zone
  const rawMain = project.layoutConfig?.sectionOrder?.length
    ? project.layoutConfig.sectionOrder
    : DEFAULT_SECTION_ORDER;
  const rawAside = project.layoutConfig?.asideOrder ?? DEFAULT_ASIDE_ORDER;
  const rawNarrative = project.layoutConfig?.narrativeOrder ?? DEFAULT_NARRATIVE_ORDER;

  const asideOrder = rawAside.filter((k) => SECTION_META[k]?.movable);
  const narrativeOrder = rawNarrative.filter(
    (k) => SECTION_META[k]?.movable && !asideOrder.includes(k)
  );
  const usedInColumns = new Set([...asideOrder, ...narrativeOrder]);
  const allKeys: ProjectSectionKey[] = ['hero', 'specs_narrative', 'before_after', 'model_3d', 'pdf', 'gallery'];
  const mainBase = rawMain.filter((k) => !usedInColumns.has(k));
  const missing = allKeys.filter((k) => !usedInColumns.has(k) && !mainBase.includes(k));
  const sectionOrder = [...mainBase, ...missing];

  const categoryOrder = project.layoutConfig?.galleryCategoryOrder?.length
    ? project.layoutConfig.galleryCategoryOrder
    : DEFAULT_GALLERY_CATEGORY_ORDER;

  const galleryStyle: GalleryLayoutStyle = project.layoutConfig?.galleryStyle || 'justified';
  const galleryGroupingMode: GalleryGroupingMode = project.layoutConfig?.galleryGroupingMode || 'by_category';
  const galleryGroups: GalleryCategoryGroup[] = project.layoutConfig?.galleryGroups || [
    { id: 'grp-1', title: 'Built & Drawings', categories: ['hero', 'real', 'drawing'] },
    { id: 'grp-2', title: 'Renders, 3D & Archive', categories: ['render', '3d_model', 'old_site', 'diagram'] },
  ];

  const [dragModule, setDragModule] = useState<{ key: ProjectSectionKey; fromSlot: ProjectModuleSlot } | null>(null);
  const [hoverSlot, setHoverSlot] = useState<ProjectModuleSlot | null>(null);
  const [dragCatIdx, setDragCatIdx] = useState<number | null>(null);
  const [overCatIdx, setOverCatIdx] = useState<number | null>(null);

  const commit = (partial: Partial<ProjectLayoutConfig>) => {
    onChange({
      sectionOrder,
      asideOrder,
      narrativeOrder,
      galleryCategoryOrder: categoryOrder,
      galleryStyle,
      galleryGroupingMode,
      galleryGroups,
      ...partial,
    });
  };

  const moveToSlot = (key: ProjectSectionKey, targetSlot: ProjectModuleSlot, targetIndex?: number) => {
    if (!SECTION_META[key]?.movable && targetSlot !== 'main') return;
    const nextMain = sectionOrder.filter((k) => k !== key);
    const nextAside = asideOrder.filter((k) => k !== key);
    const nextNarrative = narrativeOrder.filter((k) => k !== key);

    const insertAt = (arr: ProjectSectionKey[], val: ProjectSectionKey, idx?: number) => {
      if (idx === undefined || idx < 0 || idx > arr.length) return [...arr, val];
      const copy = [...arr];
      copy.splice(idx, 0, val);
      return copy;
    };

    if (targetSlot === 'specs_aside') {
      commit({ sectionOrder: nextMain, asideOrder: insertAt(nextAside, key, targetIndex), narrativeOrder: nextNarrative });
    } else if (targetSlot === 'narrative_col') {
      commit({ sectionOrder: nextMain, asideOrder: nextAside, narrativeOrder: insertAt(nextNarrative, key, targetIndex) });
    } else {
      commit({ sectionOrder: insertAt(nextMain, key, targetIndex), asideOrder: nextAside, narrativeOrder: nextNarrative });
    }
  };

  const stepWithinSlot = (slot: ProjectModuleSlot, idx: number, delta: -1 | 1) => {
    const arr = slot === 'specs_aside' ? [...asideOrder] : slot === 'narrative_col' ? [...narrativeOrder] : [...sectionOrder];
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= arr.length) return;
    const [moved] = arr.splice(idx, 1);
    arr.splice(nextIdx, 0, moved);
    if (slot === 'specs_aside') commit({ asideOrder: arr });
    else if (slot === 'narrative_col') commit({ narrativeOrder: arr });
    else commit({ sectionOrder: arr });
  };

  const moveCategory = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= categoryOrder.length || to >= categoryOrder.length) return;
    const next = [...categoryOrder];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    commit({ galleryCategoryOrder: next });
  };

  const catCounts: Partial<Record<MediaCategory, number>> = {};
  for (const m of project.mediaItems || []) {
    const c = m.category || 'real';
    catCounts[c] = (catCounts[c] || 0) + 1;
  }

  const isSectionPopulated = (k: ProjectSectionKey): boolean => {
    if (k === 'hero') return Boolean(project.heroImage);
    if (k === 'specs_narrative') return true;
    if (k === 'before_after') return Boolean(project.beforeAfter?.beforeUrl && project.beforeAfter?.afterUrl);
    if (k === 'model_3d') return Boolean(project.model3dUrl);
    if (k === 'pdf') return Boolean(project.pdf?.url);
    if (k === 'gallery') return (project.mediaItems?.length || project.images?.length || 0) > 0;
    return false;
  };

  const resetDefaults = () => {
    onChange({
      sectionOrder: DEFAULT_SECTION_ORDER,
      asideOrder: DEFAULT_ASIDE_ORDER,
      narrativeOrder: DEFAULT_NARRATIVE_ORDER,
      galleryCategoryOrder: DEFAULT_GALLERY_CATEGORY_ORDER,
      galleryStyle: 'justified',
      galleryGroupingMode: 'by_category',
      galleryGroups: [
        { id: 'grp-1', title: 'Built & Drawings', categories: ['hero', 'real', 'drawing'] },
        { id: 'grp-2', title: 'Renders, 3D & Archive', categories: ['render', '3d_model', 'old_site', 'diagram'] },
      ],
    });
  };

  const renderZoneList = (title: string, slot: ProjectModuleSlot, keys: ProjectSectionKey[], emptyHint: string) => (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setHoverSlot(slot);
      }}
      onDragLeave={() => setHoverSlot(null)}
      onDrop={(e) => {
        e.preventDefault();
        if (dragModule) moveToSlot(dragModule.key, slot);
        setDragModule(null);
        setHoverSlot(null);
      }}
      style={{
        padding: '10px',
        background: hoverSlot === slot ? '#efede7' : '#faf9f6',
        border: hoverSlot === slot ? '1.5px dashed #111' : '1px solid var(--line)',
      }}
    >
      <label style={{ ...cmsStyles.label, marginBottom: '6px' }}>{title}</label>
      {keys.length === 0 ? (
        <div style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)', padding: '8px', border: '1px dashed var(--line)', textAlign: 'center' }}>
          {emptyHint}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          {keys.map((key, idx) => {
            const meta = SECTION_META[key];
            return (
              <div
                key={key}
                draggable
                onDragStart={() => setDragModule({ key, fromSlot: slot })}
                onDragEnd={() => {
                  setDragModule(null);
                  setHoverSlot(null);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                  padding: '6px 8px',
                  background: '#fff',
                  border: '1px solid var(--line)',
                  cursor: 'grab',
                }}
              >
                <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', fontWeight: 600 }}>
                  ⋮⋮ {meta.label}
                </span>
                <div style={{ display: 'flex', gap: '3px', alignItems: 'center' }}>
                  {meta.movable && (
                    <>
                      <button
                        type="button"
                        title="Place in Left Specs Column"
                        onClick={() => moveToSlot(key, 'specs_aside')}
                        style={{
                          ...cmsStyles.btnSecondary,
                          padding: '2px 5px',
                          fontSize: '8.5px',
                          background: slot === 'specs_aside' ? '#111' : '#fff',
                          color: slot === 'specs_aside' ? '#fff' : 'var(--fg)',
                        }}
                      >
                        LEFT
                      </button>
                      <button
                        type="button"
                        title="Place in Right Description Column"
                        onClick={() => moveToSlot(key, 'narrative_col')}
                        style={{
                          ...cmsStyles.btnSecondary,
                          padding: '2px 5px',
                          fontSize: '8.5px',
                          background: slot === 'narrative_col' ? '#111' : '#fff',
                          color: slot === 'narrative_col' ? '#fff' : 'var(--fg)',
                        }}
                      >
                        RIGHT
                      </button>
                      <button
                        type="button"
                        title="Place as Full-Width Section"
                        onClick={() => moveToSlot(key, 'main')}
                        style={{
                          ...cmsStyles.btnSecondary,
                          padding: '2px 5px',
                          fontSize: '8.5px',
                          background: slot === 'main' ? '#111' : '#fff',
                          color: slot === 'main' ? '#fff' : 'var(--fg)',
                        }}
                      >
                        FULL
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => stepWithinSlot(slot, idx, -1)}
                    style={{ ...cmsStyles.btnSecondary, padding: '2px 5px', fontSize: '8.5px', opacity: idx === 0 ? 0.35 : 1 }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === keys.length - 1}
                    onClick={() => stepWithinSlot(slot, idx, 1)}
                    style={{ ...cmsStyles.btnSecondary, padding: '2px 5px', fontSize: '8.5px', opacity: idx === keys.length - 1 ? 0.35 : 1 }}
                  >
                    ↓
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderWireframeChip = (key: ProjectSectionKey, slot: ProjectModuleSlot, idx: number) => {
    const active = isSectionPopulated(key);
    return (
      <div
        key={`${slot}-${key}`}
        draggable
        onDragStart={(e) => {
          e.stopPropagation();
          setDragModule({ key, fromSlot: slot });
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (dragModule) moveToSlot(dragModule.key, slot, idx);
          setDragModule(null);
          setHoverSlot(null);
        }}
        style={{
          padding: '6px 8px',
          background: '#fff',
          border: '1px solid var(--line)',
          opacity: active ? 1 : 0.55,
          cursor: 'grab',
          fontFamily: 'var(--mono)',
          fontSize: '8.5px',
        }}
      >
        ⋮⋮ {SECTION_META[key].label.toUpperCase()}
      </div>
    );
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 1.05fr) minmax(300px, 1.15fr)', gap: '16px' }}>
      {/* Left: Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)' }}>
            DRAG MODULES OR CLICK LEFT / RIGHT / FULL
          </span>
          <button type="button" onClick={resetDefaults} style={{ ...cmsStyles.btnSecondary, padding: '3px 8px', fontSize: '8.5px' }}>
            RESET DEFAULTS
          </button>
        </div>

        {renderZoneList('FULL-WIDTH SECTIONS', 'main', sectionOrder, 'Drop modules here for full-width display')}
        {renderZoneList('LEFT SIDE SPECS PANEL (BELOW QUOTE)', 'specs_aside', asideOrder, 'Drag Before/After, PDF, or 3D here')}
        {renderZoneList('RIGHT DESCRIPTION COLUMN (BELOW TEXT)', 'narrative_col', narrativeOrder, 'Drag modules here to stack below narrative')}

        {/* Gallery Style */}
        <div style={{ padding: '10px', background: '#faf9f6', border: '1px solid var(--line)' }}>
          <label style={{ ...cmsStyles.label, marginBottom: '6px' }}>GALLERY BOX / GRID STYLE</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            {GALLERY_STYLES.map((gs) => {
              const selected = galleryStyle === gs.value;
              return (
                <button
                  key={gs.value}
                  type="button"
                  onClick={() => commit({ galleryStyle: gs.value })}
                  style={{
                    textAlign: 'left',
                    padding: '7px',
                    border: selected ? '1.5px solid #111' : '1px solid var(--line)',
                    background: selected ? '#111' : '#fff',
                    color: selected ? '#fff' : 'var(--fg)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', fontWeight: 600 }}>{gs.label}</div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: '8px', opacity: 0.75 }}>{gs.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gallery Grouping Mode + Category Order */}
        <div style={{ padding: '10px', background: '#faf9f6', border: '1px solid var(--line)' }}>
          <label style={{ ...cmsStyles.label, marginBottom: '6px' }}>GALLERY GROUPING &amp; CATEGORY ORDER</label>

          {/* Grouping Mode Switcher */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px', marginBottom: '10px' }}>
            {(
              [
                ['by_category', 'BY CATEGORY'],
                ['merged_all', 'MERGED IN ONE'],
                ['custom_groups', 'MERGE 2–3 GROUPS'],
              ] as const
            ).map(([modeKey, modeLabel]) => {
              const active = galleryGroupingMode === modeKey;
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => commit({ galleryGroupingMode: modeKey, galleryGroups })}
                  style={{
                    padding: '6px 4px',
                    fontFamily: 'var(--mono)',
                    fontSize: '8.5px',
                    letterSpacing: '0.06em',
                    border: active ? '1.5px solid #111' : '1px solid var(--line)',
                    background: active ? '#111' : '#fff',
                    color: active ? '#fff' : 'var(--fg)',
                    cursor: 'pointer',
                  }}
                >
                  {modeLabel}
                </button>
              );
            })}
          </div>

          {galleryGroupingMode === 'custom_groups' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px', padding: '8px', background: '#fff', border: '1px solid var(--line)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: 'var(--muted)' }}>
                  MERGE CATEGORIES INTO SECTIONS
                </span>
                <button
                  type="button"
                  onClick={() =>
                    commit({
                      galleryGroupingMode: 'custom_groups',
                      galleryGroups: [
                        ...galleryGroups,
                        { id: `grp-${Date.now()}`, title: `Combined Group ${galleryGroups.length + 1}`, categories: [] },
                      ],
                    })
                  }
                  style={{ ...cmsStyles.btnSecondary, padding: '2px 7px', fontSize: '8.5px' }}
                >
                  + ADD GROUP
                </button>
              </div>
              {galleryGroups.map((grp, gIdx) => (
                <div key={grp.id} style={{ padding: '7px', background: '#faf9f6', border: '1px solid var(--line)' }}>
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
                    <input
                      value={grp.title}
                      onChange={(e) => {
                        const next = [...galleryGroups];
                        next[gIdx] = { ...grp, title: e.target.value };
                        commit({ galleryGroups: next });
                      }}
                      placeholder="Section Title"
                      style={{ ...cmsStyles.input, padding: '4px 7px', fontSize: '10px' }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        commit({ galleryGroups: galleryGroups.filter((x) => x.id !== grp.id) })
                      }
                      style={{ ...cmsStyles.btnSecondary, padding: '3px 7px', fontSize: '9px', color: '#c62828' }}
                    >
                      ×
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {categoryOrder.map((cat) => {
                      const checked = grp.categories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            const next = galleryGroups.map((g, i) => {
                              if (i === gIdx) {
                                return {
                                  ...g,
                                  categories: checked
                                    ? g.categories.filter((c) => c !== cat)
                                    : [...g.categories, cat],
                                };
                              }
                              // Ensure a category only belongs to one group at a time
                              return { ...g, categories: g.categories.filter((c) => c !== cat) };
                            });
                            commit({ galleryGroups: next });
                          }}
                          style={{
                            padding: '2px 6px',
                            fontFamily: 'var(--mono)',
                            fontSize: '8.5px',
                            border: '1px solid var(--line)',
                            background: checked ? '#111' : '#fff',
                            color: checked ? '#fff' : 'var(--muted)',
                            cursor: 'pointer',
                          }}
                        >
                          {checked ? '✓ ' : '+ '}
                          {CATEGORY_LABELS[cat]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {categoryOrder.map((cat, idx) => (
              <div
                key={cat}
                draggable
                onDragStart={() => setDragCatIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (overCatIdx !== idx) setOverCatIdx(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragCatIdx !== null) moveCategory(dragCatIdx, idx);
                  setDragCatIdx(null);
                  setOverCatIdx(null);
                }}
                onDragEnd={() => {
                  setDragCatIdx(null);
                  setOverCatIdx(null);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '4px 8px',
                  background: overCatIdx === idx ? '#eceae4' : '#fff',
                  border: overCatIdx === idx ? '1px dashed #111' : '1px solid var(--line)',
                  cursor: 'grab',
                  fontFamily: 'var(--mono)',
                  fontSize: '9.5px',
                }}
              >
                <span>⋮⋮ {CATEGORY_LABELS[cat]} ({catCounts[cat] || 0})</span>
                <div style={{ display: 'flex', gap: '2px' }}>
                  <button type="button" disabled={idx === 0} onClick={() => moveCategory(idx, idx - 1)} style={{ ...cmsStyles.btnSecondary, padding: '1px 4px', fontSize: '8px' }}>↑</button>
                  <button type="button" disabled={idx === categoryOrder.length - 1} onClick={() => moveCategory(idx, idx + 1)} style={{ ...cmsStyles.btnSecondary, padding: '1px 4px', fontSize: '8px' }}>↓</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Live Interactive Skeleton Wireframe Diagram */}
      <div style={{ padding: '14px', background: '#fff', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--line)', paddingBottom: '8px' }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', letterSpacing: '0.12em', color: 'var(--muted)' }}>
            LIVE SKELETON DIAGRAM (DRAG ACROSS ZONES)
          </span>
          <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: 'var(--muted)' }}>
            /projects/{project.slug || 'slug'}
          </span>
        </div>

        {/* Title Wireframe */}
        <div style={{ padding: '8px 10px', background: '#faf9f6', border: '1px solid var(--line)' }}>
          <div style={{ width: '30%', height: '5px', background: '#d4d1c9', marginBottom: '4px' }} />
          <div style={{ width: '60%', height: '10px', background: '#1a1a1a' }} />
        </div>

        {/* Full-Width Stack + 2-Col Specs/Narrative Dropzones */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setHoverSlot('main');
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (dragModule) moveToSlot(dragModule.key, 'main');
            setDragModule(null);
            setHoverSlot(null);
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
        >
          {sectionOrder.map((key, idx) => {
            if (key === 'specs_narrative') {
              return (
                <div key="specs_narrative" style={{ padding: '8px', border: '1px solid var(--line)', background: '#faf9f6' }}>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: '8.5px', color: 'var(--muted)', marginBottom: '6px' }}>
                    2-COLUMN ARCHITECTURAL GRID (DROP BOXES INTO LEFT OR RIGHT COLUMN)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '8px' }}>
                    {/* Left Specs Dropzone */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setHoverSlot('specs_aside');
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (dragModule) moveToSlot(dragModule.key, 'specs_aside');
                        setDragModule(null);
                        setHoverSlot(null);
                      }}
                      style={{
                        padding: '8px',
                        background: hoverSlot === 'specs_aside' ? '#e9e6de' : '#f1efe9',
                        border: hoverSlot === 'specs_aside' ? '1.5px dashed #111' : '1px solid var(--line)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ fontFamily: 'var(--mono)', fontSize: '8px', color: 'var(--muted)' }}>
                        LEFT SPECS + QUOTE
                      </div>
                      <div style={{ height: '4px', width: '75%', background: '#bbb' }} />
                      <div style={{ height: '4px', width: '55%', background: '#ccc' }} />
                      <div style={{ height: '14px', width: '90%', background: '#e0ddd4', marginTop: '2px' }} />
                      {asideOrder.length === 0 ? (
                        <div style={{ padding: '10px 4px', border: '1px dashed #bbb', fontFamily: 'var(--mono)', fontSize: '8px', color: '#777', textAlign: 'center' }}>
                          Drop here (Below Quote)
                        </div>
                      ) : (
                        asideOrder.map((ak, aIdx) => renderWireframeChip(ak, 'specs_aside', aIdx))
                      )}
                    </div>

                    {/* Right Narrative Dropzone */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setHoverSlot('narrative_col');
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (dragModule) moveToSlot(dragModule.key, 'narrative_col');
                        setDragModule(null);
                        setHoverSlot(null);
                      }}
                      style={{
                        padding: '8px',
                        background: hoverSlot === 'narrative_col' ? '#f0eee8' : '#fff',
                        border: hoverSlot === 'narrative_col' ? '1.5px dashed #111' : '1px solid var(--line)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ fontFamily: 'var(--mono)', fontSize: '8px', color: 'var(--muted)' }}>
                        RIGHT DESCRIPTION + BLOCKS
                      </div>
                      <div style={{ height: '4px', width: '94%', background: '#bbb' }} />
                      <div style={{ height: '4px', width: '88%', background: '#ccc' }} />
                      <div style={{ height: '4px', width: '72%', background: '#ccc' }} />
                      {narrativeOrder.length === 0 ? (
                        <div style={{ padding: '10px 4px', border: '1px dashed #ccc', fontFamily: 'var(--mono)', fontSize: '8px', color: '#888', textAlign: 'center', marginTop: '4px' }}>
                          Drop here (Below Description)
                        </div>
                      ) : (
                        narrativeOrder.map((nk, nIdx) => renderWireframeChip(nk, 'narrative_col', nIdx))
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={key}
                draggable
                onDragStart={() => setDragModule({ key, fromSlot: 'main' })}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (dragModule) moveToSlot(dragModule.key, 'main', idx);
                  setDragModule(null);
                  setHoverSlot(null);
                }}
                style={{
                  padding: '8px',
                  border: '1px solid var(--line)',
                  background: '#faf9f6',
                  opacity: isSectionPopulated(key) ? 1 : 0.5,
                  cursor: 'grab',
                }}
              >
                <div style={{ fontFamily: 'var(--mono)', fontSize: '8.5px', color: 'var(--muted)', marginBottom: '4px' }}>
                  ⋮⋮ {SECTION_META[key].label.toUpperCase()} (FULL WIDTH
                  {key === 'gallery'
                    ? ` · ${
                        galleryGroupingMode === 'merged_all'
                          ? 'MERGED IN ONE'
                          : galleryGroupingMode === 'custom_groups'
                          ? `${galleryGroups.length} MERGED GROUPS`
                          : 'BY CATEGORY'
                      }`
                    : ''}
                  )
                </div>
                {key === 'hero' && (
                  <div style={{ height: '38px', background: '#dedbd2', border: '1px solid #ccc8be', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--mono)', fontSize: '8px', color: '#666' }}>
                    [ 16:9 HERO IMAGE / VIDEO ]
                  </div>
                )}
                {key === 'gallery' && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        galleryStyle === 'grid-2'
                          ? '1fr 1fr'
                          : galleryStyle === 'boxes-compact'
                          ? 'repeat(4, 1fr)'
                          : 'repeat(3, 1fr)',
                      gap: '4px',
                    }}
                  >
                    {Array.from({ length: galleryStyle === 'grid-2' ? 2 : galleryStyle === 'boxes-compact' ? 4 : 3 }).map((_, b) => (
                      <div key={b} style={{ height: '18px', background: '#d8d5cc' }} />
                    ))}
                  </div>
                )}
                {(key === 'before_after' || key === 'model_3d' || key === 'pdf') && (
                  <div style={{ height: '24px', background: '#eae8e1', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--mono)', fontSize: '8px', color: '#555' }}>
                    [ {SECTION_META[key].label.toUpperCase()} ]
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
