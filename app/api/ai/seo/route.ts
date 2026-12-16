import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  callOpenRouterJson,
  getCachedAiGeneration,
  getOpenRouterConfig,
  saveCachedAiGeneration,
} from '@/lib/ai/openrouter';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';
import { getAllProjects } from '@/lib/data/projects';

interface GeneratedSeo {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  searchIntentNote?: string;
}

export async function GET() {
  const { configured, model } = getOpenRouterConfig();
  let pageSeo: Record<string, GeneratedSeo> = {};
  let cachedCount = 0;
  let totalTokens = 0;
  let todayRequests = 0;

  if (hasSupabaseAdmin && supabaseAdmin) {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const [{ data: cfg }, { data: gens }] = await Promise.all([
      supabaseAdmin.from('site_config').select('data').eq('id', 'page_seo').maybeSingle(),
      supabaseAdmin.from('ai_generations').select('tokens_used, updated_at'),
    ]);
    if (cfg?.data) pageSeo = cfg.data as Record<string, GeneratedSeo>;
    if (gens) {
      cachedCount = gens.length;
      totalTokens = gens.reduce((s, r) => s + Number(r.tokens_used || 0), 0);
      todayRequests = gens.filter((r) => String(r.updated_at || '').startsWith(todayPrefix)).length;
    }
  }

  return NextResponse.json({
    configured,
    model,
    pageSeo,
    cachedCount,
    totalTokens,
    todayRequests,
    dailyLimit: 50,
    rpmLimit: 20,
  });
}

async function generateSeoForTarget(params: {
  targetType: 'project' | 'blog' | 'page';
  slug: string;
  title: string;
  contextText: string;
  force?: boolean;
}) {
  const cacheKey = `seo:${params.targetType}:${params.slug}`;
  if (!params.force) {
    const cached = await getCachedAiGeneration<GeneratedSeo>(cacheKey);
    if (cached.hit && cached.payload) {
      return { seo: cached.payload, cached: true, tokensUsed: 0, model: cached.model || 'cache' };
    }
  }

  const systemPrompt =
    'You are an SEO strategist for Dovetail Architecture, an acclaimed Himalayan architectural and heritage conservation studio led by Ar. Karan Sharma. Return ONLY valid JSON with keys: metaTitle (50-60 chars), metaDescription (140-158 chars, compelling & high-CTR), keywords (8-12 comma-separated high-intent terms), searchIntentNote (1 short sentence).';

  const userPrompt = `Generate high-reach search engine SEO for this ${params.targetType}:
Title/Name: ${params.title}
URL Slug: ${params.slug}
Context: ${params.contextText.slice(0, 1200)}`;

  const { data, model, tokensUsed } = await callOpenRouterJson<GeneratedSeo>({
    systemPrompt,
    userPrompt,
    maxTokens: 450,
  });

  await saveCachedAiGeneration({
    cacheKey,
    kind: 'seo',
    targetSlug: params.slug,
    model,
    tokensUsed,
    payload: data,
  });

  return { seo: data, cached: false, tokensUsed, model };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { mode, targetType, slug, title, contextText, force, pageSeoUpdate } = body as {
      mode?: 'single' | 'bulk_missing' | 'save_page_seo';
      targetType?: 'project' | 'blog' | 'page';
      slug?: string;
      title?: string;
      contextText?: string;
      force?: boolean;
      pageSeoUpdate?: Record<string, GeneratedSeo>;
    };

    // Allow manual editing/saving of static page SEO without spending AI tokens
    if (mode === 'save_page_seo' && pageSeoUpdate && hasSupabaseAdmin && supabaseAdmin) {
      await supabaseAdmin
        .from('site_config')
        .upsert({ id: 'page_seo', data: pageSeoUpdate, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      revalidatePath('/', 'layout');
      return NextResponse.json({ success: true, saved: true });
    }

    if (mode === 'bulk_missing') {
      const projects = await getAllProjects({ includePrivate: true });
      const missing = projects.filter((p) => !p.seo?.metaDescription || !p.seo?.metaTitle);
      let updatedCount = 0;
      let totalTokens = 0;

      for (const p of missing) {
        const res = await generateSeoForTarget({
          targetType: 'project',
          slug: p.slug,
          title: p.name,
          contextText: `${p.category} · ${p.type} · ${p.location} · ${p.lead} · ${p.description}`,
          force: false,
        });
        totalTokens += res.tokensUsed;
        const nextSeo = {
          ...p.seo,
          autoThumbnail: p.seo?.autoThumbnail ?? true,
          metaTitle: res.seo.metaTitle,
          metaDescription: res.seo.metaDescription,
          keywords: res.seo.keywords,
        };
        if (hasSupabaseAdmin && supabaseAdmin) {
          await supabaseAdmin.from('projects').update({ seo: nextSeo }).eq('slug', p.slug);
        }
        updatedCount++;
      }

      revalidatePath('/', 'layout');
      revalidatePath('/projects');
      return NextResponse.json({
        success: true,
        updatedCount,
        skippedCount: projects.length - missing.length,
        tokensUsed: totalTokens,
      });
    }

    if (!targetType || !slug || !title) {
      return NextResponse.json({ success: false, error: 'Missing targetType, slug, or title' }, { status: 400 });
    }

    const result = await generateSeoForTarget({
      targetType,
      slug,
      title,
      contextText: contextText || title,
      force,
    });

    // Persist directly to DB target
    if (hasSupabaseAdmin && supabaseAdmin) {
      if (targetType === 'project') {
        const { data: existing } = await supabaseAdmin.from('projects').select('seo').eq('slug', slug).maybeSingle();
        const merged = {
          ...(existing?.seo || {}),
          autoThumbnail: existing?.seo?.autoThumbnail ?? true,
          metaTitle: result.seo.metaTitle,
          metaDescription: result.seo.metaDescription,
          keywords: result.seo.keywords,
        };
        await supabaseAdmin.from('projects').update({ seo: merged }).eq('slug', slug);
      } else if (targetType === 'blog') {
        const { data: existing } = await supabaseAdmin.from('blog_posts').select('seo').eq('slug', slug).maybeSingle();
        const merged = {
          ...(existing?.seo || {}),
          autoThumbnail: existing?.seo?.autoThumbnail ?? true,
          metaTitle: result.seo.metaTitle,
          metaDescription: result.seo.metaDescription,
          keywords: result.seo.keywords,
        };
        await supabaseAdmin.from('blog_posts').update({ seo: merged }).eq('slug', slug);
      } else if (targetType === 'page') {
        const { data: cfg } = await supabaseAdmin.from('site_config').select('data').eq('id', 'page_seo').maybeSingle();
        const nextMap = { ...((cfg?.data as Record<string, unknown>) || {}), [slug]: result.seo };
        await supabaseAdmin
          .from('site_config')
          .upsert({ id: 'page_seo', data: nextMap, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      }
      revalidatePath('/', 'layout');
    }

    return NextResponse.json({ success: true, ...result });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'SEO generation failed' },
      { status: 500 }
    );
  }
}
