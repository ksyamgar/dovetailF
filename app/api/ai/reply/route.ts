import { NextResponse } from 'next/server';
import {
  callOpenRouterJson,
  getCachedAiGeneration,
  saveCachedAiGeneration,
} from '@/lib/ai/openrouter';

interface ReplySuggestion {
  subject: string;
  body: string;
  nextSteps: string[];
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const inquiryId = searchParams.get('inquiryId');
  const tone = searchParams.get('tone') || 'warm';
  if (!inquiryId) return NextResponse.json({ hit: false });
  const cached = await getCachedAiGeneration<ReplySuggestion>(`reply:${inquiryId}:${tone}`);
  return NextResponse.json(cached);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { inquiryId, fullName, location, serviceType, message, tone, force } = body as {
      inquiryId: string;
      fullName: string;
      location?: string;
      serviceType?: string;
      message: string;
      tone?: 'warm' | 'professional' | 'site_visit';
      force?: boolean;
    };

    const chosenTone = tone || 'warm';
    const cacheKey = `reply:${inquiryId}:${chosenTone}`;

    if (!force) {
      const cached = await getCachedAiGeneration<ReplySuggestion>(cacheKey);
      if (cached.hit && cached.payload) {
        return NextResponse.json({
          success: true,
          reply: cached.payload,
          cached: true,
          tokensUsed: 0,
          model: cached.model || 'cache',
        });
      }
    }

    const systemPrompt =
      'You are drafting an authentic client inquiry reply on behalf of Ar. Karan Sharma, Principal Architect at Dovetail Architecture (Palampur, Himachal Pradesh). Return ONLY valid JSON with keys: subject (concise email subject), body (polished email body ready to send, signed by Dovetail Architecture Studio), nextSteps (array of 2-3 internal studio checklist items).';

    const userPrompt = `Draft a ${chosenTone.replace('_', ' ')} reply to this client inquiry:
Client Name: ${fullName}
Site Location: ${location || 'Not specified'}
Service Requested: ${serviceType || 'Architecture'}
Client Message:
${message.slice(0, 1200)}`;

    const { data, model, tokensUsed } = await callOpenRouterJson<ReplySuggestion>({
      systemPrompt,
      userPrompt,
      maxTokens: 650,
    });

    await saveCachedAiGeneration({
      cacheKey,
      kind: 'reply',
      targetSlug: inquiryId,
      model,
      tokensUsed,
      payload: data,
    });

    return NextResponse.json({
      success: true,
      reply: data,
      cached: false,
      tokensUsed,
      model,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Reply suggestion failed' },
      { status: 500 }
    );
  }
}
