import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import {
  uploadBufferToCloudinary,
  getCloudinaryConfig,
  buildCloudinaryFolder,
} from '@/lib/cloudinary/server';
import { getAllProjects, INITIAL_PROJECTS } from '@/lib/data/projects';
import { getSiteSettings } from '@/lib/data/site';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

const IMAGE_EXTS = new Set(['.webp', '.jpg', '.jpeg', '.png', '.avif', '.gif']);

async function walkDir(dir: string): Promise<string[]> {
  const results: string[] = [];
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...(await walkDir(full)));
      } else {
        results.push(full);
      }
    }
  } catch {
    // ignore missing dir
  }
  return results;
}

async function findPublicFile(relUrl: string): Promise<string | null> {
  if (!relUrl || !relUrl.startsWith('/')) return null;
  const clean = relUrl.split('?')[0];
  const full = path.join(process.cwd(), 'public', clean);
  try {
    await fs.access(full);
    return full;
  } catch {
    return null;
  }
}

export async function GET() {
  const { isConfigured, cloudName } = getCloudinaryConfig();
  const projects = await getAllProjects({ includePrivate: true });
  let localAssetCount = 0;
  let cloudinaryAssetCount = 0;

  for (const p of projects) {
    const urls = [p.heroImage, ...(p.images || [])].filter(Boolean);
    for (const u of urls) {
      if (u.includes('res.cloudinary.com')) cloudinaryAssetCount++;
      else if (u.startsWith('/')) localAssetCount++;
    }
  }

  const publicProjectsDir = path.join(process.cwd(), 'public', 'projects');
  const diskFiles = await walkDir(publicProjectsDir);

  return NextResponse.json({
    cloudinaryConfigured: isConfigured,
    cloudName,
    supabaseConfigured: hasSupabaseAdmin,
    localAssetCount,
    cloudinaryAssetCount,
    localDiskFilesCount: diskFiles.length,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const cleanLocal = Boolean(body?.cleanLocal);

    const { isConfigured } = getCloudinaryConfig();
    if (!isConfigured) {
      return NextResponse.json(
        { success: false, error: 'Cloudinary API credentials missing in .env.local' },
        { status: 400 }
      );
    }

    // Load previously migrated assets map
    const existingMap = new Map<string, string>();
    if (hasSupabaseAdmin && supabaseAdmin) {
      const { data: assets } = await supabaseAdmin
        .from('media_assets')
        .select('original_path, secure_url');
      if (assets) {
        for (const a of assets) {
          if (a.original_path && a.secure_url) {
            existingMap.set(String(a.original_path), String(a.secure_url));
          }
        }
      }
    }

    const sourceProjects = await getAllProjects({ includePrivate: true });
    const projectsToProcess = sourceProjects.length > 0 ? sourceProjects : INITIAL_PROJECTS;

    let uploadedCount = 0;
    let reusedCount = 0;
    let failedCount = 0;
    let cleanedFilesCount = 0;
    const migratedDiskFiles = new Set<string>();
    const errors: string[] = [];

    const migrateUrl = async (url: string | undefined, folder: string): Promise<string | undefined> => {
      if (!url) return url;
      if (url.includes('res.cloudinary.com') || url.startsWith('http://') || url.startsWith('https://')) {
        return url;
      }
      const diskPath = await findPublicFile(url);
      if (existingMap.has(url)) {
        reusedCount++;
        if (diskPath) migratedDiskFiles.add(diskPath);
        return existingMap.get(url);
      }
      if (!diskPath) return url;

      try {
        const buffer = await fs.readFile(diskPath);
        const filename = path.basename(diskPath);
        const res = await uploadBufferToCloudinary({
          buffer,
          filename,
          folder,
          originalPath: url,
        });
        existingMap.set(url, res.secure_url);
        migratedDiskFiles.add(diskPath);
        uploadedCount++;
        return res.secure_url;
      } catch (e: unknown) {
        failedCount++;
        errors.push(`${url}: ${e instanceof Error ? e.message : 'failed'}`);
        return url;
      }
    };

    // 1. Migrate brand logo
    const settings = await getSiteSettings();
    if (settings.logoUrl && settings.logoUrl.startsWith('/')) {
      const newLogo = await migrateUrl(settings.logoUrl, buildCloudinaryFolder('brand'));
      if (newLogo && newLogo !== settings.logoUrl && hasSupabaseAdmin && supabaseAdmin) {
        await supabaseAdmin
          .from('site_config')
          .upsert({ id: 'settings', data: { ...settings, logoUrl: newLogo }, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      }
    }

    // 2. Migrate every project's images into structured folders:
    //    dovetail-architecture/projects/<slug>/hero
    //    dovetail-architecture/projects/<slug>/gallery
    const updatedProjects = [];
    for (const proj of projectsToProcess) {
      const heroFolder = buildCloudinaryFolder('project', proj.slug, 'hero');
      const galleryFolder = buildCloudinaryFolder('project', proj.slug, 'gallery');

      const newHero = (await migrateUrl(proj.heroImage, heroFolder)) || proj.heroImage;
      const newPoster = await migrateUrl(proj.videoPoster, heroFolder);

      // Also discover any extra local images sitting inside public/projects/<slug>/
      const projectDiskDir = path.join(process.cwd(), 'public', 'projects', proj.slug);
      const extraDiskFiles = await walkDir(projectDiskDir);
      const allCandidateUrls = new Set<string>([...(proj.images || [])]);
      for (const f of extraDiskFiles) {
        if (IMAGE_EXTS.has(path.extname(f).toLowerCase())) {
          const rel = '/' + path.relative(path.join(process.cwd(), 'public'), f).replace(/\\/g, '/');
          allCandidateUrls.add(rel);
        }
      }

      const newImages: string[] = [];
      for (const img of allCandidateUrls) {
        const targetFolder = img === proj.heroImage ? heroFolder : galleryFolder;
        const migrated = await migrateUrl(img, targetFolder);
        if (migrated && !newImages.includes(migrated)) newImages.push(migrated);
      }

      const existingItemsMap = new Map(
        (proj.mediaItems || []).map((m) => [m.url, m])
      );

      const newMediaItems = newImages.map((imgUrl, i) => {
        const prev = existingItemsMap.get(imgUrl);
        return (
          prev || {
            id: `m-${i}`,
            url: imgUrl,
            caption: '',
            category: (i === 0 ? 'hero' : 'real') as 'hero' | 'real',
          }
        );
      });

      const updated = {
        ...proj,
        heroImage: newHero,
        videoPoster: newPoster,
        images: newImages,
        mediaItems: newMediaItems,
      };
      updatedProjects.push(updated);

      if (hasSupabaseAdmin && supabaseAdmin) {
        const { error: upsertErr } = await supabaseAdmin.from('projects').upsert(
          {
            slug: updated.slug,
            name: updated.name,
            type: updated.type,
            category: updated.category,
            color: updated.color,
            year: updated.year,
            location: updated.location,
            city: updated.city || null,
            state: updated.state || null,
            country: updated.country || 'India',
            lat: updated.lat,
            lng: updated.lng,
            alt: updated.alt,
            site_area: updated.siteArea || null,
            structure: updated.structure || null,
            lead: updated.lead,
            description: updated.description,
            hero_image: updated.heroImage,
            images: updated.images,
            media_items: updated.mediaItems,
            content_blocks: updated.contentBlocks || [],
            pdf: updated.pdf || null,
            model_3d_url: updated.model3dUrl || null,
            video_url: updated.videoUrl || null,
            video_poster: updated.videoPoster || null,
            video_type: updated.videoType || 'mp4',
            external_link: updated.externalLink || null,
            featured: Boolean(updated.featured),
            published: updated.published !== false,
            publish_status: updated.publishStatus || 'published',
            scheduled_at: updated.scheduledAt || null,
            seo: updated.seo || {},
            sort_order: updated.sortOrder ?? 0,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'slug' }
        );
        if (upsertErr) {
          failedCount++;
          errors.push(`DB upsert ${updated.slug}: ${upsertErr.message}`);
        }
      }
    }

    // 3. Clean up migrated local files & legacy HTML/JSON files inside public/projects if requested
    if (cleanLocal && failedCount === 0) {
      for (const filePath of migratedDiskFiles) {
        // Keep public/logo.png as ultimate offline fallback if desired, clean /projects/*
        if (filePath.includes(`${path.sep}projects${path.sep}`)) {
          try {
            await fs.unlink(filePath);
            cleanedFilesCount++;
          } catch {
            // ignore
          }
        }
      }
      // Also clean legacy static HTML & images_map.json in public/projects
      const publicProjectsDir = path.join(process.cwd(), 'public', 'projects');
      const remaining = await walkDir(publicProjectsDir);
      for (const filePath of remaining) {
        const ext = path.extname(filePath).toLowerCase();
        if (ext === '.html' || path.basename(filePath) === 'images_map.json') {
          try {
            await fs.unlink(filePath);
            cleanedFilesCount++;
          } catch {
            // ignore
          }
        }
      }
    }

    revalidatePath('/', 'layout');
    revalidatePath('/projects');

    return NextResponse.json({
      success: true,
      uploadedCount,
      reusedCount,
      failedCount,
      cleanedFilesCount,
      errors: errors.slice(0, 10),
      projects: updatedProjects,
    });
  } catch (err: unknown) {
    console.error('Cloudinary migrate error:', err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Migration failed' },
      { status: 500 }
    );
  }
}
