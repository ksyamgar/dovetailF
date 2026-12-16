import { NextResponse } from 'next/server';
import { getCloudinaryUsage } from '@/lib/cloudinary/server';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';

// Supabase Free Plan Constants
const SUPABASE_FREE_DB_BYTES = 500 * 1024 * 1024; // 500 MB Database
const SUPABASE_FREE_STORAGE_BYTES = 1024 * 1024 * 1024; // 1 GB Supabase Storage
const SUPABASE_FREE_EGRESS_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB Bandwidth

export async function GET() {
  const cloudinary = await getCloudinaryUsage();

  let supabaseStats = {
    connected: hasSupabaseAdmin,
    plan: 'Free (500 MB DB · 1 GB Storage · 5 GB Egress)',
    dbLimitBytes: SUPABASE_FREE_DB_BYTES,
    estimatedDbBytes: 0,
    storageLimitBytes: SUPABASE_FREE_STORAGE_BYTES,
    egressLimitBytes: SUPABASE_FREE_EGRESS_BYTES,
    tables: {
      projects: 0,
      blogPosts: 0,
      inquiries: 0,
      pageViews: 0,
      mediaAssets: 0,
      siteConfig: 0,
    },
  };

  let mediaAssets: Record<string, unknown>[] = [];
  let trackedCloudinaryBytes = 0;

  if (hasSupabaseAdmin && supabaseAdmin) {
    try {
      const [
        projCount,
        blogCount,
        inqCount,
        viewsCount,
        configCount,
        mediaRes,
      ] = await Promise.all([
        supabaseAdmin.from('projects').select('*', { count: 'exact', head: true }),
        supabaseAdmin.from('blog_posts').select('*', { count: 'exact', head: true }),
        supabaseAdmin.from('inquiries').select('*', { count: 'exact', head: true }),
        supabaseAdmin.from('page_views').select('*', { count: 'exact', head: true }),
        supabaseAdmin.from('site_config').select('*', { count: 'exact', head: true }),
        supabaseAdmin
          .from('media_assets')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(500),
      ]);

      mediaAssets = mediaRes.data || [];
      trackedCloudinaryBytes = mediaAssets.reduce(
        (sum, m) => sum + Number((m as Record<string, unknown>).bytes || 0),
        0
      );

      const t = {
        projects: projCount.count || 0,
        blogPosts: blogCount.count || 0,
        inquiries: inqCount.count || 0,
        pageViews: viewsCount.count || 0,
        mediaAssets: mediaAssets.length,
        siteConfig: configCount.count || 0,
      };

      // Conservative average row + JSONB footprint estimate for PostgreSQL + PostGIS indexes
      const estimatedDbBytes =
        t.projects * 28000 +
        t.blogPosts * 18000 +
        t.inquiries * 2500 +
        t.pageViews * 650 +
        t.mediaAssets * 1200 +
        t.siteConfig * 12000 +
        6 * 1024 * 1024; // ~6 MB base PostGIS & system overhead

      supabaseStats = {
        ...supabaseStats,
        tables: t,
        estimatedDbBytes,
      };
    } catch (err) {
      console.error('Storage stats error:', err);
    }
  }

  return NextResponse.json({
    cloudinary: {
      ...cloudinary,
      trackedBytes: trackedCloudinaryBytes,
      trackedObjects: mediaAssets.length,
    },
    supabase: supabaseStats,
    mediaAssets,
  });
}
