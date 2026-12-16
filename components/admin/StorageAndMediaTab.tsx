'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { cmsStyles } from './AdminStyles';
import CloudinaryUploadButton from './CloudinaryUploadButton';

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
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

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

  const handleDeleteAsset = async (asset: MediaAssetRow) => {
    if (!window.confirm(`Permanently delete "${asset.public_id}" from Cloudinary and the database?`)) {
      return;
    }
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
        onNotify(`Deleted ${asset.public_id} from Cloudinary & DB`);
        await loadUsage();
      } else {
        onNotify('Failed to delete asset from Cloudinary');
      }
    } finally {
      setDeletingId(null);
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
      onNotify(`Downloaded ${filename}`);
    } catch {
      window.open(asset.secure_url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleReplaceAsset = async (oldAsset: MediaAssetRow, newUrl: string) => {
    await fetch('/api/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'delete_media_asset',
        publicId: oldAsset.public_id,
        resourceType: oldAsset.resource_type,
      }),
    });
    onNotify(`Replaced with ${newUrl.split('/').pop()}`);
    await loadUsage();
  };

  if (loading && !data) {
    return (
      <div style={cmsStyles.card}>
        <p style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
          Fetching Cloudinary &amp; Supabase Free Plan storage metrics...
        </p>
      </div>
    );
  }

  const cld = data?.cloudinary;
  const supa = data?.supabase;
  const assets = data?.mediaAssets || [];

  const cldCreditsPct = cld ? (cld.creditsUsed / (cld.creditsLimit || 25)) * 100 : 0;
  const cldStorageBytes = cld ? Math.max(cld.storageBytes, cld.trackedBytes) : 0;
  const cldStoragePct = cld ? (cldStorageBytes / (cld.storageLimitBytes || 25 * 1024 ** 3)) * 100 : 0;
  const cldBwPct = cld ? (cld.bandwidthBytes / (cld.bandwidthLimitBytes || 25 * 1024 ** 3)) * 100 : 0;
  const supaDbPct = supa ? (supa.estimatedDbBytes / supa.dbLimitBytes) * 100 : 0;

  const filteredAssets = assets.filter((a) => {
    const f = (a.folder || '').toLowerCase();
    if (folderFilter === 'projects' && !f.includes('/projects/')) return false;
    if (folderFilter === 'blog' && !f.includes('/blog')) return false;
    if (folderFilter === 'brand' && !f.includes('/brand')) return false;
    if (folderFilter === 'pdfs' && a.format !== 'pdf') return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return a.public_id.toLowerCase().includes(q) || f.includes(q);
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Free Plan Storage Quotas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        {/* Cloudinary Free Tier Card */}
        <div style={cmsStyles.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
            <div>
              <h3 style={cmsStyles.sectionTitle}>Cloudinary Free Plan Quota</h3>
              <p style={{ ...cmsStyles.sectionSub, marginBottom: '12px' }}>
                Plan: {cld?.plan || 'Free'} · 25 Monthly Credits (~25 GB Storage or Bandwidth)
              </p>
            </div>
            <button type="button" onClick={loadUsage} style={cmsStyles.btnSecondary}>REFRESH</button>
          </div>

          <ProgressBar
            pct={cldCreditsPct}
            label="MONTHLY CREDITS USED"
            sub={`${cld?.creditsUsed?.toFixed(2) || 0} / ${cld?.creditsLimit || 25} Credits`}
          />
          <ProgressBar
            pct={cldStoragePct}
            label="CLOUD MEDIA STORAGE"
            sub={`${formatBytes(cldStorageBytes)} / 25 GB`}
          />
          <ProgressBar
            pct={cldBwPct}
            label="MONTHLY BANDWIDTH"
            sub={`${formatBytes(cld?.bandwidthBytes || 0)} / 25 GB`}
          />

          <div style={{ fontFamily: 'var(--mono)', fontSize: '10.5px', color: 'var(--muted)', borderTop: '1px solid var(--line)', paddingTop: '10px' }}>
            Total Objects: {cld?.objectsCount || cld?.trackedObjects || 0} · Tracked DB Media: {formatBytes(cld?.trackedBytes || 0)}
            {cld?.error ? ` · Note: ${cld.error}` : ''}
          </div>
        </div>

        {/* Supabase Free Tier Card */}
        <div style={cmsStyles.card}>
          <h3 style={cmsStyles.sectionTitle}>Supabase Free Plan Quota</h3>
          <p style={cmsStyles.sectionSub}>
            {supa?.plan || 'Free (500 MB DB · 1 GB Storage · 5 GB Egress)'}
          </p>

          <ProgressBar
            pct={supaDbPct}
            label="ESTIMATED POSTGRES + POSTGIS DATABASE"
            sub={`${formatBytes(supa?.estimatedDbBytes || 0)} / 500 MB`}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '12px' }}>
            {[
              ['PROJECTS', supa?.tables.projects ?? 0],
              ['BLOG POSTS', supa?.tables.blogPosts ?? 0],
              ['INQUIRIES', supa?.tables.inquiries ?? 0],
              ['PAGE VIEWS', supa?.tables.pageViews ?? 0],
              ['MEDIA INDEX', supa?.tables.mediaAssets ?? 0],
              ['SITE CONFIG', supa?.tables.siteConfig ?? 0],
            ].map(([lbl, count]) => (
              <div key={String(lbl)} style={{ padding: '10px', background: '#faf9f6', border: '1px solid var(--line)' }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: 'var(--muted)' }}>{lbl}</div>
                <div style={{ fontFamily: 'var(--serif)', fontSize: '20px', marginTop: '2px' }}>{count}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cloudinary Media Library */}
      <div style={cmsStyles.card}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h3 style={cmsStyles.sectionTitle}>Cloudinary Media Library ({assets.length} files)</h3>
            <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
              Organized under <code>dovetail-architecture/</code>. Deleting an asset removes it from Cloudinary to free space.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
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

        <div style={{ marginBottom: '16px' }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Cloudinary folder or public ID..."
            style={cmsStyles.input}
          />
        </div>

        {filteredAssets.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
            No tracked Cloudinary assets found in this folder yet.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '14px' }}>
            {filteredAssets.map((asset) => {
              const isImage = asset.resource_type === 'image' && asset.format !== 'pdf';
              return (
                <div key={asset.public_id} style={{ border: '1px solid var(--line)', background: '#faf9f6', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ height: '130px', background: '#eceae4', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    {isImage ? (
                      <img src={asset.secure_url} alt={asset.public_id} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
                        {(asset.format || asset.resource_type).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div style={{ padding: '10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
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
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: '4px', marginTop: '8px', alignItems: 'center' }}>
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
