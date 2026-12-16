'use client';

import React, { useEffect, useState } from 'react';
import {
  Project,
  BlogPost,
  InquirySubmission,
  SiteSettings,
  AnalyticsSummary,
} from '@/types/project';
import { cmsStyles } from './AdminStyles';
import { confirmAction } from '@/lib/ui/confirm';

interface Props {
  projects: Project[];
  blogPosts: BlogPost[];
  inquiries: InquirySubmission[];
  settings: SiteSettings;
  supabaseConnected: boolean;
  mediaCount: number;
  onEditProject: (p: Project) => void;
  onNavigateTab: (tab: 'projects' | 'blog' | 'pages' | 'visualization' | 'inquiries' | 'settings' | 'storage' | 'social') => void;
  onSeedDatabase: () => Promise<void>;
  onMigrateCloudinary: (cleanLocal: boolean) => Promise<void>;
  migrating: boolean;
  migrationSummary: string | null;
}

export default function DashboardTab({
  projects,
  blogPosts,
  inquiries,
  settings,
  supabaseConnected,
  mediaCount,
  onEditProject,
  onNavigateTab,
  onSeedDatabase,
  onMigrateCloudinary,
  migrating,
  migrationSummary,
}: Props) {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [cloudStatus, setCloudStatus] = useState<{
    cloudinaryConfigured: boolean;
    localAssetCount: number;
    cloudinaryAssetCount: number;
    localDiskFilesCount?: number;
  } | null>(null);
  const [quota, setQuota] = useState<{
    cldCredits: number;
    cldCreditsLimit: number;
    cldBytes: number;
    supaBytes: number;
    supaLimitBytes: number;
    aiConfigured: boolean;
    aiTodayRequests: number;
    aiDailyLimit: number;
    aiRpmLimit: number;
    aiCachedCount: number;
    aiTotalTokens: number;
  } | null>(null);

  useEffect(() => {
    fetch('/api/analytics/stats')
      .then((r) => r.json())
      .then((d) => {
        if (d?.stats) setAnalytics(d.stats);
      })
      .catch(() => {});

    fetch('/api/cloudinary/migrate')
      .then((r) => r.json())
      .then((d) => setCloudStatus(d))
      .catch(() => {});

    Promise.all([
      fetch('/api/storage/usage').then((r) => r.json()).catch(() => null),
      fetch('/api/ai/seo').then((r) => r.json()).catch(() => null),
    ]).then(([d, ai]) => {
      if (d?.cloudinary && d?.supabase) {
        setQuota({
          cldCredits: d.cloudinary.creditsUsed || 0,
          cldCreditsLimit: d.cloudinary.creditsLimit || 25,
          cldBytes: Math.max(d.cloudinary.storageBytes || 0, d.cloudinary.trackedBytes || 0),
          supaBytes: d.supabase.estimatedDbBytes || 0,
          supaLimitBytes: d.supabase.dbLimitBytes || 500 * 1024 * 1024,
          aiConfigured: Boolean(ai?.configured),
          aiTodayRequests: Number(ai?.todayRequests || 0),
          aiDailyLimit: Number(ai?.dailyLimit || 50),
          aiRpmLimit: Number(ai?.rpmLimit || 20),
          aiCachedCount: Number(ai?.cachedCount || 0),
          aiTotalTokens: Number(ai?.totalTokens || 0),
        });
      }
    });
  }, [projects]);

  const unreadInquiries = inquiries.filter((i) => i.status === 'unread').length;
  const publishedProjects = projects.filter(
    (p) => (p.publishStatus || (p.published === false ? 'draft' : 'published')) === 'published'
  ).length;

  const [bulkSeoBusy, setBulkSeoBusy] = useState(false);
  const [bulkSeoMsg, setBulkSeoMsg] = useState<string | null>(null);
  const [showPipeline, setShowPipeline] = useState(false);

  const handleBulkAutoSeo = async () => {
    setBulkSeoBusy(true);
    setBulkSeoMsg(null);
    try {
      const res = await fetch('/api/ai/seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'bulk_missing' }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Bulk SEO failed');
      setBulkSeoMsg(`Auto-SEO completed for ${json.updatedCount} projects (${json.skippedCount} skipped, ${json.tokensUsed} tokens).`);
    } catch (e: unknown) {
      setBulkSeoMsg(e instanceof Error ? e.message : 'Bulk SEO failed');
    } finally {
      setBulkSeoBusy(false);
    }
  };

  const audits: {
    id: string;
    severity: 'high' | 'med' | 'ok';
    title: string;
    detail: string;
    actionLabel?: string;
    onAction?: () => void;
    secondaryActionLabel?: string;
    onSecondaryAction?: () => void;
  }[] = [];

  const localProjects = projects.filter((p) => p.heroImage && !p.heroImage.includes('res.cloudinary.com'));
  if (localProjects.length > 0 || (cloudStatus?.localDiskFilesCount || 0) > 0) {
    audits.push({
      id: 'audit-cloudinary',
      severity: localProjects.length > 0 ? 'high' : 'ok',
      title: `${localProjects.length} projects & ${cloudStatus?.localDiskFilesCount ?? 0} local files in /public/projects`,
      detail:
        localProjects.length > 0
          ? 'Migrate all local assets into structured Cloudinary folders, link URLs in Supabase, and clean local disk files.'
          : 'All projects are already on Cloudinary CDN. You can optionally clean the remaining local files.',
      actionLabel: migrating ? 'MIGRATING...' : 'MIGRATE & CLEAN LOCAL',
      onAction: () => onMigrateCloudinary(true),
    });
  }

  const missingSeoProjects = projects.filter((p) => !p.seo?.metaDescription);
  if (missingSeoProjects.length > 0) {
    audits.push({
      id: 'audit-seo',
      severity: 'med',
      title: `${missingSeoProjects.length} projects missing custom SEO meta descriptions`,
      detail: bulkSeoMsg || `First affected: ${missingSeoProjects[0].name}`,
      actionLabel: bulkSeoBusy ? 'GENERATING ALL...' : '✨ AUTO-SEO ALL REMAINING',
      onAction: handleBulkAutoSeo,
      secondaryActionLabel: 'EDIT FIRST',
      onSecondaryAction: () => onEditProject(missingSeoProjects[0]),
    });
  }

  if (unreadInquiries > 0) {
    audits.push({
      id: 'audit-inq',
      severity: 'high',
      title: `${unreadInquiries} unread client inquiries awaiting response`,
      detail: 'Review incoming briefs in Messages & Inquiries.',
      actionLabel: 'OPEN INBOX',
      onAction: () => onNavigateTab('inquiries'),
    });
  }

  if (!settings.seoDefaultDescription) {
    audits.push({
      id: 'audit-site-seo',
      severity: 'med',
      title: 'Global fallback SEO description is empty',
      detail: 'Set default OpenGraph title & description in Settings.',
      actionLabel: 'OPEN SETTINGS',
      onAction: () => onNavigateTab('settings'),
    });
  }

  if (audits.length === 0) {
    audits.push({
      id: 'audit-ok',
      severity: 'ok',
      title: 'All core SEO, Cloudinary CDN, and inquiry checks look healthy',
      detail: 'Your site metadata, Cloudinary links, and inbox are up to date.',
    });
  }

  const severityRank: Record<'high' | 'med' | 'ok', number> = { high: 0, med: 1, ok: 2 };
  audits.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  const maxDaily = Math.max(...(analytics?.dailySeries || []).map((d) => d.views), 1);
  const cldMb = quota ? (quota.cldBytes / (1024 * 1024)).toFixed(1) : '0.0';
  const supaMb = quota ? (quota.supaBytes / (1024 * 1024)).toFixed(1) : '0.0';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '14px' }}>
        {[
          ['UNIQUE VISITORS', analytics ? analytics.uniqueVisitors.toLocaleString() : '—'],
          ['TOTAL PAGE VIEWS', analytics ? analytics.totalViews.toLocaleString() : '—'],
          ['TODAY VIEWS', analytics ? analytics.todayViews.toLocaleString() : '—'],
          ['PUBLISHED PROJECTS', `${publishedProjects} / ${projects.length}`],
          ['JOURNAL POSTS', `${blogPosts.length}`],
          ['UNREAD INQUIRIES', `${unreadInquiries}`],
          ['CLOUDINARY ASSETS', `${cloudStatus?.cloudinaryAssetCount ?? mediaCount}`],
        ].map(([label, val]) => (
          <div key={label} style={{ ...cmsStyles.card, padding: '18px' }}>
            <div style={{ ...cmsStyles.label, marginBottom: '6px' }}>{label}</div>
            <div style={{ fontFamily: 'var(--serif)', fontSize: '28px', lineHeight: 1.1 }}>{val}</div>
          </div>
        ))}
      </div>

      {/* SEO & Organic Reach Impact Card */}
      <div style={cmsStyles.card}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <h3 style={cmsStyles.sectionTitle}>SEO &amp; Organic Viewer Reach</h3>
            <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
              JSON-LD Schema (ArchitectureFirm + CreativeWork) active ·{' '}
              {projects.filter((p) => p.seo?.metaDescription).length}/{projects.length} projects have custom search descriptions.
            </p>
          </div>
          <button type="button" onClick={() => onNavigateTab('social')} style={cmsStyles.btnPrimary}>
            OPEN SOCIAL &amp; SEO STUDIO →
          </button>
        </div>
      </div>

      {/* Free Plan Storage Quota Strip */}
      <div style={cmsStyles.card}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h3 style={cmsStyles.sectionTitle}>Free Plan Storage &amp; Quota Limits</h3>
            <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
              Live usage across Cloudinary (25 Credits / 25 GB Free) and Supabase (500 MB DB Free).
            </p>
          </div>
          <button type="button" onClick={() => onNavigateTab('storage')} style={cmsStyles.btnSecondary}>
            OPEN MEDIA LIBRARY &amp; QUOTAS →
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          <div style={{ padding: '14px', background: '#faf9f6', border: '1px solid var(--line)' }}>
            <div style={{ ...cmsStyles.label, marginBottom: '4px' }}>CLOUDINARY FREE TIER</div>
            <div style={{ fontFamily: 'var(--serif)', fontSize: '22px' }}>
              {quota ? `${quota.cldCredits.toFixed(2)} / ${quota.cldCreditsLimit} Credits` : 'Loading...'}
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '4px' }}>
              Storage Used: {cldMb} MB / 25,600 MB (25 GB)
            </div>
          </div>

          <div style={{ padding: '14px', background: '#faf9f6', border: '1px solid var(--line)' }}>
            <div style={{ ...cmsStyles.label, marginBottom: '4px' }}>SUPABASE FREE TIER</div>
            <div style={{ fontFamily: 'var(--serif)', fontSize: '22px' }}>
              {quota ? `${supaMb} / 500 MB DB` : 'Loading...'}
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '4px' }}>
              500 MB DB · 1 GB File Storage · 5 GB Egress/mo
            </div>
          </div>

          <div style={{ padding: '14px', background: '#faf9f6', border: '1px solid var(--line)' }}>
            <div style={{ ...cmsStyles.label, marginBottom: '4px' }}>OPENROUTER AI FREE TIER</div>
            <div style={{ fontFamily: 'var(--serif)', fontSize: '22px' }}>
              {quota ? `${quota.aiTodayRequests} / ${quota.aiDailyLimit} req today` : 'Loading...'}
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '4px' }}>
              {quota ? `${quota.aiRpmLimit} req/min · ${quota.aiCachedCount} cached (${quota.aiTotalTokens.toLocaleString()} tokens)` : '50 req/day · 20 req/min'}
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Chart + Top Pages */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        <div style={cmsStyles.card}>
          <h3 style={cmsStyles.sectionTitle}>14-Day Traffic Overview</h3>
          <p style={cmsStyles.sectionSub}>Live page views tracked across all routes from footer analytics.</p>
          {analytics && analytics.dailySeries.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '160px', paddingTop: '12px', borderBottom: '1px solid var(--line)' }}>
              {analytics.dailySeries.map((d) => (
                <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }} title={`${d.date}: ${d.views} views (${d.visitors} visitors)`}>
                  <div style={{ width: '100%', background: '#1a1a1a', height: `${Math.max(4, Math.round((d.views / maxDaily) * 130))}px` }} />
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '8.5px', color: 'var(--muted)', marginTop: '4px' }}>
                    {d.date.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '40px 0', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
              Traffic data will populate as visitors browse the live site (requires `page_views` table in Supabase).
            </div>
          )}
        </div>

        <div style={cmsStyles.card}>
          <h3 style={cmsStyles.sectionTitle}>Most Visited Pages</h3>
          <p style={cmsStyles.sectionSub}>Top routes ranked by cumulative page views.</p>
          {analytics && analytics.topPages.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {analytics.topPages.map((tp) => (
                <div key={tp.path} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--line)', fontFamily: 'var(--mono)', fontSize: '11px' }}>
                  <span>{tp.path}</span>
                  <span style={{ fontWeight: 600 }}>{tp.views} views</span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '40px 0', fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
              No page view records yet.
            </div>
          )}
        </div>
      </div>

      {/* Cloud Sync & Cloudinary Asset Migration (Collapsible) */}
      <div style={cmsStyles.card}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <h3 style={cmsStyles.sectionTitle}>Cloud Database &amp; Cloudinary Asset Pipeline</h3>
            <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
              Supabase: {supabaseConnected ? 'CONNECTED' : 'NOT CONNECTED'} · Cloudinary:{' '}
              {cloudStatus?.cloudinaryConfigured ? 'CONFIGURED' : 'CHECK .env.local'} · Local Disk Files:{' '}
              {cloudStatus?.localDiskFilesCount ?? '—'} · Cloudinary Refs: {cloudStatus?.cloudinaryAssetCount ?? '—'}
            </p>
          </div>
          <button type="button" onClick={() => setShowPipeline((v) => !v)} style={cmsStyles.btnSecondary}>
            {showPipeline ? 'HIDE PIPELINE TOOLS ▲' : 'OPEN PIPELINE TOOLS ▼'}
          </button>
        </div>

        {showPipeline && (
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <button type="button" onClick={onSeedDatabase} style={cmsStyles.btnSecondary}>
                SYNC / SEED PROJECTS TO SUPABASE
              </button>
              <button type="button" disabled={migrating} onClick={() => onMigrateCloudinary(false)} style={cmsStyles.btnSecondary}>
                {migrating ? 'UPLOADING...' : 'UPLOAD TO CLOUDINARY & LINK DB (KEEP LOCAL)'}
              </button>
              <button
                type="button"
                disabled={migrating}
                onClick={async () => {
                  const confirmed = await confirmAction({
                    title: 'Migrate & Clean Local Folder',
                    message: 'Upload all local /public/projects files to Cloudinary, link them in Supabase, and delete the migrated local files to keep the repo clean?',
                    confirmLabel: 'MIGRATE & CLEAN',
                    tone: 'warn',
                  });
                  if (confirmed) {
                    onMigrateCloudinary(true);
                  }
                }}
                style={cmsStyles.btnPrimary}
              >
                {migrating ? 'MIGRATING & CLEANING...' : 'MIGRATE TO CLOUDINARY, LINK DB & CLEAN LOCAL FOLDER'}
              </button>
            </div>

            {migrationSummary && (
              <div style={{ marginTop: '14px', padding: '12px', background: '#faf9f6', border: '1px solid var(--line)', fontFamily: 'var(--mono)', fontSize: '11px' }}>
                {migrationSummary}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Website Health & Improvement Analyzer */}
      <div style={cmsStyles.card}>
        <h3 style={cmsStyles.sectionTitle}>Site Health &amp; Improvement Recommendations</h3>
        <p style={cmsStyles.sectionSub}>Actionable SEO, media CDN, and content completeness audit.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {audits.map((a) => (
            <div
              key={a.id}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                background: '#faf9f6',
                border: '1px solid var(--line)',
                borderLeft:
                  a.severity === 'high'
                    ? '3px solid #c62828'
                    : a.severity === 'med'
                    ? '3px solid #ef6c00'
                    : '3px solid #2e7d32',
              }}
            >
              <div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '11.5px', fontWeight: 600 }}>{a.title}</div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '10.5px', color: 'var(--muted)', marginTop: '2px' }}>
                  {a.detail}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {a.secondaryActionLabel && a.onSecondaryAction && (
                  <button type="button" onClick={a.onSecondaryAction} style={cmsStyles.btnSecondary}>
                    {a.secondaryActionLabel} →
                  </button>
                )}
                {a.actionLabel && a.onAction && (
                  <button
                    type="button"
                    disabled={bulkSeoBusy && a.id === 'audit-seo'}
                    onClick={a.onAction}
                    style={{
                      ...cmsStyles.btnPrimary,
                      background:
                        a.severity === 'high'
                          ? 'linear-gradient(135deg, #c62828, #e53935)'
                          : a.severity === 'med'
                          ? 'linear-gradient(135deg, #ef6c00, #fb8c00)'
                          : 'linear-gradient(135deg, #2e7d32, #43a047)',
                      borderColor:
                        a.severity === 'high'
                          ? '#c62828'
                          : a.severity === 'med'
                          ? '#ef6c00'
                          : '#2e7d32',
                      color: '#fff',
                    }}
                  >
                    {a.actionLabel}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
