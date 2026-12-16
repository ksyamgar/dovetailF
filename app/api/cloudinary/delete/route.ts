import { NextResponse } from 'next/server';
import { deleteFromCloudinary } from '@/lib/cloudinary/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { url, publicId, resourceType } = body as {
      url?: string;
      publicId?: string;
      resourceType?: 'image' | 'video' | 'raw';
    };

    const result = await deleteFromCloudinary({ url, publicId, resourceType });
    if (!result.deleted) {
      return NextResponse.json(
        { success: false, error: result.error || 'Could not delete asset' },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, publicId: result.publicId });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Delete failed' },
      { status: 500 }
    );
  }
}
