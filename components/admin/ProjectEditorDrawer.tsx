'use client';

import React, { useState } from 'react';
import {
  Project,
  ProjectCategory,
  PublishStatus,
  MediaCategory,
  ProjectMediaItem,
  ContentBlock,
  ContentBlockType,
} from '@/types/project';
import { cmsStyles } from './AdminStyles';
import CloudinaryUploadButton from './CloudinaryUploadButton';

interface Props {
  project: Project;
  isNew: boolean;
  onClose: () => void;
  onSave: (project: Project) => void;
  onDelete?: (slug: string) => void;
}

const CATEGORIES: { label: ProjectCategory; color: string }[] = [
  { label: 'Conservation', color: '#43A047' },
  { label: 'Residential', color: '#FBC02D' },
  { label: 'Hospitality', color: '#E53935' },
  { label: 'Interiors', color: '#8E24AA' },
  { label: 'Planning', color: '#FB8C00' },
  { label: 'Public', color: '#2d6a4f' },
];

const MEDIA_CATEGORIES: { value: MediaCategory; label: string }[] = [
  { value: 'hero', label: 'Hero Image' },
  { value: 'real', label: 'Real / Built Photo' },
  { value: 'render', label: '3D Render' },
  { value: 'drawing', label: 'Architectural Drawing / Plan' },
  { value: '3d_model', label: '3D Model Snapshot' },
  { value: 'old_site', label: 'Old Site / Archive Photo' },
  { value: 'diagram', label: 'Diagram / Analysis' },
];

const BLOCK_TYPES: { value: ContentBlockType; label: string }[] = [
  { value: 'heading', label: 'Heading' },
  { value: 'subheading', label: 'Sub-Heading' },
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'normal', label: 'Normal Text' },
  { value: 'bullet_list', label: 'Bullet List' },
  { value: 'numbered_list', label: 'Numbered List' },
  { value: 'image', label: 'Image + Caption' },
  { value: 'chart', label: 'Data Chart / Metrics' },
  { value: 'timeline', label: 'Project Timeline' },
  { value: 'quote', label: 'Pull Quote' },
];

export default function ProjectEditorDrawer({ project, isNew, onClose, onSave, onDelete }: Props) {
  const [draft, setDraft] = useState<Project>(() => ({
    ...project,
    publishStatus: project.publishStatus || (project.published === false ? 'draft' : 'published'),
    mediaItems:
      project.mediaItems && project.mediaItems.length > 0
        ? project.mediaItems
        : (project.images || []).map((url, idx) => ({
            id: `m-${idx}`,
            url,
            caption: '',
            category: idx === 0 ? 'hero' : 'real',
          })),
    contentBlocks: project.contentBlocks || [],
    seo: project.seo || { autoThumbnail: true },
  }));

  const [tab, setTab] = useState<'overview' | 'publish' | 'media' | 'blocks' | 'seo'>('overview');
  const [aiSeoBusy, setAiSeoBusy] = useState(false);
  const [aiSeoNote, setAiSeoNote] = useState<string | null>(null);

  const generateProjectSeo = async (force = false) => {
    setAiSeoBusy(true);
    setAiSeoNote(null);
    try {
      const slug =
        draft.slug.trim() ||
        draft.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      const res = await fetch('/api/ai/seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'single',
          targetType: 'project',
          slug,
          title: draft.name,
          contextText: `${draft.category} · ${draft.type} · ${draft.location} · ${draft.lead} · ${draft.description}`,
          force,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'SEO generation failed');
      update('seo', {
        ...draft.seo,
        autoThumbnail: draft.seo?.autoThumbnail ?? true,
        metaTitle: json.seo.metaTitle,
        metaDescription: json.seo.metaDescription,
        keywords: json.seo.keywords,
      });
      setAiSeoNote(json.cached ? 'Loaded from DB cache (0 tokens)' : `Generated (${json.tokensUsed} tokens)`);
    } catch (e: unknown) {
      setAiSeoNote(e instanceof Error ? e.message : 'OpenRouter error');
    } finally {
      setAiSeoBusy(false);
    }
  };

  const update = <K extends keyof Project>(key: K, val: Project[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleCategoryChange = (catLabel: ProjectCategory) => {
    const found = CATEGORIES.find((c) => c.label === catLabel);
    setDraft((prev) => ({
      ...prev,
      category: catLabel,
      color: found ? found.color : prev.color,
    }));
  };

  const addMediaItem = () => {
    const next: ProjectMediaItem = {
      id: `m-${Date.now()}`,
      url: '',
      caption: '',
      category: 'real',
    };
    update('mediaItems', [...(draft.mediaItems || []), next]);
  };

  const addContentBlock = (type: ContentBlockType) => {
    const base: ContentBlock = { id: `b-${Date.now()}`, type };
    if (type === 'bullet_list' || type === 'numbered_list') base.items = ['Item 1', 'Item 2'];
    if (type === 'chart') {
      base.chartTitle = 'Site & Program Metrics';
      base.chartData = [
        { label: 'Built-up Area', value: 65, unit: '%' },
        { label: 'Open / Landscape', value: 35, unit: '%' },
      ];
    }
    if (type === 'timeline') {
      base.timelineItems = [
        { date: '2024 Q1', title: 'Site Survey & Documentation', description: 'Topographic & archival mapping.' },
      ];
    }
    update('contentBlocks', [...(draft.contentBlocks || []), base]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const syncedImages = (draft.mediaItems || [])
      .map((m) => m.url.trim())
      .filter(Boolean);
    const isPub = draft.publishStatus === 'published';
    onSave({
      ...draft,
      slug:
        draft.slug.trim() ||
        draft.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      images: syncedImages.length > 0 ? syncedImages : draft.images,
      published: isPub,
    });
  };

  const TAB_ORDER: ('overview' | 'publish' | 'media' | 'blocks' | 'seo')[] = [
    'overview',
    'publish',
    'media',
    'blocks',
    'seo',
  ];
  const TAB_LABELS: Record<(typeof TAB_ORDER)[number], string> = {
    overview: 'Overview & Location',
    publish: 'Publish & Status',
    media: 'Media, PDF & 3D',
    blocks: 'Content Blocks',
    seo: 'SEO & Share',
  };
  const currentTabIndex = TAB_ORDER.indexOf(tab);
  const isLastTab = currentTabIndex === TAB_ORDER.length - 1;
  const nextTabKey = !isLastTab ? TAB_ORDER[currentTabIndex + 1] : null;
  const prevTabKey = currentTabIndex > 0 ? TAB_ORDER[currentTabIndex - 1] : null;
  const autoThumb = draft.seo?.autoThumbnail !== false ? draft.heroImage : draft.seo?.ogImage || draft.heroImage;
  const folderSlug = (draft.slug || draft.name || 'draft-project')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-');

  const deleteCloudUrlIfPresent = async (url?: string) => {
    if (!url || !url.includes('res.cloudinary.com')) return;
    try {
      await fetch('/api/cloudinary/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
    } catch {
      // ignore
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
      <div style={{ width: '100%', maxWidth: '800px', background: '#fff', height: '100%', display: 'flex', flexDirection: 'column', boxShadow: '-8px 0 32px rgba(0,0,0,0.12)' }}>
        {/* Header */}
        <div style={{ padding: '20px 28px', borderBottom: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)', letterSpacing: '0.12em' }}>
              {isNew ? 'NEW ARCHITECTURAL COMMISSION' : 'EDIT PROJECT'}
            </span>
            <h2 style={{ fontFamily: 'var(--serif)', fontSize: '24px', fontWeight: 400, margin: '4px 0 0' }}>
              {draft.name || 'Untitled Project'}
            </h2>
          </div>
          <button type="button" onClick={onClose} style={cmsStyles.btnSecondary}>
            CLOSE ×
          </button>
        </div>

        {/* Sub-navigation tabs */}
        <div style={{ display: 'flex', gap: '4px', padding: '10px 28px', borderBottom: '1px solid var(--line)', background: '#faf9f6', overflowX: 'auto' }}>
          {(
            [
              ['overview', 'Overview & Location'],
              ['publish', 'Publish & Status'],
              ['media', 'Media, PDF & 3D'],
              ['blocks', 'Content Blocks'],
              ['seo', 'SEO & Share'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              style={tab === key ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <form onSubmit={handleSave} style={{ flex: 1, overflowY: 'auto', padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {tab === 'overview' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                <div>
                  <label style={cmsStyles.label}>PROJECT NAME</label>
                  <input required value={draft.name} onChange={(e) => update('name', e.target.value)} style={cmsStyles.input} />
                </div>
                <div>
                  <label style={cmsStyles.label}>URL SLUG</label>
                  <input value={draft.slug} onChange={(e) => update('slug', e.target.value)} placeholder="auto-generated" style={cmsStyles.input} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={cmsStyles.label}>CATEGORY</label>
                  <select value={draft.category} onChange={(e) => handleCategoryChange(e.target.value as ProjectCategory)} style={cmsStyles.input}>
                    {CATEGORIES.map((c) => (
                      <option key={c.label} value={c.label}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={cmsStyles.label}>TYPOLOGY / TYPE</label>
                  <input value={draft.type} onChange={(e) => update('type', e.target.value)} placeholder="e.g. Architecture, Interiors" style={cmsStyles.input} />
                </div>
                <div>
                  <label style={cmsStyles.label}>YEAR</label>
                  <input value={draft.year} onChange={(e) => update('year', e.target.value)} style={cmsStyles.input} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={cmsStyles.label}>LOCATION DISPLAY</label>
                  <input value={draft.location} onChange={(e) => update('location', e.target.value)} style={cmsStyles.input} />
                </div>
                <div>
                  <label style={cmsStyles.label}>LATITUDE</label>
                  <input type="number" step="0.000001" value={draft.lat} onChange={(e) => update('lat', parseFloat(e.target.value) || 0)} style={cmsStyles.input} />
                </div>
                <div>
                  <label style={cmsStyles.label}>LONGITUDE</label>
                  <input type="number" step="0.000001" value={draft.lng} onChange={(e) => update('lng', parseFloat(e.target.value) || 0)} style={cmsStyles.input} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={cmsStyles.label}>ELEVATION (ALT)</label>
                  <input value={draft.alt} onChange={(e) => update('alt', e.target.value)} placeholder="1,300 m" style={cmsStyles.input} />
                </div>
                <div>
                  <label style={cmsStyles.label}>SITE AREA</label>
                  <input value={draft.siteArea || ''} onChange={(e) => update('siteArea', e.target.value)} placeholder="320 sq.m" style={cmsStyles.input} />
                </div>
                <div>
                  <label style={cmsStyles.label}>STRUCTURAL SYSTEM</label>
                  <input value={draft.structure || ''} onChange={(e) => update('structure', e.target.value)} placeholder="Timber & Slate" style={cmsStyles.input} />
                </div>
              </div>

              <div>
                <label style={cmsStyles.label}>LEAD QUOTE / SUMMARY</label>
                <textarea rows={2} value={draft.lead} onChange={(e) => update('lead', e.target.value)} style={cmsStyles.textarea} />
              </div>

              <div>
                <label style={cmsStyles.label}>FULL ARCHITECTURAL DESCRIPTION</label>
                <textarea rows={5} value={draft.description} onChange={(e) => update('description', e.target.value)} style={cmsStyles.textarea} />
              </div>
            </>
          )}

          {tab === 'publish' && (
            <>
              <div>
                <label style={cmsStyles.label}>VISIBILITY & PUBLISH STATUS</label>
                <select value={draft.publishStatus || 'published'} onChange={(e) => update('publishStatus', e.target.value as PublishStatus)} style={cmsStyles.input}>
                  <option value="published">Published (Live on Map & Archive)</option>
                  <option value="scheduled">Scheduled (Publish at future date/time)</option>
                  <option value="hold">On Hold (Internal review)</option>
                  <option value="private">Private (Admin only)</option>
                  <option value="unlisted">Unlisted (Accessible via direct link only)</option>
                  <option value="draft">Draft (Work in progress)</option>
                </select>
              </div>

              {draft.publishStatus === 'scheduled' && (
                <div>
                  <label style={cmsStyles.label}>SCHEDULED PUBLISH DATE & TIME</label>
                  <input type="datetime-local" value={draft.scheduledAt || ''} onChange={(e) => update('scheduledAt', e.target.value)} style={cmsStyles.input} />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={cmsStyles.label}>SORT ORDER</label>
                  <input type="number" value={draft.sortOrder ?? 0} onChange={(e) => update('sortOrder', Number(e.target.value))} style={cmsStyles.input} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '20px' }}>
                  <input type="checkbox" checked={Boolean(draft.featured)} onChange={(e) => update('featured', e.target.checked)} />
                  <label style={{ ...cmsStyles.label, marginBottom: 0 }}>FEATURED ON HOME & MAP</label>
                </div>
              </div>
            </>
          )}

          {tab === 'media' && (
            <>
              <div>
                <label style={cmsStyles.label}>HERO IMAGE (CLOUDINARY)</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input value={draft.heroImage} onChange={(e) => update('heroImage', e.target.value)} style={cmsStyles.input} />
                  <CloudinaryUploadButton
                    label="UPLOAD HERO"
                    accept="image/*"
                    folder={`dovetail-architecture/projects/${folderSlug}/hero`}
                    resourceType="image"
                    onUploaded={(url) => update('heroImage', url)}
                  />
                  {draft.heroImage && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCloudUrlIfPresent(draft.heroImage);
                        update('heroImage', '');
                      }}
                      style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                    >
                      CLEAR
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                <div>
                  <label style={cmsStyles.label}>HERO VIDEO URL (CLOUDINARY / YOUTUBE / VIMEO)</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input value={draft.videoUrl || ''} onChange={(e) => update('videoUrl', e.target.value)} style={cmsStyles.input} />
                    <CloudinaryUploadButton
                      label="UPLOAD VIDEO"
                      accept="video/*"
                      folder={`dovetail-architecture/projects/${folderSlug}/videos`}
                      resourceType="video"
                      onUploaded={(url) => update('videoUrl', url)}
                    />
                    {draft.videoUrl && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCloudUrlIfPresent(draft.videoUrl);
                          update('videoUrl', '');
                        }}
                        style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label style={cmsStyles.label}>VIDEO TYPE</label>
                  <select value={draft.videoType || 'mp4'} onChange={(e) => update('videoType', e.target.value as Project['videoType'])} style={cmsStyles.input}>
                    <option value="mp4">MP4 Direct</option>
                    <option value="youtube">YouTube</option>
                    <option value="vimeo">Vimeo</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={cmsStyles.label}>3D MODEL (.GLB / .GLTF)</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input value={draft.model3dUrl || ''} onChange={(e) => update('model3dUrl', e.target.value)} placeholder="/models/project.glb" style={cmsStyles.input} />
                  <CloudinaryUploadButton
                    label="UPLOAD 3D MODEL"
                    accept=".glb,.gltf"
                    folder={`dovetail-architecture/projects/${folderSlug}/models`}
                    resourceType="raw"
                    onUploaded={(url) => update('model3dUrl', url)}
                  />
                  {draft.model3dUrl && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCloudUrlIfPresent(draft.model3dUrl);
                        update('model3dUrl', '');
                      }}
                      style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                    >
                      REMOVE
                    </button>
                  )}
                </div>
              </div>

              {/* Project PDF Dossier */}
              <div style={{ padding: '14px', background: '#faf9f6', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <label style={{ ...cmsStyles.label, marginBottom: 0 }}>PROJECT PDF DOSSIER / PRESENTATION</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    value={draft.pdf?.url || ''}
                    onChange={(e) =>
                      update('pdf', {
                        url: e.target.value,
                        title: draft.pdf?.title || '',
                        orientation: draft.pdf?.orientation || 'portrait',
                        allowDownload: draft.pdf?.allowDownload ?? true,
                      })
                    }
                    placeholder="PDF URL or upload to Cloudinary"
                    style={cmsStyles.input}
                  />
                  <CloudinaryUploadButton
                    label="UPLOAD PDF"
                    accept="application/pdf"
                    folder={`dovetail-architecture/projects/${folderSlug}/pdfs`}
                    resourceType="raw"
                    onUploaded={(url) =>
                      update('pdf', {
                        url,
                        title: draft.pdf?.title || `${draft.name} Dossier`,
                        orientation: draft.pdf?.orientation || 'portrait',
                        allowDownload: draft.pdf?.allowDownload ?? true,
                      })
                    }
                  />
                  {draft.pdf?.url && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCloudUrlIfPresent(draft.pdf?.url);
                        update('pdf', undefined);
                      }}
                      style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                    >
                      REMOVE
                    </button>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px', alignItems: 'center' }}>
                  <input
                    value={draft.pdf?.title || ''}
                    onChange={(e) =>
                      update('pdf', {
                        url: draft.pdf?.url || '',
                        title: e.target.value,
                        orientation: draft.pdf?.orientation || 'portrait',
                        allowDownload: draft.pdf?.allowDownload ?? true,
                      })
                    }
                    placeholder="PDF Display Title"
                    style={cmsStyles.input}
                  />
                  <select
                    value={draft.pdf?.orientation || 'portrait'}
                    onChange={(e) =>
                      update('pdf', {
                        url: draft.pdf?.url || '',
                        title: draft.pdf?.title || '',
                        orientation: e.target.value as 'portrait' | 'landscape',
                        allowDownload: draft.pdf?.allowDownload ?? true,
                      })
                    }
                    style={cmsStyles.input}
                  >
                    <option value="portrait">Portrait PDF</option>
                    <option value="landscape">Landscape PDF</option>
                  </select>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--mono)', fontSize: '10px' }}>
                    <input
                      type="checkbox"
                      checked={draft.pdf?.allowDownload ?? true}
                      onChange={(e) =>
                        update('pdf', {
                          url: draft.pdf?.url || '',
                          title: draft.pdf?.title || '',
                          orientation: draft.pdf?.orientation || 'portrait',
                          allowDownload: e.target.checked,
                        })
                      }
                    />
                    ALLOW DOWNLOAD
                  </label>
                </div>
              </div>

              {/* Categorized Gallery Plates */}
              <div style={{ borderTop: '1px solid var(--line)', paddingTop: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <label style={{ ...cmsStyles.label, marginBottom: 0 }}>
                    CATEGORIZED GALLERY & PLATES ({(draft.mediaItems || []).length})
                  </label>
                  <button type="button" onClick={addMediaItem} style={cmsStyles.btnSecondary}>
                    + ADD MEDIA PLATE
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(draft.mediaItems || []).map((item, idx) => (
                    <div key={item.id} style={{ padding: '10px', background: '#faf9f6', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '2fr auto 1fr auto', gap: '8px' }}>
                        <input
                          value={item.url}
                          onChange={(e) => {
                            const next = [...(draft.mediaItems || [])];
                            next[idx] = { ...item, url: e.target.value };
                            update('mediaItems', next);
                          }}
                          placeholder="Image / Drawing URL"
                          style={cmsStyles.input}
                        />
                        <CloudinaryUploadButton
                          label="UPLOAD"
                          accept="image/*"
                          folder={`dovetail-architecture/projects/${folderSlug}/gallery`}
                          resourceType="image"
                          onUploaded={(url) => {
                            const next = [...(draft.mediaItems || [])];
                            next[idx] = { ...item, url };
                            update('mediaItems', next);
                          }}
                        />
                        <select
                          value={item.category}
                          onChange={(e) => {
                            const next = [...(draft.mediaItems || [])];
                            next[idx] = { ...item, category: e.target.value as MediaCategory };
                            update('mediaItems', next);
                          }}
                          style={cmsStyles.input}
                        >
                          {MEDIA_CATEGORIES.map((mc) => (
                            <option key={mc.value} value={mc.value}>{mc.label}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCloudUrlIfPresent(item.url);
                            update('mediaItems', (draft.mediaItems || []).filter((m) => m.id !== item.id));
                          }}
                          style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                        >
                          ×
                        </button>
                      </div>
                      <input
                        value={item.caption || ''}
                        onChange={(e) => {
                          const next = [...(draft.mediaItems || [])];
                          next[idx] = { ...item, caption: e.target.value };
                          update('mediaItems', next);
                        }}
                        placeholder="Caption / Plate description"
                        style={cmsStyles.input}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'blocks' && (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingBottom: '12px', borderBottom: '1px solid var(--line)' }}>
                {BLOCK_TYPES.map((bt) => (
                  <button key={bt.value} type="button" onClick={() => addContentBlock(bt.value)} style={cmsStyles.btnSecondary}>
                    + {bt.label}
                  </button>
                ))}
              </div>

              {(draft.contentBlocks || []).length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
                  No modular content blocks yet. Click any block type above to add headings, lists, charts, timelines, or images.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {(draft.contentBlocks || []).map((block, idx) => (
                    <div key={block.id} style={{ padding: '12px', background: '#faf9f6', border: '1px solid var(--line)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', textTransform: 'uppercase', fontWeight: 600 }}>
                          {block.type.replace('_', ' ')}
                        </span>
                        <button
                          type="button"
                          onClick={() => update('contentBlocks', (draft.contentBlocks || []).filter((b) => b.id !== block.id))}
                          style={{ ...cmsStyles.btnSecondary, color: '#c62828', padding: '4px 8px' }}
                        >
                          REMOVE
                        </button>
                      </div>

                      {(block.type === 'heading' ||
                        block.type === 'subheading' ||
                        block.type === 'paragraph' ||
                        block.type === 'normal' ||
                        block.type === 'quote') && (
                        <textarea
                          rows={block.type === 'paragraph' ? 3 : 2}
                          value={block.text || ''}
                          onChange={(e) => {
                            const next = [...(draft.contentBlocks || [])];
                            next[idx] = { ...block, text: e.target.value };
                            update('contentBlocks', next);
                          }}
                          placeholder={`Enter ${block.type} content...`}
                          style={cmsStyles.textarea}
                        />
                      )}

                      {(block.type === 'bullet_list' || block.type === 'numbered_list') && (
                        <textarea
                          rows={3}
                          value={(block.items || []).join('\n')}
                          onChange={(e) => {
                            const next = [...(draft.contentBlocks || [])];
                            next[idx] = { ...block, items: e.target.value.split('\n') };
                            update('contentBlocks', next);
                          }}
                          placeholder="One list item per line"
                          style={cmsStyles.textarea}
                        />
                      )}

                      {block.type === 'image' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                              value={block.mediaUrl || ''}
                              onChange={(e) => {
                                const next = [...(draft.contentBlocks || [])];
                                next[idx] = { ...block, mediaUrl: e.target.value };
                                update('contentBlocks', next);
                              }}
                              placeholder="Image URL"
                              style={cmsStyles.input}
                            />
                            <CloudinaryUploadButton
                              label="UPLOAD"
                              folder={`dovetail/projects/${folderSlug}`}
                              onUploaded={(url) => {
                                const next = [...(draft.contentBlocks || [])];
                                next[idx] = { ...block, mediaUrl: url };
                                update('contentBlocks', next);
                              }}
                            />
                          </div>
                          <input
                            value={block.caption || ''}
                            onChange={(e) => {
                              const next = [...(draft.contentBlocks || [])];
                              next[idx] = { ...block, caption: e.target.value };
                              update('contentBlocks', next);
                            }}
                            placeholder="Image caption"
                            style={cmsStyles.input}
                          />
                        </div>
                      )}

                      {block.type === 'chart' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <input
                            value={block.chartTitle || ''}
                            onChange={(e) => {
                              const next = [...(draft.contentBlocks || [])];
                              next[idx] = { ...block, chartTitle: e.target.value };
                              update('contentBlocks', next);
                            }}
                            placeholder="Chart Title"
                            style={cmsStyles.input}
                          />
                          {(block.chartData || []).map((cd, cIdx) => (
                            <div key={cIdx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '6px' }}>
                              <input
                                value={cd.label}
                                onChange={(e) => {
                                  const next = [...(draft.contentBlocks || [])];
                                  const data = [...(block.chartData || [])];
                                  data[cIdx] = { ...cd, label: e.target.value };
                                  next[idx] = { ...block, chartData: data };
                                  update('contentBlocks', next);
                                }}
                                placeholder="Metric Label"
                                style={cmsStyles.input}
                              />
                              <input
                                type="number"
                                value={cd.value}
                                onChange={(e) => {
                                  const next = [...(draft.contentBlocks || [])];
                                  const data = [...(block.chartData || [])];
                                  data[cIdx] = { ...cd, value: Number(e.target.value) };
                                  next[idx] = { ...block, chartData: data };
                                  update('contentBlocks', next);
                                }}
                                placeholder="Value"
                                style={cmsStyles.input}
                              />
                              <input
                                value={cd.unit || ''}
                                onChange={(e) => {
                                  const next = [...(draft.contentBlocks || [])];
                                  const data = [...(block.chartData || [])];
                                  data[cIdx] = { ...cd, unit: e.target.value };
                                  next[idx] = { ...block, chartData: data };
                                  update('contentBlocks', next);
                                }}
                                placeholder="Unit (%, m²)"
                                style={cmsStyles.input}
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {block.type === 'timeline' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {(block.timelineItems || []).map((ti, tIdx) => (
                            <div key={tIdx} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 2fr', gap: '6px' }}>
                              <input
                                value={ti.date}
                                onChange={(e) => {
                                  const next = [...(draft.contentBlocks || [])];
                                  const items = [...(block.timelineItems || [])];
                                  items[tIdx] = { ...ti, date: e.target.value };
                                  next[idx] = { ...block, timelineItems: items };
                                  update('contentBlocks', next);
                                }}
                                placeholder="Date"
                                style={cmsStyles.input}
                              />
                              <input
                                value={ti.title}
                                onChange={(e) => {
                                  const next = [...(draft.contentBlocks || [])];
                                  const items = [...(block.timelineItems || [])];
                                  items[tIdx] = { ...ti, title: e.target.value };
                                  next[idx] = { ...block, timelineItems: items };
                                  update('contentBlocks', next);
                                }}
                                placeholder="Milestone"
                                style={cmsStyles.input}
                              />
                              <input
                                value={ti.description}
                                onChange={(e) => {
                                  const next = [...(draft.contentBlocks || [])];
                                  const items = [...(block.timelineItems || [])];
                                  items[tIdx] = { ...ti, description: e.target.value };
                                  next[idx] = { ...block, timelineItems: items };
                                  update('contentBlocks', next);
                                }}
                                placeholder="Details"
                                style={cmsStyles.input}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'seo' && (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '12px', background: '#faf9f6', border: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={draft.seo?.autoThumbnail !== false}
                    onChange={(e) => update('seo', { ...draft.seo, autoThumbnail: e.target.checked })}
                  />
                  <label style={{ ...cmsStyles.label, marginBottom: 0 }}>
                    AUTO-GENERATE SHARE THUMBNAIL FROM HERO IMAGE
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  {aiSeoNote && <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)' }}>{aiSeoNote}</span>}
                  <button type="button" disabled={aiSeoBusy} onClick={() => generateProjectSeo(false)} style={cmsStyles.btnSecondary}>
                    {aiSeoBusy ? 'GENERATING...' : '✨ AUTO-SEO (AI)'}
                  </button>
                </div>
              </div>

              <div>
                <label style={cmsStyles.label}>META TITLE</label>
                <input
                  value={draft.seo?.metaTitle || ''}
                  onChange={(e) => update('seo', { ...draft.seo, metaTitle: e.target.value })}
                  placeholder={`${draft.name} — Dovetail Architecture`}
                  style={cmsStyles.input}
                />
              </div>

              <div>
                <label style={cmsStyles.label}>META DESCRIPTION</label>
                <textarea
                  rows={3}
                  value={draft.seo?.metaDescription || ''}
                  onChange={(e) => update('seo', { ...draft.seo, metaDescription: e.target.value })}
                  placeholder={draft.lead}
                  style={cmsStyles.textarea}
                />
              </div>

              <div>
                <label style={cmsStyles.label}>KEYWORDS (COMMA SEPARATED)</label>
                <input
                  value={draft.seo?.keywords || ''}
                  onChange={(e) => update('seo', { ...draft.seo, keywords: e.target.value })}
                  placeholder="architecture, himalayas, conservation"
                  style={cmsStyles.input}
                />
              </div>

              {draft.seo?.autoThumbnail === false && (
                <div>
                  <label style={cmsStyles.label}>CUSTOM OG SHARE IMAGE</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input value={draft.seo?.ogImage || ''} onChange={(e) => update('seo', { ...draft.seo, ogImage: e.target.value })} style={cmsStyles.input} />
                    <CloudinaryUploadButton
                      label="UPLOAD OG"
                      folder={`dovetail/projects/${folderSlug}/seo`}
                      onUploaded={(url) => update('seo', { ...draft.seo, ogImage: url })}
                    />
                  </div>
                </div>
              )}

              {/* Live Social Share Preview */}
              <div style={{ border: '1px solid var(--line)', padding: '12px', background: '#faf9f6' }}>
                <div style={{ ...cmsStyles.label, marginBottom: '8px' }}>SOCIAL SHARE CARD PREVIEW</div>
                {autoThumb && (
                  <img
                    src={autoThumb}
                    alt="Share preview"
                    style={{ width: '100%', height: '140px', objectFit: 'cover', marginBottom: '8px', border: '1px solid var(--line)' }}
                  />
                )}
                <div style={{ fontFamily: 'var(--serif)', fontSize: '16px', marginBottom: '4px' }}>
                  {draft.seo?.metaTitle || `${draft.name} — Dovetail Architecture`}
                </div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '10.5px', color: 'var(--muted)' }}>
                  {draft.seo?.metaDescription || draft.lead}
                </div>
              </div>
            </>
          )}

          {/* Footer */}
          <div style={{ paddingTop: '16px', borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', gap: '10px', marginTop: 'auto' }}>
            <div>
              {!isNew && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete "${draft.name}" and delete all its media files from Cloudinary?`)) {
                      onDelete(draft.slug);
                    }
                  }}
                  style={{ ...cmsStyles.btnSecondary, color: '#c62828', borderColor: '#ef9a9a' }}
                >
                  DELETE PROJECT &amp; CLOUD MEDIA
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" onClick={onClose} style={cmsStyles.btnSecondary}>
                CANCEL
              </button>
              {isNew && prevTabKey && (
                <button type="button" onClick={() => setTab(prevTabKey)} style={cmsStyles.btnSecondary}>
                  ← BACK
                </button>
              )}
              {isNew && nextTabKey ? (
                <button
                  type="button"
                  onClick={() => {
                    if (tab === 'overview' && !draft.name.trim()) {
                      window.alert('Please enter a Project Name before continuing.');
                      return;
                    }
                    setTab(nextTabKey);
                  }}
                  style={cmsStyles.btnPrimary}
                >
                  NEXT: {TAB_LABELS[nextTabKey].toUpperCase()} →
                </button>
              ) : (
                <button type="submit" style={cmsStyles.btnPrimary}>
                  {isNew ? 'CREATE PROJECT' : 'SAVE CHANGES'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
