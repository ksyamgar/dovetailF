import { NextResponse } from 'next/server';
import { uploadBufferToCloudinary } from '@/lib/cloudinary/server';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'dovetail/uploads';
    const resourceType = (formData.get('resourceType') as 'image' | 'video' | 'raw' | 'auto') || 'auto';

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadBufferToCloudinary({
      buffer,
      filename: file.name,
      mimeType: file.type,
      folder,
      resourceType,
    });

    return NextResponse.json({
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      format: result.format,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Upload failed';
    console.error('Cloudinary upload error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
