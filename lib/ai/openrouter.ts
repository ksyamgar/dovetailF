import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';

let cachedLiveFreeModels: { models: string[]; fetchedAt: number } | null = null;

async function fetchLiveFreeModels(): Promise<string[]> {
  const now = Date.now();
  if (cachedLiveFreeModels && now - cachedLiveFreeModels.fetchedAt < 15 * 60 * 1000) {
    return cachedLiveFreeModels.models;
  }

  try {
    const res = await fetch('https://openrouter.ai/api/v1/models', {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return ['openrouter/free'];
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];

    const liveFree = list
      .filter((m: { id?: string; architecture?: { modality?: string } }) => {
        const id = String(m?.id || '');
        const lower = id.toLowerCase();
        if (!id || lower === 'openrouter/free') return false;
        // Strictly require :free suffix so audio/image/per-second $0-prompt models like lyria-4 are never selected
        const isFree = lower.endsWith(':free');
        const modality = String(m?.architecture?.modality || 'text->text');
        const outputsText = modality.endsWith('->text');
        const isSlowReasoning =
          lower.includes('-r1') ||
          lower.includes('qwq') ||
          lower.includes('thinking') ||
          lower.includes('toolcall');
        return isFree && outputsText && !isSlowReasoning;
      })
      .map((m: { id: string }) => m.id);

    // Pick diverse providers (1 per provider first) so a single down provider never blocks all slots
    const byProvider = new Map<string, string[]>();
    for (const id of liveFree) {
      const provider = id.split('/')[0] || 'other';
      if (!byProvider.has(provider)) byProvider.set(provider, []);
      byProvider.get(provider)!.push(id);
    }
    const diverse: string[] = [];
    for (let round = 0; round < 3; round++) {
      for (const listForProvider of byProvider.values()) {
        if (listForProvider[round]) diverse.push(listForProvider[round]);
      }
    }

    const combined = Array.from(new Set(['openrouter/free', ...diverse.slice(0, 8)]));
    cachedLiveFreeModels = { models: combined, fetchedAt: now };
    return combined;
  } catch {
    return ['openrouter/free'];
  }
}

export function getOpenRouterConfig() {
  const apiKey = process.env.OPENROUTER_API_KEY || '';
  const primaryModel = process.env.OPENROUTER_MODEL || 'openrouter/free';
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3123';
  const configured = Boolean(apiKey && !apiKey.includes('your-openrouter'));
  return { apiKey, model: primaryModel, siteUrl, configured };
}

export async function getCachedAiGeneration<T>(cacheKey: string): Promise<{
  hit: boolean;
  payload?: T;
  model?: string;
  tokensUsed?: number;
  updatedAt?: string;
}> {
  if (!hasSupabaseAdmin || !supabaseAdmin) return { hit: false };
  try {
    const { data, error } = await supabaseAdmin
      .from('ai_generations')
      .select('payload, model, tokens_used, updated_at')
      .eq('cache_key', cacheKey)
      .maybeSingle();

    if (error || !data) return { hit: false };
    return {
      hit: true,
      payload: data.payload as T,
      model: data.model ? String(data.model) : undefined,
      tokensUsed: typeof data.tokens_used === 'number' ? data.tokens_used : 0,
      updatedAt: data.updated_at ? String(data.updated_at) : undefined,
    };
  } catch {
    return { hit: false };
  }
}

export async function saveCachedAiGeneration(params: {
  cacheKey: string;
  kind: 'seo' | 'social' | 'reply';
  targetSlug?: string;
  model: string;
  tokensUsed: number;
  payload: unknown;
}) {
  if (!hasSupabaseAdmin || !supabaseAdmin) return;
  await supabaseAdmin.from('ai_generations').upsert(
    {
      cache_key: params.cacheKey,
      kind: params.kind,
      target_slug: params.targetSlug || null,
      model: params.model,
      tokens_used: params.tokensUsed,
      payload: params.payload,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'cache_key' }
  );
}

function extractJsonObject<T>(rawContent: string): T {
  const withoutThink = rawContent.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const stripped = withoutThink
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped) as T;
  } catch {
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Model returned invalid JSON');
  }
}

export async function callOpenRouterJson<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}): Promise<{ data: T; model: string; tokensUsed: number }> {
  const { apiKey, model: configuredModel, siteUrl, configured } = getOpenRouterConfig();
  if (!configured) {
    throw new Error('OPENROUTER_API_KEY is not configured in .env.local');
  }

  const liveFree = await fetchLiveFreeModels();
  const candidateModels = Array.from(
    new Set([
      ...(configuredModel && configuredModel !== 'openrouter/free' ? [configuredModel] : []),
      ...liveFree,
    ])
  ).slice(0, 6);

  const attemptModel = async (candidateModel: string): Promise<{ data: T; model: string; tokensUsed: number }> => {
    const useJsonMode = !candidateModel.endsWith(':free') && candidateModel !== 'openrouter/free';
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(22000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': siteUrl,
        'X-Title': 'Dovetail Architecture CMS',
      },
      body: JSON.stringify({
        model: candidateModel,
        max_tokens: Math.max(params.maxTokens || 1600, 2600),
        temperature: 0.5,
        reasoning: { effort: 'low', exclude: true },
        ...(useJsonMode ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          {
            role: 'system',
            content: `${params.systemPrompt} Output ONLY raw valid JSON.`,
          },
          { role: 'user', content: params.userPrompt },
        ],
      }),
    });

    const json = await res.json();
    if (!res.ok || json.error) {
      const msg = json?.error?.message || `HTTP ${res.status}`;
      throw new Error(`${candidateModel}: ${msg}`);
    }

    const rawContent: string = json?.choices?.[0]?.message?.content || '';
    if (!rawContent.trim()) {
      throw new Error(`${candidateModel}: Empty response`);
    }

    const parsed = extractJsonObject<T>(rawContent);
    const tokensUsed = Number(json?.usage?.total_tokens || 0);
    return {
      data: parsed,
      model: String(json.model || candidateModel),
      tokensUsed,
    };
  };

  try {
    return await Promise.any(candidateModels.map((m) => attemptModel(m)));
  } catch (aggErr: unknown) {
    const errors =
      aggErr instanceof AggregateError
        ? aggErr.errors.map((e) => (e instanceof Error ? e.message : String(e)))
        : [aggErr instanceof Error ? aggErr.message : 'All models failed'];
    throw new Error(`OpenRouter failed: ${errors.slice(0, 3).join(' | ')}`);
  }
}
