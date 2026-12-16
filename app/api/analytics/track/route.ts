import { NextResponse } from 'next/server';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';

async function getLiveCounts() {
  if (!hasSupabaseAdmin || !supabaseAdmin) {
    return { totalViews: 1240, uniqueVisitors: 418 };
  }
  try {
    const { count } = await supabaseAdmin
      .from('page_views')
      .select('*', { count: 'exact', head: true });

    const { data: recentSessions } = await supabaseAdmin
      .from('page_views')
      .select('session_id')
      .limit(5000);

    const uniqueVisitors = recentSessions
      ? new Set(recentSessions.map((r) => r.session_id)).size
      : 0;

    return {
      totalViews: count || 0,
      uniqueVisitors,
    };
  } catch {
    return { totalViews: 0, uniqueVisitors: 0 };
  }
}

export async function GET() {
  const counts = await getLiveCounts();
  return NextResponse.json(counts);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const path = typeof body?.path === 'string' ? body.path.slice(0, 200) : '/';
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.slice(0, 100) : 'anon';
    const referrer = typeof body?.referrer === 'string' ? body.referrer.slice(0, 300) : null;
    const userAgent = req.headers.get('user-agent')?.slice(0, 250) || null;

    if (hasSupabaseAdmin && supabaseAdmin) {
      await supabaseAdmin.from('page_views').insert({
        path,
        session_id: sessionId,
        referrer,
        user_agent: userAgent,
      });
    }

    const counts = await getLiveCounts();
    return NextResponse.json({ success: true, ...counts });
  } catch {
    return NextResponse.json({ success: false, totalViews: 0, uniqueVisitors: 0 });
  }
}
