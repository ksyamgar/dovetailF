import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_VISUALIZATION_SETTINGS,
  DEFAULT_APPROACH_CONTENT,
  DEFAULT_CONTACT_CONTENT,
  DEFAULT_BLOG_POSTS,
} from '@/lib/cms/defaults';
import {
  SiteSettings,
  VisualizationSettings,
  ApproachPageContent,
  ContactPageContent,
  BlogPost,
  ProjectLayoutConfig,
} from '@/types/project';

async function getConfigRow<T>(id: string, fallback: T): Promise<T> {
  if (!hasSupabaseAdmin || !supabaseAdmin) return fallback;
  try {
    const { data, error } = await supabaseAdmin
      .from('site_config')
      .select('data')
      .eq('id', id)
      .maybeSingle();

    if (error || !data || !data.data) return fallback;
    return { ...fallback, ...(data.data as Partial<T>) };
  } catch {
    return fallback;
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return getConfigRow<SiteSettings>('settings', DEFAULT_SITE_SETTINGS);
}

export async function getVisualizationSettings(): Promise<VisualizationSettings> {
  return getConfigRow<VisualizationSettings>('viz', DEFAULT_VISUALIZATION_SETTINGS);
}

export async function getApproachContent(): Promise<ApproachPageContent> {
  return getConfigRow<ApproachPageContent>('approach', DEFAULT_APPROACH_CONTENT);
}

export async function getContactContent(): Promise<ContactPageContent> {
  return getConfigRow<ContactPageContent>('contact', DEFAULT_CONTACT_CONTENT);
}

export interface PageSeoOverride {
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
}

export async function getPageSeo(pageSlug: string): Promise<PageSeoOverride | null> {
  const all = await getConfigRow<Record<string, PageSeoOverride>>('page_seo', {});
  return all[pageSlug] || null;
}

export const DEFAULT_GLOBAL_PROJECT_LAYOUT: ProjectLayoutConfig = {
  sectionOrder: ['hero', 'specs_narrative', 'model_3d', 'pdf', 'gallery'],
  asideOrder: ['before_after'],
  narrativeOrder: [],
  galleryCategoryOrder: ['hero', 'real', 'render', 'drawing', '3d_model', 'old_site', 'diagram'],
  galleryStyle: 'justified',
};

export async function getGlobalProjectLayout(): Promise<ProjectLayoutConfig> {
  return getConfigRow<ProjectLayoutConfig>('project_layout', DEFAULT_GLOBAL_PROJECT_LAYOUT);
}

function mapDbBlogPost(row: Record<string, unknown>): BlogPost {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category || 'Field Notes'),
    author: String(row.author || 'Ar. Karan Sharma'),
    publishedAt: String(row.published_at || new Date().toISOString()),
    excerpt: String(row.excerpt || ''),
    coverImage: String(row.cover_image || ''),
    contentBlocks: (row.content_blocks as BlogPost['contentBlocks']) || [],
    pdf: (row.pdf as BlogPost['pdf']) || undefined,
    publishStatus: (row.publish_status as BlogPost['publishStatus']) || 'published',
    scheduledAt: row.scheduled_at ? String(row.scheduled_at) : undefined,
    seo: (row.seo as BlogPost['seo']) || undefined,
    readTime: row.read_time ? String(row.read_time) : '4 min read',
    featured: Boolean(row.featured),
  };
}

export function isItemVisible(status?: string, scheduledAt?: string): boolean {
  const st = status || 'published';
  if (st === 'published' || st === 'unlisted') return true;
  if (st === 'scheduled' && scheduledAt) {
    return new Date(scheduledAt).getTime() <= Date.now();
  }
  return false;
}

async function isImageReachable(url: string): Promise<boolean> {
  if (!url) return false;
  if (!url.startsWith('http://') && !url.startsWith('https://')) return false;
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(2500) });
    return res.ok;
  } catch {
    return false;
  }
}

async function resolveStaleBlogCovers(posts: BlogPost[]): Promise<BlogPost[]> {
  if (!hasSupabaseAdmin || !supabaseAdmin) return posts;
  const needsRepair = posts.filter(
    (p) => !p.coverImage || p.coverImage.startsWith('/projects/')
  );
  if (needsRepair.length === 0) return posts;

  const localCovers = needsRepair
    .map((p) => p.coverImage)
    .filter((c) => Boolean(c && c.startsWith('/projects/')));

  const { data: assets } = localCovers.length
    ? await supabaseAdmin
        .from('media_assets')
        .select('original_path, secure_url')
        .in('original_path', localCovers)
    : { data: [] };

  const urlMap = new Map<string, string>();
  for (const a of assets || []) {
    const candidate = String(a.secure_url);
    if (await isImageReachable(candidate)) {
      urlMap.set(String(a.original_path), candidate);
    }
  }

  let liveFallbackUrl = '';
  const stillMissing = needsRepair.some((p) => !urlMap.has(p.coverImage));
  if (stillMissing) {
    const { data: projRows } = await supabaseAdmin
      .from('projects')
      .select('slug, hero_image, images')
      .order('sort_order', { ascending: true });

    const candidateUrls: string[] = [];
    const sortedProjs = [...(projRows || [])].sort((a, b) =>
      a.slug === 'shey-palace' ? -1 : b.slug === 'shey-palace' ? 1 : 0
    );
    for (const pr of sortedProjs) {
      if (Array.isArray(pr.images)) {
        for (const u of pr.images as string[]) {
          if (u && u.includes('res.cloudinary.com')) candidateUrls.push(u);
        }
      }
      if (pr.hero_image && String(pr.hero_image).includes('res.cloudinary.com')) {
        candidateUrls.push(String(pr.hero_image));
      }
    }

    for (const candidate of Array.from(new Set(candidateUrls)).slice(0, 10)) {
      if (await isImageReachable(candidate)) {
        liveFallbackUrl = candidate;
        break;
      }
    }
  }

  return posts.map((p) => {
    if (p.coverImage && !p.coverImage.startsWith('/projects/')) return p;
    const resolved = (p.coverImage && urlMap.get(p.coverImage)) || liveFallbackUrl || '';
    return resolved ? { ...p, coverImage: resolved } : p;
  });
}

export async function getAllBlogPosts(options?: {
  includePrivate?: boolean;
  includeUnlisted?: boolean;
}): Promise<BlogPost[]> {
  if (!hasSupabaseAdmin || !supabaseAdmin) {
    return DEFAULT_BLOG_POSTS.filter((p) => {
      if (options?.includePrivate) return true;
      if (p.publishStatus === 'unlisted' && !options?.includeUnlisted) return false;
      return isItemVisible(p.publishStatus, p.scheduledAt);
    });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('blog_posts')
      .select('*')
      .order('published_at', { ascending: false });

    const rawPosts =
      !error && data && data.length > 0
        ? data.map((r) => mapDbBlogPost(r as Record<string, unknown>))
        : DEFAULT_BLOG_POSTS;

    const posts = await resolveStaleBlogCovers(rawPosts);

    if (options?.includePrivate) return posts;

    return posts.filter((p) => {
      if (p.publishStatus === 'unlisted' && !options?.includeUnlisted) return false;
      return isItemVisible(p.publishStatus, p.scheduledAt);
    });
  } catch {
    return DEFAULT_BLOG_POSTS;
  }
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPost | undefined> {
  const posts = await getAllBlogPosts({ includeUnlisted: true });
  return posts.find((p) => p.slug === slug || p.id === slug);
}
