import crypto from 'crypto';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  resource_type: string;
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
}

export interface CloudinaryUsageInfo {
  configured: boolean;
  plan: string;
  creditsUsed: number;
  creditsLimit: number;
  storageBytes: number;
  storageLimitBytes: number;
  bandwidthBytes: number;
  bandwidthLimitBytes: number;
  objectsCount: number;
  error?: string;
}

export const CLOUDINARY_ROOT = 'dovetail-architecture';

export function buildCloudinaryFolder(
  scope: 'brand' | 'project' | 'blog' | 'pages' | 'uploads',
  slug?: string,
  sub?: 'hero' | 'gallery' | 'pdfs' | 'models' | 'videos' | 'seo'
): string {
  if (scope === 'brand') return `${CLOUDINARY_ROOT}/brand`;
  if (scope === 'pages') return `${CLOUDINARY_ROOT}/pages/${slug || 'general'}`;
  if (scope === 'project') {
    const cleanSlug = (slug || 'misc').replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
    return sub
      ? `${CLOUDINARY_ROOT}/projects/${cleanSlug}/${sub}`
      : `${CLOUDINARY_ROOT}/projects/${cleanSlug}`;
  }
  if (scope === 'blog') {
    const cleanSlug = (slug || 'general').replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
    return sub
      ? `${CLOUDINARY_ROOT}/blog/${cleanSlug}/${sub}`
      : `${CLOUDINARY_ROOT}/blog/${cleanSlug}`;
  }
  return `${CLOUDINARY_ROOT}/uploads`;
}

export function getCloudinaryConfig() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '';
  const apiKey = process.env.CLOUDINARY_API_KEY || '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET || '';
  const isConfigured = Boolean(
    cloudName &&
      apiKey &&
      apiSecret &&
      !apiKey.includes('your-cloudinary') &&
      !apiSecret.includes('your-cloudinary')
  );
  return { cloudName, apiKey, apiSecret, isConfigured };
}

export function extractCloudinaryAssetInfo(url: string): {
  publicId: string;
  resourceType: 'image' | 'video' | 'raw';
} | null {
  if (!url || !url.includes('res.cloudinary.com')) return null;
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    // Format: /<cloud_name>/<resource_type>/upload/[transformations/][v12345/]<public_id>[.<ext>]
    const uploadIdx = parts.indexOf('upload');
    if (uploadIdx < 1 || uploadIdx + 1 >= parts.length) return null;

    const rType = parts[uploadIdx - 1];
    const resourceType: 'image' | 'video' | 'raw' =
      rType === 'video' ? 'video' : rType === 'raw' ? 'raw' : 'image';

    let rest = parts.slice(uploadIdx + 1);
    // Strip version segment (v123456789) if present; skip any transformation segments before version
    const versionIdx = rest.findIndex((seg) => /^v\d+$/.test(seg));
    if (versionIdx !== -1) {
      rest = rest.slice(versionIdx + 1);
    }
    if (rest.length === 0) return null;

    const joined = decodeURIComponent(rest.join('/'));
    // For raw files (PDF, GLB), Cloudinary keeps the extension inside public_id; for image/video, strip extension
    const publicId =
      resourceType === 'raw' ? joined : joined.replace(/\.[^/.]+$/, '');

    return { publicId, resourceType };
  } catch {
    return null;
  }
}

export async function uploadBufferToCloudinary(params: {
  buffer: Buffer;
  filename: string;
  mimeType?: string;
  folder?: string;
  resourceType?: 'image' | 'video' | 'raw' | 'auto';
  publicId?: string;
  originalPath?: string;
}): Promise<CloudinaryUploadResult> {
  const { cloudName, apiKey, apiSecret, isConfigured } = getCloudinaryConfig();
  if (!isConfigured) {
    throw new Error('Cloudinary API credentials are not configured in .env.local');
  }

  const ext = params.filename.split('.').pop()?.toLowerCase() || '';
  let resourceType = params.resourceType || 'auto';
  if (resourceType === 'auto') {
    if (ext === 'pdf' || ext === 'glb' || ext === 'gltf') {
      resourceType = 'raw';
    } else if (['mp4', 'webm', 'mov'].includes(ext)) {
      resourceType = 'video';
    } else {
      resourceType = 'image';
    }
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = params.folder || `${CLOUDINARY_ROOT}/uploads`;
  const convertToWebp = resourceType === 'image' && ext !== 'svg' && ext !== 'webp';

  const signParams: Record<string, string | number> = {
    folder,
    ...(convertToWebp ? { format: 'webp', quality: 'auto:good' } : {}),
    timestamp,
  };
  if (params.publicId) {
    signParams.public_id = params.publicId;
  }

  const toSign = Object.keys(signParams)
    .sort()
    .map((k) => `${k}=${signParams[k]}`)
    .join('&');

  const signature = crypto
    .createHash('sha1')
    .update(`${toSign}${apiSecret}`)
    .digest('hex');

  const form = new FormData();
  const blob = new Blob([new Uint8Array(params.buffer)], {
    type: params.mimeType || 'application/octet-stream',
  });
  form.append('file', blob, params.filename);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  if (convertToWebp) {
    form.append('format', 'webp');
    form.append('quality', 'auto:good');
  }
  if (params.publicId) {
    form.append('public_id', params.publicId);
  }
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
  const res = await fetch(endpoint, { method: 'POST', body: form });
  const json = await res.json();

  if (!res.ok || json.error) {
    throw new Error(json?.error?.message || `Cloudinary upload failed (${res.status})`);
  }

  const result: CloudinaryUploadResult = {
    secure_url: json.secure_url,
    public_id: json.public_id,
    resource_type: json.resource_type || resourceType,
    format: json.format || ext,
    bytes: json.bytes || params.buffer.length,
    width: json.width,
    height: json.height,
  };

  if (hasSupabaseAdmin && supabaseAdmin) {
    await supabaseAdmin.from('media_assets').upsert(
      {
        public_id: result.public_id,
        secure_url: result.secure_url,
        resource_type: result.resource_type,
        format: result.format || null,
        folder,
        bytes: result.bytes || 0,
        width: result.width || null,
        height: result.height || null,
        original_path: params.originalPath || null,
      },
      { onConflict: 'public_id' }
    );
  }

  return result;
}

export async function deleteFromCloudinary(params: {
  url?: string;
  publicId?: string;
  resourceType?: 'image' | 'video' | 'raw';
}): Promise<{ deleted: boolean; publicId?: string; error?: string }> {
  const { cloudName, apiKey, apiSecret, isConfigured } = getCloudinaryConfig();
  let publicId = params.publicId;
  let resourceType = params.resourceType;

  if (!publicId && params.url) {
    const info = extractCloudinaryAssetInfo(params.url);
    if (!info) {
      return { deleted: false, error: 'Not a Cloudinary asset URL' };
    }
    publicId = info.publicId;
    resourceType = resourceType || info.resourceType;
  }

  if (!publicId) {
    return { deleted: false, error: 'Missing publicId' };
  }

  resourceType = resourceType || 'image';

  if (isConfigured) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const toSign = `invalidate=true&public_id=${publicId}&timestamp=${timestamp}`;
      const signature = crypto
        .createHash('sha1')
        .update(`${toSign}${apiSecret}`)
        .digest('hex');

      const form = new FormData();
      form.append('public_id', publicId);
      form.append('timestamp', String(timestamp));
      form.append('invalidate', 'true');
      form.append('api_key', apiKey);
      form.append('signature', signature);

      const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`;
      const res = await fetch(endpoint, { method: 'POST', body: form });
      const json = await res.json();

      // If image destroy returned 'not found' and original was raw (or vice-versa), try fallback resource type
      if (json?.result === 'not found' && resourceType === 'image') {
        const rawForm = new FormData();
        rawForm.append('public_id', publicId);
        rawForm.append('timestamp', String(timestamp));
        rawForm.append('invalidate', 'true');
        rawForm.append('api_key', apiKey);
        rawForm.append('signature', signature);
        await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/raw/destroy`, {
          method: 'POST',
          body: rawForm,
        });
      }
    } catch (err) {
      return {
        deleted: false,
        publicId,
        error: err instanceof Error ? err.message : 'Cloudinary destroy failed',
      };
    }
  }

  if (hasSupabaseAdmin && supabaseAdmin) {
    await supabaseAdmin.from('media_assets').delete().eq('public_id', publicId);
  }

  return { deleted: true, publicId };
}

export async function deleteMultipleCloudinaryUrls(urls: (string | undefined)[]): Promise<number> {
  const uniqueUrls = Array.from(
    new Set(urls.filter((u): u is string => Boolean(u && u.includes('res.cloudinary.com'))))
  );
  let deletedCount = 0;
  for (const url of uniqueUrls) {
    const res = await deleteFromCloudinary({ url });
    if (res.deleted) deletedCount++;
  }
  return deletedCount;
}

export async function getCloudinaryUsage(): Promise<CloudinaryUsageInfo> {
  const { cloudName, apiKey, apiSecret, isConfigured } = getCloudinaryConfig();
  // Cloudinary Free Plan = 25 Credits/mo (~25 GB storage or 25 GB bandwidth)
  const FREE_CREDITS = 25;
  const FREE_BYTES = 25 * 1024 * 1024 * 1024;

  if (!isConfigured) {
    return {
      configured: false,
      plan: 'Free (25 Credits)',
      creditsUsed: 0,
      creditsLimit: FREE_CREDITS,
      storageBytes: 0,
      storageLimitBytes: FREE_BYTES,
      bandwidthBytes: 0,
      bandwidthLimitBytes: FREE_BYTES,
      objectsCount: 0,
      error: 'Cloudinary keys missing in .env.local',
    };
  }

  try {
    const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/usage`, {
      headers: { Authorization: `Basic ${auth}` },
      cache: 'no-store',
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || `Usage API ${res.status}`);
    }

    return {
      configured: true,
      plan: String(json.plan || 'Free'),
      creditsUsed: Number(json?.credits?.usage || 0),
      creditsLimit: Number(json?.credits?.limit || FREE_CREDITS),
      storageBytes: Number(json?.storage?.usage || 0),
      storageLimitBytes: Number(json?.storage?.limit || FREE_BYTES),
      bandwidthBytes: Number(json?.bandwidth?.usage || 0),
      bandwidthLimitBytes: Number(json?.bandwidth?.limit || FREE_BYTES),
      objectsCount: Number(json?.objects?.usage || 0),
    };
  } catch (err) {
    return {
      configured: true,
      plan: 'Free (25 Credits)',
      creditsUsed: 0,
      creditsLimit: FREE_CREDITS,
      storageBytes: 0,
      storageLimitBytes: FREE_BYTES,
      bandwidthBytes: 0,
      bandwidthLimitBytes: FREE_BYTES,
      objectsCount: 0,
      error: err instanceof Error ? err.message : 'Unable to fetch Cloudinary usage',
    };
  }
}
