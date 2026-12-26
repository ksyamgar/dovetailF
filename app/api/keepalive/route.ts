import { NextResponse } from 'next/server';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';
import { getCloudinaryConfig } from '@/lib/cloudinary/server';

export const dynamic = 'force-dynamic';

/**
 * Lightweight keep-alive endpoint invoked by GitHub Actions cron every 3 days.
 * - Runs a single 1-row read on Supabase so the Free Tier project never auto-pauses (7-day inactivity rule).
 * - Calls Cloudinary's Admin /ping endpoint (0 transformation/bandwidth credits used).
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = req.headers.get('authorization');
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }
  }

  let supabaseStatus: 'ok' | 'not_configured' | 'error' = 'not_configured';
  let supabaseError: string | undefined;

  if (hasSupabaseAdmin && supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin.from('projects').select('id').limit(1);
      if (error) {
        supabaseStatus = 'error';
        supabaseError = error.message;
      } else {
        supabaseStatus = 'ok';
      }
    } catch (e: unknown) {
      supabaseStatus = 'error';
      supabaseError = e instanceof Error ? e.message : 'Supabase ping failed';
    }
  }

  let cloudinaryStatus: 'ok' | 'not_configured' | 'error' = 'not_configured';
  let cloudinaryError: string | undefined;

  const { cloudName, apiKey, apiSecret, isConfigured } = getCloudinaryConfig();
  if (isConfigured) {
    try {
      const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/ping`, {
        headers: { Authorization: `Basic ${auth}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        cloudinaryStatus = 'ok';
      } else {
        cloudinaryStatus = 'error';
        cloudinaryError = `HTTP ${res.status}`;
      }
    } catch (e: unknown) {
      cloudinaryStatus = 'error';
      cloudinaryError = e instanceof Error ? e.message : 'Cloudinary ping failed';
    }
  }

  const ok = supabaseStatus !== 'error' && cloudinaryStatus !== 'error';

  return NextResponse.json(
    {
      ok,
      timestamp: new Date().toISOString(),
      supabase: supabaseStatus,
      ...(supabaseError ? { supabaseError } : {}),
      cloudinary: cloudinaryStatus,
      ...(cloudinaryError ? { cloudinaryError } : {}),
    },
    { status: ok ? 200 : 500 }
  );
}
