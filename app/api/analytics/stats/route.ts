import { NextResponse } from 'next/server';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';
import { AnalyticsSummary } from '@/types/project';

export async function GET() {
  if (!hasSupabaseAdmin || !supabaseAdmin) {
    const fallback: AnalyticsSummary = {
      totalViews: 0,
      uniqueVisitors: 0,
      todayViews: 0,
      topPages: [],
      dailySeries: [],
    };
    return NextResponse.json({ connected: false, stats: fallback });
  }

  try {
    const since = new Date();
    since.setDate(since.getDate() - 13);
    since.setHours(0, 0, 0, 0);

    const [{ count: totalViews }, { data: rows }] = await Promise.all([
      supabaseAdmin.from('page_views').select('*', { count: 'exact', head: true }),
      supabaseAdmin
        .from('page_views')
        .select('path, session_id, created_at')
        .gte('created_at', since.toISOString())
        .order('created_at', { ascending: true })
        .limit(10000),
    ]);

    const list = rows || [];
    const uniqueSessions = new Set(list.map((r) => r.session_id));

    const todayKey = new Date().toISOString().slice(0, 10);
    let todayViews = 0;

    const pathCounts = new Map<string, number>();
    const dayViews = new Map<string, number>();
    const dayVisitors = new Map<string, Set<string>>();

    for (let i = 0; i < 14; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      const k = d.toISOString().slice(0, 10);
      dayViews.set(k, 0);
      dayVisitors.set(k, new Set());
    }

    for (const r of list) {
      const day = String(r.created_at).slice(0, 10);
      const p = String(r.path || '/');
      if (day === todayKey) todayViews++;
      pathCounts.set(p, (pathCounts.get(p) || 0) + 1);
      if (dayViews.has(day)) {
        dayViews.set(day, (dayViews.get(day) || 0) + 1);
        dayVisitors.get(day)?.add(String(r.session_id));
      }
    }

    const topPages = Array.from(pathCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([path, views]) => ({ path, views }));

    const dailySeries = Array.from(dayViews.entries()).map(([date, views]) => ({
      date,
      views,
      visitors: dayVisitors.get(date)?.size || 0,
    }));

    const stats: AnalyticsSummary = {
      totalViews: totalViews || list.length,
      uniqueVisitors: uniqueSessions.size,
      todayViews,
      topPages,
      dailySeries,
    };

    return NextResponse.json({ connected: true, stats });
  } catch (err) {
    console.error('Analytics stats error:', err);
    return NextResponse.json({
      connected: false,
      stats: { totalViews: 0, uniqueVisitors: 0, todayViews: 0, topPages: [], dailySeries: [] },
    });
  }
}
