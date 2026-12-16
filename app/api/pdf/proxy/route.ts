import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCloudinaryConfig, extractCloudinaryAssetInfo } from '@/lib/cloudinary/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get('url');

  if (!targetUrl || !targetUrl.startsWith('https://res.cloudinary.com/')) {
    return NextResponse.json({ error: 'Invalid PDF URL' }, { status: 400 });
  }

  try {
    // 1. Try direct fetch first
    let res = await fetch(targetUrl, { cache: 'no-store' });

    // 2. If Cloudinary blocks public raw PDF delivery (401 deny or ACL failure), use signed private_download_url
    if (!res.ok && res.status === 401) {
      const { cloudName, apiKey, apiSecret, isConfigured } = getCloudinaryConfig();
      const info = extractCloudinaryAssetInfo(targetUrl);
      if (isConfigured && info) {
        const timestamp = Math.floor(Date.now() / 1000);
        const expiresAt = timestamp + 300;
        const toSign = `expires_at=${expiresAt}&public_id=${info.publicId}&timestamp=${timestamp}&type=upload${apiSecret}`;
        const signature = crypto.createHash('sha1').update(toSign).digest('hex');

        const downloadApi = `https://api.cloudinary.com/v1_1/${cloudName}/${info.resourceType}/download?api_key=${apiKey}&public_id=${encodeURIComponent(
          info.publicId
        )}&type=upload&timestamp=${timestamp}&expires_at=${expiresAt}&signature=${signature}`;

        res = await fetch(downloadApi, { cache: 'no-store' });
      }
    }

    if (!res.ok) {
      return NextResponse.json(
        { error: `Failed to load PDF (${res.status})` },
        { status: res.status }
      );
    }

    const buffer = await res.arrayBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="document.pdf"',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'PDF proxy error' },
      { status: 500 }
    );
  }
}
