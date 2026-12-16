import { Project, ProjectCategory } from '@/types/project';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';
import { INITIAL_PROJECTS } from '@/lib/data/seedProjects';

export { INITIAL_PROJECTS } from '@/lib/data/seedProjects';

const CATEGORY_COLORS: Record<string, string> = {
  Conservation: '#43A047',
  Residential: '#FBC02D',
  Hospitality: '#E53935',
  Interiors: '#8E24AA',
  Planning: '#FB8C00',
  Public: '#2d6a4f',
};

function mapDbProject(row: Record<string, unknown>): Project {
  const cat = (row.category as ProjectCategory) || 'Conservation';
  const images = Array.isArray(row.images) ? (row.images as string[]) : [];
  const hero = String(row.hero_image || images[0] || '/logo.png');
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    type: String(row.type || 'Architecture'),
    category: cat,
    color: String(row.color || CATEGORY_COLORS[cat] || '#43A047'),
    year: String(row.year || ''),
    location: String(row.location || ''),
    city: row.city ? String(row.city) : undefined,
    state: row.state ? String(row.state) : undefined,
    country: row.country ? String(row.country) : 'India',
    lat: Number(row.lat || 0),
    lng: Number(row.lng || 0),
    alt: String(row.alt || ''),
    siteArea: row.site_area ? String(row.site_area) : undefined,
    structure: row.structure ? String(row.structure) : undefined,
    lead: String(row.lead || ''),
    description: String(row.description || ''),
    heroImage: hero,
    images: images.length > 0 ? images : [hero],
    mediaItems: Array.isArray(row.media_items) ? (row.media_items as Project['mediaItems']) : undefined,
    contentBlocks: Array.isArray(row.content_blocks) ? (row.content_blocks as Project['contentBlocks']) : undefined,
    beforeAfter: (row.before_after as Project['beforeAfter']) || undefined,
    layoutConfig: (row.layout_config as Project['layoutConfig']) || undefined,
    pdf: (row.pdf as Project['pdf']) || undefined,
    model3dUrl: row.model_3d_url ? String(row.model_3d_url) : undefined,
    videoUrl: row.video_url ? String(row.video_url) : undefined,
    videoPoster: row.video_poster ? String(row.video_poster) : undefined,
    videoType: (row.video_type as Project['videoType']) || undefined,
    externalLink: (row.external_link as Project['externalLink']) || undefined,
    featured: Boolean(row.featured),
    published: row.published !== false,
    publishStatus: (row.publish_status as Project['publishStatus']) || (row.published === false ? 'draft' : 'published'),
    scheduledAt: row.scheduled_at ? String(row.scheduled_at) : undefined,
    seo: (row.seo as Project['seo']) || undefined,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 0,
  };
}

function isProjectPublic(p: Project, includeUnlisted = false): boolean {
  const st = p.publishStatus || (p.published === false ? 'draft' : 'published');
  if (st === 'published') return true;
  if (st === 'unlisted') return includeUnlisted;
  if (st === 'scheduled' && p.scheduledAt) {
    return new Date(p.scheduledAt).getTime() <= Date.now();
  }
  return false;
}

export async function getAllProjects(options?: {
  includePrivate?: boolean;
  includeUnlisted?: boolean;
}): Promise<Project[]> {
  if (hasSupabaseAdmin && supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('projects')
        .select('*')
        .order('sort_order', { ascending: true });

      if (!error && data && data.length > 0) {
        const mapped = data.map((row) => mapDbProject(row as Record<string, unknown>));
        if (options?.includePrivate) return mapped;
        return mapped.filter((p) => isProjectPublic(p, Boolean(options?.includeUnlisted)));
      }
    } catch (err) {
      console.error('Supabase getAllProjects fallback:', err);
    }
  }

  return INITIAL_PROJECTS.filter((p) => {
    if (options?.includePrivate) return true;
    return isProjectPublic(p, Boolean(options?.includeUnlisted));
  });
}

export async function getProjectBySlug(slug: string): Promise<Project | undefined> {
  const projects = await getAllProjects({ includeUnlisted: true });
  return projects.find((p) => p.slug === slug || p.id === slug);
}

export function testProjectFilterMatch(p: Project, filter: string | null | undefined): boolean {
  if (!filter || filter === 'all') return true;
  const fLower = filter.toLowerCase();

  if (p.category && p.category.toLowerCase() === fLower) return true;
  if (p.type && p.type.toLowerCase().includes(fLower)) return true;

  const locLower = `${p.location || ''} ${p.state || ''} ${p.city || ''}`.toLowerCase();
  if (fLower === 'himachal' || fLower === 'h.p.') return locLower.includes('h.p.') || locLower.includes('himachal');
  if (fLower === 'ladakh') return locLower.includes('ladakh');
  if (fLower === 'uttarakhand' || fLower === 'u.k.') return locLower.includes('u.k.') || locLower.includes('uttarakhand');

  const altNum = parseInt((p.alt || '').replace(/[^0-9]/g, '') || '0', 10);
  if (fLower === 'mountain') return altNum > 1500;
  if (fLower === 'valley') return altNum > 0 && altNum <= 1500;

  const yearStr = (p.year || '').toLowerCase();
  const isOngoing = yearStr === '2026' || yearStr.includes('ongoing');
  if (fLower === 'ongoing') return isOngoing;
  if (fLower === 'completed') return !isOngoing;

  const areaNum = parseInt((p.siteArea || '').replace(/[^0-9]/g, '') || '0', 10);
  if (fLower === 'size-100') return areaNum > 0 && areaNum < 100;
  if (fLower === 'size-500') return areaNum > 0 && areaNum < 500;
  if (fLower === 'size-1000') return areaNum > 0 && areaNum < 1000;
  if (fLower === 'size-2000') return areaNum > 0 && areaNum < 2000;
  if (fLower === 'size-gt-2000') return areaNum >= 2000;

  return false;
}
