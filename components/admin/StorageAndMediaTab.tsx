'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { MediaCategory } from '@/types/project';
import { cmsStyles } from './AdminStyles';
import CloudinaryUploadButton from './CloudinaryUploadButton';
import { notify } from '@/lib/ui/notify';
import { confirmAction } from '@/lib/ui/confirm';
import InfoHint from './InfoHint';

interface MediaAssetRow {
  id: string;
  public_id: string;
  secure_url: string;
  resource_type: 'image' | 'video' | 'raw';
  format?: string;
  folder?: string;
  bytes?: number;
  width?: number;
  height?: number;
  caption?: string;
  plate_category?: MediaCategory;
  created_at?: string;
}

interface StorageUsagePayload {
  cloudinary: {
    configured: boolean;
    plan: string;
    creditsUsed: number;
    creditsLimit: number;
    storageBytes: number;
    storageLimitBytes: number;
    bandwidthBytes: number;
    bandwidthLimitBytes: number;
    objectsCount: number;
    trackedBytes: number;
    trackedObjects: number;
    error?: string;
  };
  supabase: {
    connected: boolean;
    plan: string;
    dbLimitBytes: number;
    estimatedDbBytes: number;
    storageLimitBytes: number;
    egressLimitBytes: number;
    tables: {
      projects: number;
      blogPosts: number;
      inquiries: number;
      pageViews: number;
      mediaAssets: number;
      siteConfig: number;
    };
  };
  mediaAssets: MediaAssetRow[];
}

const PLATE_CATEGORIES: { value: MediaCategory; label: string }[] = [
  { value: 'hero', label: 'Hero Image' },
  { value: 'real', label: 'Real / Built Photo' },
  { value: 'render', label: '3D Render' },
  { value: 'drawing', label: 'Architectural Drawing / Plan' },
  { value: '3d_model', label: '3D Model Snapshot' },
  { value: 'old_site', label: 'Old Site / Archive Photo' },
  { value: 'diagram', label: 'Diagram / Analysis' },
];

type MediaSortKey = 'name' | 'project' | 'category' | 'bytes' | 'format';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let val = bytes;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx >= 2 ? 2 : 1)} ${units[idx]}`;
}

function getProjectSlugFromFolder(folder?: string): string {
  if (!folder) return 'general';
  const match = folder.match(/projects\/([^/]+)/i);
  return match ? match[1] : 'general';
}

function ProgressBar({ pct, label, sub }: { pct: number; label: string; sub: string }) {
  const clamped = Math.min(100, Math.max(0, pct));
  const barColor = clamped > 90 ? '#c62828' : clamped > 70 ? '#ef6c00' : '#1a1a1a';
  return (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--mono)', fontSize: '10.5px', marginBottom: '5px' }}>
        <span>{label}</span>
        <span style={{ color: 'var(--muted)' }}>{sub} ({clamped.toFixed(1)}%)</span>
      </div>
      <div style={{ height: '8px', background: '#eceae4', width: '100%' }}>
        <div style={{ height: '100%', width: `${Math.max(clamped, 1)}%`, background: barColor, transition: 'width 0.3s ease' }} />
      </div>
    </div>
  );
}

export default function StorageAndMediaTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [data, setData] = useState<StorageUsagePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [plateCatFilter, setPlateCatFilter] = useState<string>('all');
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [sortBy, setSortBy] = useState<MediaSortKey>('bytes');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cleaningDupes, setCleaningDupes] = useState(false);

  const loadUsage = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/storage/usage');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  const assets = data?.mediaAssets || [];

  const projectSlugs = useMemo(() => {
    const set = new Set<string>();
    for (const a of assets) {
      const slug = getProjectSlugFromFolder(a.folder);
      if (slug !== 'general') set.add(slug);
    }
    return Array.from(set).sort();
  }, [assets]);

  // Detect duplicate files by matching (bytes + width + height + format)
  const { duplicateIds, extraDuplicateAssets } = useMemo(() => {
    const seen = new Map<string, MediaAssetRow>();
    const dupIds = new Set<string>();
    const extras: MediaAssetRow[] = [];

    for (const a of assets) {
      if (!a.bytes) continue;
      const sig = `${a.bytes}:${a.width || 0}x${a.height || 0}:${a.format || ''}`;
      if (seen.has(sig)) {
        dupIds.add(seen.get(sig)!.public_id);
        dupIds.add(a.public_id);
        extras.push(a);
      } else {
        seen.set(sig, a);
      }
    }
    return { duplicateIds: dupIds, extraDuplicateAssets: extras };
  }, [assets]);

  const toggleSort = (key: MediaSortKey) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir(key === 'bytes' ? 'desc' : 'asc');
    }
  };

  const filteredAssets = useMemo(() => {
    const list = assets.filter((a) => {
      const f = (a.folder || '').toLowerCase();
      if (folderFilter === 'projects' && !f.includes('/projects/')) return false;
      if (folderFilter === 'blog' && !f.includes('/blog')) return false;
      if (folderFilter === 'brand' && !f.includes('/brand')) return false;
      if (folderFilter === 'pdfs' && a.format !== 'pdf') return false;
      if (projectFilter !== 'all' && getProjectSlugFromFolder(a.folder) !== projectFilter) return false;
      if (plateCatFilter !== 'all' && (a.plate_category || 'real') !== plateCatFilter) return false;
      if (duplicatesOnly && !duplicateIds.has(a.public_id)) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.public_id.toLowerCase().includes(q) ||
          f.includes(q) ||
          (a.caption || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortBy === 'bytes') return ((a.bytes || 0) - (b.bytes || 0)) * dir;
      if (sortBy === 'project') {
        return getProjectSlugFromFolder(a.folder).localeCompare(getProjectSlugFromFolder(b.folder)) * dir;
      }
      if (sortBy === 'category') {
        return (a.plate_category || 'real').localeCompare(b.plate_category || 'real') * dir;
      }
      if (sortBy === 'format') {
        return (a.format || a.resource_type).localeCompare(b.format || b.resource_type) * dir;
      }
      const aName = a.public_id.split('/').pop() || '';
      const bName = b.public_id.split('/').pop() || '';
      return aName.localeCompare(bName) * dir;
    });
  }, [assets, folderFilter, projectFilter, plateCatFilter, duplicatesOnly, duplicateIds, search, sortBy, sortDir]);

  const handleDeleteAsset = async (asset: MediaAssetRow) => {
    const confirmed = await confirmAction({
      title: 'Delete Cloudinary Asset',
      message: `Permanently delete "${asset.public_id}" from Cloudinary storage and the database?`,
      confirmLabel: 'PERMANENTLY DELETE',
      tone: 'danger',
    });
    if (!confirmed) return;
    setDeletingId(asset.public_id);
    try {
      const res = await fetch('/api/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_media_asset',
          publicId: asset.public_id,
          resourceType: asset.resource_type,
        }),
      });
      if (res.ok) {
        notify.warn(`Deleted "${asset.public_id.split('/').pop()}" from Cloudinary & DB.`);
        await loadUsage();
      } else {
        notify.error('Failed to delete asset from Cloudinary');
      }
    } catch {
      notify.error('Network error while deleting Cloudinary asset');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCleanDuplicates = async () => {
    if (extraDuplicateAssets.length === 0) return;
    const confirmed = await confirmAction({
      title: 'Clean Duplicate Media',
      message: `Delete ${extraDuplicateAssets.length} duplicate Cloudinary file(s) (keeping 1 copy of each)?`,
      confirmLabel: 'DELETE DUPLICATES',
      tone: 'danger',
    });
    if (!confirmed) return;
    setCleaningDupes(true);
    let deleted = 0;
    try {
      for (const dup of extraDuplicateAssets) {
        const res = await fetch('/api/cms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'delete_media_asset',
            publicId: dup.public_id,
            resourceType: dup.resource_type,
          }),
        });
        if (res.ok) deleted++;
      }
      notify.warn(`Cleaned ${deleted} duplicate file(s) from Cloudinary.`);
      await loadUsage();
    } catch {
      notify.error('Error occurred while cleaning duplicate files.');
    } finally {
      setCleaningDupes(false);
    }
  };

  const handleUpdateMetadata = async (
    asset: MediaAssetRow,
    updates: { caption?: string; plateCategory?: MediaCategory }
  ) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            mediaAssets: prev.mediaAssets.map((m) =>
              m.public_id === asset.public_id
                ? {
                    ...m,
                    ...(updates.caption !== undefined ? { caption: updates.caption } : {}),
                    ...(updates.plateCategory !== undefined ? { plate_category: updates.plateCategory } : {}),
                  }
                : m
            ),
          }
        : prev
    );

    try {
      const res = await fetch('/api/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_media_metadata',
          publicId: asset.public_id,
          secureUrl: asset.secure_url,
          ...updates,
        }),
      });
      if (res.ok) {
        notify.success('Media metadata saved & synced');
      } else {
        notify.error('Failed to save media metadata');
      }
    } catch {
      notify.error('Failed to sync media metadata');
    }
  };

  const handleDownloadAsset = async (asset: MediaAssetRow) => {
    const filename = `${asset.public_id.split('/').pop() || 'asset'}.${asset.format || 'webp'}`;
    try {
      const res = await fetch(asset.secure_url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
      notify.success(`Downloaded ${filename}`);
    } catch {
      window.open(asset.secure_url, '_blank', 'noopener,noreferrer');
      notify.info(`Opened ${filename} in a new tab`);
    }
  };

  const handleReplaceAsset = async (oldAsset: MediaAssetRow, newUrl: string) => {
    try {
      const res = await fetch('/api/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_media_asset',
          publicId: oldAsset.public_id,
          resourceType: oldAsset.resource_type,
        }),
      });
      if (res.ok) {
        notify.warn(`Replaced & removed old asset "${oldAsset.public_id.split('/').pop()}"`);
      } else {
        notify.error('New asset uploaded, but failed to delete old Cloudinary asset');
      }
      await loadUsage();
    } catch {
      notify.error('Error replacing Cloudinary asset');
    }
  };

  if (loading && !data) {
    return (
      <div style={cmsStyles.card}>
        <p style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
          Loading website media storage &amp; database usage metrics...
        </p>
      </div>
    );
  }

  const cld = data?.cloudinary;
  const supa = data?.supabase;

  const cldCreditsPct = cld ? (cld.creditsUsed / (cld.creditsLimit || 25)) * 100 : 0;
  const cldStorageBytes = cld ? Math.max(cld.storageBytes, cld.trackedBytes) : 0;
  const cldStoragePct = cld ? (cldStorageBytes / (cld.storageLimitBytes || 25 * 1024 ** 3)) * 100 : 0;
  const cldBwPct = cld ? (cld.bandwidthBytes / (cld.bandwidthLimitBytes || 25 * 1024 ** 3)) * 100 : 0;
  const supaDbPct = supa ? (supa.estimatedDbBytes / supa.dbLimitBytes) * 100 : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Storage & Database Quotas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        <div style={cmsStyles.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
            <div>
              <h3 style={cmsStyles.sectionTitle}>
                Media Hosting &amp; Monthly Bandwidth
                <InfoHint
                  title="Photos, Videos & PDF Storage"
                  summary="Measures disk space used by uploaded photos, drawings, videos, and PDFs plus monthly visitor delivery traffic (25 Credits ≈ 25 GB Free Limit)."
                  howToUse="Click 'CLEAN DUPLICATES' or delete unused large files in the library below if usage approaches 80%. Monthly delivery resets every 30 days."
                />
              </h3>
              <p style={{ ...cmsStyles.sectionSub, marginBottom: '12px' }}>
                Plan: {cld?.plan || 'Free'} · 25 Monthly Units (~25 GB Storage or Visitor Traffic)
              </p>
            </div>
            <button type="button" onClick={loadUsage} style={cmsStyles.btnSecondary}>REFRESH</button>
          </div>

          <ProgressBar
            pct={cldCreditsPct}
            label="MONTHLY ALLOWANCE USED"
            sub={`${cld?.creditsUsed?.toFixed(2) || 0} / ${cld?.creditsLimit || 25} Units`}
          />
          <ProgressBar
            pct={cldStoragePct}
            label="UPLOADED MEDIA STORAGE"
            sub={`${formatBytes(cldStorageBytes)} / 25 GB`}
          />
          <ProgressBar
            pct={cldBwPct}
            label="MONTHLY VISITOR DELIVERY"
            sub={`${formatBytes(cld?.bandwidthBytes || 0)} / 25 GB`}
          />

          <div style={{ fontFamily: 'var(--mono)', fontSize: '10.5px', color: 'var(--muted)', borderTop: '1px solid var(--line)', paddingTop: '10px' }}>
            Total Hosted Files: {cld?.objectsCount || cld?.trackedObjects || 0} · Indexed Media: {formatBytes(cld?.trackedBytes || 0)}
            {cld?.error ? ` · Note: ${cld.error}` : ''}
          </div>
        </div>

        <div style={cmsStyles.card}>
          <h3 style={cmsStyles.sectionTitle}>
            Website Database &amp; Records Limit
            <InfoHint
              title="Text, Portfolio & Analytics Storage"
              summary="Measures how much database space is used by your projects, journal essays, visitor counts, and client messages (500 MB Free Limit)."
              howToUse="Text records use very little space. Use 'Export JSON Backup' in Settings before making major bulk changes."
              align="right"
            />
          </h3>
          <p style={cmsStyles.sectionSub}>
            Free Plan · 500 MB Database Records · 1 GB File Backup · 5 GB Monthly Traffic
          </p>

          <ProgressBar
            pct={supaDbPct}
            label="PORTFOLIO, JOURNAL, INQUIRIES & ANALYTICS SIZE"
            sub={`${formatBytes(supa?.estimatedDbBytes || 0)} / 500 MB`}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '12px' }}>
            {[
              ['PROJECTS', supa?.tables.projects ?? 0],
              ['BLOG POSTS', supa?.tables.blogPosts ?? 0],
              ['INQUIRIES', supa?.tables.inquiries ?? 0],
              ['PAGE VIEWS', supa?.tables.pageViews ?? 0],
              ['MEDIA INDEX', supa?.tables.mediaAssets ?? 0],
              ['SITE SETTINGS', supa?.tables.siteConfig ?? 0],
            ].map(([lbl, count]) => (
              <div key={String(lbl)} style={{ padding: '10px', background: '#faf9f6', border: '1px solid var(--line)' }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: 'var(--muted)' }}>{lbl}</div>
                <div style={{ fontFamily: 'var(--serif)', fontSize: '20px', marginTop: '2px' }}>{count}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Media & Plate Library */}
      <div style={cmsStyles.card}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h3 style={cmsStyles.sectionTitle}>
              Studio Media &amp; Plate Library ({filteredAssets.length} / {assets.length} files)
              <InfoHint
                title="Managing Photos, Drawings & PDFs"
                summary="Every photo, render, architectural drawing, video, and PDF uploaded across your website appears here."
                howToUse="Click any caption to rename (auto-saves when you click outside), filter duplicates, or use DEL to remove unused files and free up hosting space."
              />
            </h3>
            <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
              Edit plate categories &amp; captions, sort columns, detect duplicates, and delete unused files to save space.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', border: '1px solid var(--line)' }}>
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
            </div>
            {(['all', 'projects', 'blog', 'brand', 'pdfs'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolderFilter(f)}
                style={folderFilter === f ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Filters + Duplicate Cleaner */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px', alignItems: 'center' }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename, folder, or caption..."
            style={{ ...cmsStyles.input, flex: '1 1 220px' }}
          />
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            style={{ ...cmsStyles.input, width: '185px' }}
          >
            <option value="all">All Projects</option>
            {projectSlugs.map((slug) => (
              <option key={slug} value={slug}>
                {slug}
              </option>
            ))}
          </select>
          <select
            value={plateCatFilter}
            onChange={(e) => setPlateCatFilter(e.target.value)}
            style={{ ...cmsStyles.input, width: '210px' }}
          >
            <option value="all">All Plate Categories</option>
            {PLATE_CATEGORIES.map((pc) => (
              <option key={pc.value} value={pc.value}>
                {pc.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setDuplicatesOnly((v) => !v)}
            style={duplicatesOnly ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}
          >
            DUPLICATES ({duplicateIds.size})
          </button>
          {extraDuplicateAssets.length > 0 && (
            <button
              type="button"
              disabled={cleaningDupes}
              onClick={handleCleanDuplicates}
              style={{ ...cmsStyles.btnPrimary, background: '#c62828', border: '1px solid #c62828' }}
            >
              {cleaningDupes ? 'CLEANING...' : `CLEAN ${extraDuplicateAssets.length} DUPLICATES`}
            </button>
          )}
        </div>

        {filteredAssets.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
            No tracked Cloudinary assets match the current filters.
          </div>
        ) : viewMode === 'table' ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--mono)', fontSize: '11px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--line)', textAlign: 'left', color: 'var(--muted)', fontSize: '9.5px', letterSpacing: '0.1em' }}>
                  <th style={{ padding: '10px 6px' }}>THUMB</th>
                  {(
                    [
                      ['name', 'FILE / CAPTION'],
                      ['project', 'PROJECT'],
                      ['category', 'PLATE CATEGORY'],
                      ['format', 'FORMAT'],
                      ['bytes', 'SIZE'],
                    ] as [MediaSortKey, string][]
                  ).map(([colKey, colLabel]) => (
                    <th
                      key={colKey}
                      onClick={() => toggleSort(colKey)}
                      style={{ padding: '10px 6px', cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }}
                    >
                      {colLabel} {sortBy === colKey ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
                    </th>
                  ))}
                  <th style={{ padding: '10px 6px', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssets.map((asset) => {
                  const isImage = asset.resource_type === 'image' && asset.format !== 'pdf';
                  const projSlug = getProjectSlugFromFolder(asset.folder);
                  const isDup = duplicateIds.has(asset.public_id);

                  return (
                    <tr key={asset.public_id} style={{ borderBottom: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px' }}>
                        {isImage ? (
                          <img
                            src={asset.secure_url}
                            alt={asset.public_id}
                            loading="lazy"
                            style={{ width: '56px', height: '40px', objectFit: 'cover', border: '1px solid var(--line)', display: 'block' }}
                          />
                        ) : (
                          <div style={{ width: '56px', height: '40px', border: '1px solid var(--line)', background: '#eceae4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px' }}>
                            {(asset.format || asset.resource_type).toUpperCase()}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '8px 6px', minWidth: '210px' }}>
                        <div style={{ fontWeight: 600, fontSize: '10.5px', marginBottom: '4px' }}>
                          {asset.public_id.split('/').pop()}
                          {isDup && (
                            <span style={{ marginLeft: '6px', padding: '1px 5px', background: '#fff3e0', color: '#e65100', fontSize: '8.5px', border: '1px solid #ffe0b2' }}>
                              DUP
                            </span>
                          )}
                        </div>
                        <input
                          defaultValue={asset.caption || ''}
                          onBlur={(e) => {
                            if (e.target.value !== (asset.caption || '')) {
                              handleUpdateMetadata(asset, { caption: e.target.value });
                            }
                          }}
                          placeholder="Add caption (saves on blur)..."
                          style={{ ...cmsStyles.input, padding: '4px 8px', fontSize: '10px' }}
                        />
                      </td>
                      <td style={{ padding: '8px 6px', color: 'var(--muted)' }}>{projSlug}</td>
                      <td style={{ padding: '8px 6px' }}>
                        <select
                          value={asset.plate_category || 'real'}
                          onChange={(e) =>
                            handleUpdateMetadata(asset, { plateCategory: e.target.value as MediaCategory })
                          }
                          style={{ ...cmsStyles.input, padding: '5px 8px', fontSize: '10px', width: '175px' }}
                        >
                          {PLATE_CATEGORIES.map((pc) => (
                            <option key={pc.value} value={pc.value}>
                              {pc.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ padding: '8px 6px', color: 'var(--muted)', fontSize: '10px' }}>
                        {(asset.format || asset.resource_type).toUpperCase()}
                        {asset.width && asset.height ? ` (${asset.width}×${asset.height})` : ''}
                      </td>
                      <td style={{ padding: '8px 6px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {formatBytes(asset.bytes || 0)}
                      </td>
                      <td style={{ padding: '8px 6px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(asset.secure_url);
                              onNotify('Image URL copied to clipboard');
                            }}
                            style={{ ...cmsStyles.btnSecondary, padding: '4px 6px', fontSize: '8.5px' }}
                          >
                            COPY
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadAsset(asset)}
                            style={{ ...cmsStyles.btnSecondary, padding: '4px 6px', fontSize: '8.5px' }}
                          >
                            ↓
                          </button>
                          <CloudinaryUploadButton
                            label="REPLACE"
                            compact
                            accept={asset.format === 'pdf' ? 'application/pdf' : 'image/*,video/*'}
                            folder={asset.folder || 'dovetail-architecture/uploads'}
                            resourceType={asset.resource_type}
                            onUploaded={(newUrl) => handleReplaceAsset(asset, newUrl)}
                          />
                          <button
                            type="button"
                            disabled={deletingId === asset.public_id}
                            onClick={() => handleDeleteAsset(asset)}
                            style={{ ...cmsStyles.btnSecondary, padding: '4px 6px', fontSize: '8.5px', color: '#c62828', border: '1px solid #ef9a9a' }}
                          >
                            {deletingId === asset.public_id ? '...' : 'DEL'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '14px' }}>
            {filteredAssets.map((asset) => {
              const isImage = asset.resource_type === 'image' && asset.format !== 'pdf';
              return (
                <div key={asset.public_id} style={{ border: '1px solid var(--line)', background: '#faf9f6', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ height: '130px', background: '#eceae4', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    {isImage ? (
                      <img src={asset.secure_url} alt={asset.public_id} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
                        {(asset.format || asset.resource_type).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div style={{ padding: '10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {asset.folder || 'dovetail-architecture'}
                    </div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '10.5px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {asset.public_id.split('/').pop()}
                    </div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)' }}>
                      {formatBytes(asset.bytes || 0)}
                      {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ''}
                    </div>
                    <select
                      value={asset.plate_category || 'real'}
                      onChange={(e) =>
                        handleUpdateMetadata(asset, { plateCategory: e.target.value as MediaCategory })
                      }
                      style={{ ...cmsStyles.input, padding: '4px 6px', fontSize: '9.5px' }}
                    >
                      {PLATE_CATEGORIES.map((pc) => (
                        <option key={pc.value} value={pc.value}>{pc.label}</option>
                      ))}
                    </select>
                    <input
                      defaultValue={asset.caption || ''}
                      onBlur={(e) => {
                        if (e.target.value !== (asset.caption || '')) {
                          handleUpdateMetadata(asset, { caption: e.target.value });
                        }
                      }}
                      placeholder="Add caption..."
                      style={{ ...cmsStyles.input, padding: '4px 6px', fontSize: '9.5px' }}
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: '4px', marginTop: 'auto', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(asset.secure_url);
                          onNotify('Image URL copied to clipboard');
                        }}
                        style={{ ...cmsStyles.btnSecondary, padding: '4px 6px', fontSize: '8.5px', letterSpacing: '0.06em' }}
                      >
                        COPY
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadAsset(asset)}
                        title="Download"
                        style={{ ...cmsStyles.btnSecondary, padding: '4px 6px', fontSize: '8.5px' }}
                      >
                        ↓
                      </button>
                      <CloudinaryUploadButton
                        label="REPLACE"
                        compact
                        accept={asset.format === 'pdf' ? 'application/pdf' : 'image/*,video/*'}
                        folder={asset.folder || 'dovetail-architecture/uploads'}
                        resourceType={asset.resource_type}
                        onUploaded={(newUrl) => handleReplaceAsset(asset, newUrl)}
                      />
                      <button
                        type="button"
                        disabled={deletingId === asset.public_id}
                        onClick={() => handleDeleteAsset(asset)}
                        style={{ ...cmsStyles.btnSecondary, padding: '4px 6px', fontSize: '8.5px', letterSpacing: '0.06em', color: '#c62828', border: '1px solid #ef9a9a' }}
                      >
                        {deletingId === asset.public_id ? '...' : 'DEL'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
