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

    if (error || !data || data.length === 0) {
      return DEFAULT_BLOG_POSTS;
    }

    const posts = data.map((r) => mapDbBlogPost(r as Record<string, unknown>));

    // Resolve any stale local /projects/... coverImage paths to their migrated Cloudinary URLs
    const localCovers = posts
      .map((p) => p.coverImage)
      .filter((c) => c && c.startsWith('/projects/'));

    if (localCovers.length > 0) {
      const { data: assets } = await supabaseAdmin
        .from('media_assets')
        .select('original_path, secure_url')
        .in('original_path', localCovers);

      if (assets && assets.length > 0) {
        const urlMap = new Map(assets.map((a) => [String(a.original_path), String(a.secure_url)]));
        for (const p of posts) {
          if (p.coverImage && urlMap.has(p.coverImage)) {
            p.coverImage = urlMap.get(p.coverImage)!;
          }
        }
      }
    }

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
