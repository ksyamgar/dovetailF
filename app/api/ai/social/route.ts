import { NextResponse } from 'next/server';
import {
  callOpenRouterJson,
  getCachedAiGeneration,
  saveCachedAiGeneration,
} from '@/lib/ai/openrouter';

export interface SocialKitPayload {
  instagram: {
    hook: string;
    caption: string;
    carouselSlides: string[];
    hashtags: string;
    bestTimeToPost: string;
  };
  linkedin: {
    headline: string;
    postBody: string;
    hashtags: string;
  };
  twitter: {
    thread: string[];
  };
  pinterest: {
    pinTitle: string;
    pinDescription: string;
    boardSuggestion: string;
  };
  facebook: {
    postText: string;
  };
  reachTips: string[];
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const cacheKey = searchParams.get('cacheKey');
  if (!cacheKey) {
    return NextResponse.json({ hit: false });
  }
  const cached = await getCachedAiGeneration<SocialKitPayload>(cacheKey);
  return NextResponse.json(cached);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { targetType, slug, title, location, summary, shareUrl, tone, force } = body as {
      targetType: 'project' | 'blog' | 'page';
      slug: string;
      title: string;
      location?: string;
      summary: string;
      shareUrl: string;
      tone?: string;
      force?: boolean;
    };

    const cacheKey = `social:${targetType}:${slug}:${tone || 'editorial'}`;
    if (!force) {
      const cached = await getCachedAiGeneration<SocialKitPayload>(cacheKey);
      if (cached.hit && cached.payload) {
        return NextResponse.json({
          success: true,
          kit: cached.payload,
          cached: true,
          tokensUsed: 0,
          model: cached.model || 'cache',
        });
      }
    }

    const systemPrompt = `You are a global architectural communications & social growth director for Dovetail Architecture (Himalayan practice by Ar. Karan Sharma). Generate a complete high-reach multi-platform social kit in ONE JSON response with keys:
- instagram: { hook, caption, carouselSlides (array of 4 short slide text ideas), hashtags (20 targeted architecture/Himalayan tags), bestTimeToPost }
- linkedin: { headline, postBody, hashtags }
- twitter: { thread (array of 3 tweets under 260 chars each, including the shareUrl in tweet 3) }
- pinterest: { pinTitle, pinDescription, boardSuggestion }
- facebook: { postText }
- reachTips: (array of 3 actionable tips for maximum organic reach for this exact post)`;

    const userPrompt = `Content Type: ${targetType}
Title: ${title}
Location: ${location || 'Western Himalayas, India'}
Tone: ${tone || 'Architectural Editorial & Storytelling'}
Share URL: ${shareUrl}
Brief & Details:
${summary.slice(0, 1400)}`;

    const { data, model, tokensUsed } = await callOpenRouterJson<SocialKitPayload>({
      systemPrompt,
      userPrompt,
      maxTokens: 1600,
    });

    await saveCachedAiGeneration({
      cacheKey,
      kind: 'social',
      targetSlug: slug,
      model,
      tokensUsed,
      payload: data,
    });

    return NextResponse.json({
      success: true,
      kit: data,
      cached: false,
      tokensUsed,
      model,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Social post generation failed' },
      { status: 500 }
    );
  }
}
