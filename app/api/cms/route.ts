import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';
import { deleteMultipleCloudinaryUrls, deleteFromCloudinary } from '@/lib/cloudinary/server';
import { getAllProjects, INITIAL_PROJECTS } from '@/lib/data/projects';
import {
  getSiteSettings,
  getVisualizationSettings,
  getApproachContent,
  getContactContent,
  getAllBlogPosts,
  getGlobalProjectLayout,
} from '@/lib/data/site';
import { DEFAULT_BLOG_POSTS, DEFAULT_INQUIRIES } from '@/lib/cms/defaults';
import { Project, BlogPost, InquirySubmission } from '@/types/project';

function projectToDbRow(p: Project) {
  return {
    slug: p.slug,
    name: p.name,
    type: p.type,
    category: p.category,
    color: p.color,
    year: p.year,
    location: p.location,
    city: p.city || null,
    state: p.state || null,
    country: p.country || 'India',
    lat: p.lat,
    lng: p.lng,
    alt: p.alt,
    site_area: p.siteArea || null,
    structure: p.structure || null,
    lead: p.lead,
    description: p.description,
    hero_image: p.heroImage,
    images: p.images || [],
    media_items: p.mediaItems || [],
    content_blocks: p.contentBlocks || [],
    before_after: p.beforeAfter || null,
    layout_config: p.layoutConfig || null,
    pdf: p.pdf || null,
    model_3d_url: p.model3dUrl || null,
    video_url: p.videoUrl || null,
    video_poster: p.videoPoster || null,
    video_type: p.videoType || 'mp4',
    external_link: p.externalLink || null,
    featured: Boolean(p.featured),
    published: p.publishStatus ? p.publishStatus === 'published' : p.published !== false,
    publish_status: p.publishStatus || (p.published === false ? 'draft' : 'published'),
    scheduled_at: p.scheduledAt || null,
    seo: p.seo || {},
    sort_order: p.sortOrder ?? 0,
    updated_at: new Date().toISOString(),
  };
}

function blogToDbRow(b: BlogPost) {
  return {
    slug: b.slug,
    title: b.title,
    category: b.category,
    author: b.author,
    published_at: b.publishedAt || new Date().toISOString(),
    excerpt: b.excerpt,
    cover_image: b.coverImage,
    content_blocks: b.contentBlocks || [],
    pdf: b.pdf || null,
    publish_status: b.publishStatus || 'published',
    scheduled_at: b.scheduledAt || null,
    seo: b.seo || {},
    read_time: b.readTime || '4 min read',
    featured: Boolean(b.featured),
    updated_at: new Date().toISOString(),
  };
}

export async function GET() {
  try {
    const [projects, blogPosts, settings, viz, approach, contact, globalProjectLayout] = await Promise.all([
      getAllProjects({ includePrivate: true }),
      getAllBlogPosts({ includePrivate: true }),
      getSiteSettings(),
      getVisualizationSettings(),
      getApproachContent(),
      getContactContent(),
      getGlobalProjectLayout(),
    ]);

    let inquiries: InquirySubmission[] = DEFAULT_INQUIRIES;
    let mediaCount = 0;

    if (hasSupabaseAdmin && supabaseAdmin) {
      const [{ data: inqRows }, { count }] = await Promise.all([
        supabaseAdmin.from('inquiries').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('media_assets').select('*', { count: 'exact', head: true }),
      ]);

      if (inqRows && inqRows.length > 0) {
        inquiries = inqRows.map((r) => ({
          id: String(r.id),
          fullName: String(r.full_name),
          email: String(r.email),
          phone: r.phone ? String(r.phone) : undefined,
          location: r.location ? String(r.location) : undefined,
          serviceType: r.service_type ? String(r.service_type) : undefined,
          message: String(r.message),
          status: (r.status as InquirySubmission['status']) || 'unread',
          isImportant: Boolean(r.is_important),
          createdAt: r.created_at ? String(r.created_at) : undefined,
        }));
      }
      mediaCount = count || 0;
    }

    return NextResponse.json({
      supabaseConnected: hasSupabaseAdmin,
      projects,
      blogPosts,
      settings,
      viz,
      approach,
      contact,
      globalProjectLayout,
      inquiries,
      mediaCount,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load CMS state' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body as { action: string };

    if (!hasSupabaseAdmin || !supabaseAdmin) {
      return NextResponse.json({ success: true, persistedToDb: false });
    }

    if (action === 'save_project') {
      const p = body.project as Project;
      const { error } = await supabaseAdmin.from('projects').upsert(projectToDbRow(p), { onConflict: 'slug' });
      if (error) throw error;
    } else if (action === 'delete_project') {
      const { slug } = body as { slug: string };
      // Clean up associated Cloudinary media first to save storage space
      const { data: existingProj } = await supabaseAdmin
        .from('projects')
        .select('hero_image, images, media_items, before_after, pdf, video_url, video_poster, model_3d_url, seo')
        .eq('slug', slug)
        .maybeSingle();

      if (existingProj) {
        const urls: (string | undefined)[] = [
          existingProj.hero_image,
          existingProj.video_url,
          existingProj.video_poster,
          existingProj.model_3d_url,
          existingProj.before_after?.beforeUrl,
          existingProj.before_after?.afterUrl,
          existingProj.pdf?.url,
          existingProj.seo?.ogImage,
          ...(Array.isArray(existingProj.images) ? existingProj.images : []),
          ...(Array.isArray(existingProj.media_items)
            ? existingProj.media_items.map((m: { url?: string }) => m.url)
            : []),
        ];
        await deleteMultipleCloudinaryUrls(urls);
      }

      const { error } = await supabaseAdmin.from('projects').delete().eq('slug', slug);
      if (error) throw error;
    } else if (action === 'seed_projects') {
      const rows = INITIAL_PROJECTS.map(projectToDbRow);
      const { error } = await supabaseAdmin.from('projects').upsert(rows, { onConflict: 'slug' });
      if (error) throw error;
      const blogRows = DEFAULT_BLOG_POSTS.map(blogToDbRow);
      const { error: blogErr } = await supabaseAdmin.from('blog_posts').upsert(blogRows, { onConflict: 'slug' });
      if (blogErr) throw blogErr;
    } else if (action === 'save_blog') {
      const b = body.post as BlogPost;
      const { error } = await supabaseAdmin.from('blog_posts').upsert(blogToDbRow(b), { onConflict: 'slug' });
      if (error) throw error;
    } else if (action === 'delete_blog') {
      const { slug } = body as { slug: string };
      const { data: existingPost } = await supabaseAdmin
        .from('blog_posts')
        .select('cover_image, pdf, content_blocks, seo')
        .eq('slug', slug)
        .maybeSingle();

      if (existingPost) {
        const urls: (string | undefined)[] = [
          existingPost.cover_image,
          existingPost.pdf?.url,
          existingPost.seo?.ogImage,
          ...(Array.isArray(existingPost.content_blocks)
            ? existingPost.content_blocks.map((b: { mediaUrl?: string }) => b.mediaUrl)
            : []),
        ];
        await deleteMultipleCloudinaryUrls(urls);
      }

      const { error } = await supabaseAdmin.from('blog_posts').delete().eq('slug', slug);
      if (error) throw error;
    } else if (action === 'delete_media_asset') {
      const { publicId, resourceType } = body as {
        publicId: string;
        resourceType?: 'image' | 'video' | 'raw';
      };

      const { data: assetRow } = await supabaseAdmin
        .from('media_assets')
        .select('secure_url')
        .eq('public_id', publicId)
        .maybeSingle();

      await deleteFromCloudinary({ publicId, resourceType });

      const targetUrl = assetRow?.secure_url ? String(assetRow.secure_url) : '';
      const matchesDeleted = (u?: string | null) => {
        if (!u) return false;
        if (targetUrl && u === targetUrl) return true;
        return u.includes(`/${publicId}.`) || u.endsWith(`/${publicId}`);
      };

      // Clean stale references from all projects and auto-promote next gallery image if hero_image was deleted
      const { data: projs } = await supabaseAdmin
        .from('projects')
        .select('id, hero_image, images, media_items, video_poster, before_after, seo');
      if (projs) {
        for (const pr of projs) {
          let changed = false;
          const nextImages = Array.isArray(pr.images)
            ? pr.images.filter((u: string) => {
                if (matchesDeleted(u)) {
                  changed = true;
                  return false;
                }
                return true;
              })
            : [];
          const nextMedia = Array.isArray(pr.media_items)
            ? pr.media_items.filter((m: { url?: string }) => {
                if (matchesDeleted(m?.url)) {
                  changed = true;
                  return false;
                }
                return true;
              })
            : [];

          let nextHero = pr.hero_image;
          if (matchesDeleted(pr.hero_image)) {
            changed = true;
            nextHero =
              nextMedia.find((m: { url?: string }) => Boolean(m?.url))?.url ||
              nextImages[0] ||
              '';
          }

          let nextPoster = pr.video_poster;
          if (matchesDeleted(pr.video_poster)) {
            changed = true;
            nextPoster = nextHero || null;
          }

          let nextBeforeAfter = pr.before_after;
          if (nextBeforeAfter && (matchesDeleted(nextBeforeAfter.beforeUrl) || matchesDeleted(nextBeforeAfter.afterUrl))) {
            changed = true;
            nextBeforeAfter = {
              ...nextBeforeAfter,
              beforeUrl: matchesDeleted(nextBeforeAfter.beforeUrl) ? '' : nextBeforeAfter.beforeUrl,
              afterUrl: matchesDeleted(nextBeforeAfter.afterUrl) ? '' : nextBeforeAfter.afterUrl,
            };
          }

          let nextSeo = pr.seo;
          if (nextSeo && matchesDeleted(nextSeo.ogImage)) {
            changed = true;
            nextSeo = { ...nextSeo, ogImage: nextHero || undefined };
          }

          if (changed) {
            await supabaseAdmin
              .from('projects')
              .update({
                hero_image: nextHero,
                images: nextImages,
                media_items: nextMedia,
                video_poster: nextPoster,
                before_after: nextBeforeAfter,
                seo: nextSeo,
              })
              .eq('id', pr.id);
          }
        }
      }

      // Clean stale references from blog_posts as well
      const { data: blogRows } = await supabaseAdmin
        .from('blog_posts')
        .select('id, cover_image, content_blocks, seo');
      if (blogRows) {
        for (const bl of blogRows) {
          let changed = false;
          let nextCover = bl.cover_image;
          if (matchesDeleted(bl.cover_image)) {
            changed = true;
            nextCover = '';
          }
          const nextBlocks = Array.isArray(bl.content_blocks)
            ? bl.content_blocks.map((blk: { mediaUrl?: string }) => {
                if (matchesDeleted(blk?.mediaUrl)) {
                  changed = true;
                  return { ...blk, mediaUrl: '' };
                }
                return blk;
              })
            : [];
          let nextSeo = bl.seo;
          if (nextSeo && matchesDeleted(nextSeo.ogImage)) {
            changed = true;
            nextSeo = { ...nextSeo, ogImage: undefined };
          }
          if (changed) {
            await supabaseAdmin
              .from('blog_posts')
              .update({ cover_image: nextCover, content_blocks: nextBlocks, seo: nextSeo })
              .eq('id', bl.id);
          }
        }
      }
    } else if (action === 'update_media_metadata') {
      const { publicId, secureUrl, caption, plateCategory } = body as {
        publicId: string;
        secureUrl?: string;
        caption?: string;
        plateCategory?: string;
      };
      const { error } = await supabaseAdmin
        .from('media_assets')
        .update({
          ...(caption !== undefined ? { caption } : {}),
          ...(plateCategory !== undefined ? { plate_category: plateCategory } : {}),
        })
        .eq('public_id', publicId);
      if (error) throw error;

      // Also sync caption/category into any project's media_items that references this secureUrl
      if (secureUrl) {
        const { data: projs } = await supabaseAdmin.from('projects').select('id, media_items');
        if (projs) {
          for (const pr of projs) {
            if (!Array.isArray(pr.media_items)) continue;
            let changed = false;
            const updatedItems = pr.media_items.map((m: { url?: string; caption?: string; category?: string }) => {
              if (m.url === secureUrl) {
                changed = true;
                return {
                  ...m,
                  ...(caption !== undefined ? { caption } : {}),
                  ...(plateCategory !== undefined ? { category: plateCategory } : {}),
                };
              }
              return m;
            });
            if (changed) {
              await supabaseAdmin.from('projects').update({ media_items: updatedItems }).eq('id', pr.id);
            }
          }
        }
      }
    } else if (action === 'save_config') {
      const { id, data } = body as { id: string; data: unknown };
      const { error } = await supabaseAdmin
        .from('site_config')
        .upsert({ id, data, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      if (error) throw error;
    } else if (action === 'apply_global_layout_all') {
      const { layout } = body as { layout: unknown };
      await supabaseAdmin
        .from('site_config')
        .upsert({ id: 'project_layout', data: layout, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      // Clear per-project overrides so all projects immediately follow the global layout
      const { error } = await supabaseAdmin.from('projects').update({ layout_config: null }).neq('slug', '');
      if (error) throw error;
    } else if (action === 'update_inquiry') {
      const { id, status, isImportant } = body as { id: string; status?: string; isImportant?: boolean };
      const updates: Record<string, unknown> = {};
      if (status !== undefined) updates.status = status;
      if (isImportant !== undefined) updates.is_important = isImportant;
      const { error } = await supabaseAdmin.from('inquiries').update(updates).eq('id', id);
      if (error) throw error;
    } else if (action === 'delete_inquiry') {
      const { id } = body as { id: string };
      const { error } = await supabaseAdmin.from('inquiries').delete().eq('id', id);
      if (error) throw error;
    }

    try {
      revalidatePath('/', 'layout');
      revalidatePath('/projects');
      revalidatePath('/approach');
      revalidatePath('/contact');
      revalidatePath('/blog');
    } catch (revalErr) {
      console.warn('revalidatePath warning:', revalErr);
    }

    return NextResponse.json({ success: true, persistedToDb: true });
  } catch (err: unknown) {
    console.error('CMS POST error:', err);
    const pgErr = err as { message?: string; details?: string; hint?: string; code?: string };
    const detailedMessage =
      err instanceof Error
        ? err.message
        : pgErr?.message
        ? `${pgErr.message}${pgErr.details ? ` (${pgErr.details})` : ''}${pgErr.hint ? ` — ${pgErr.hint}` : ''}`
        : 'CMS update failed';
    return NextResponse.json(
      { success: false, error: detailedMessage },
      { status: 500 }
    );
  }
}
