import { PutObjectCommand } from '@aws-sdk/client-s3';
import { NextRequest, NextResponse } from 'next/server';
import { noStoreHeaders } from '../_utils/cache';
import { buildPublicObjectUrl, getMissingR2EnvVars, getR2Env, getS3Client } from '../_utils/storage';
import { requireAdmin } from '../_utils/authorize';

function uploadUrl(pathname: string) {
  return buildPublicObjectUrl(pathname);
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const length = Number(request.headers.get('content-length') || 0);
    if (length > 105 * 1024 * 1024) return NextResponse.json({ error: 'Maximum upload is 100 MiB' }, { status: 413 });
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'uploads';
    if (!/^[a-zA-Z0-9_-]+$/.test(folder) || ['config', 'backups'].includes(folder)) {
      return NextResponse.json({ error: 'Invalid upload folder' }, { status: 400 });
    }

    if (!file || file.size === 0) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400, headers: noStoreHeaders },
      );
    }

    if (file.size > 100 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'video/mp4', 'video/quicktime', 'video/webm'].includes(file.type)) {
      return NextResponse.json({ error: 'Choose an image or video under 100 MiB' }, { status: 400 });
    }
    const client = getS3Client();
    if (!client) {
      const missingEnvVars = getMissingR2EnvVars();
      return NextResponse.json(
        {
          error: `Media storage is not configured. Missing environment variables: ${missingEnvVars.join(', ')}.`,
        },
        { status: 500, headers: noStoreHeaders },
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    const filename = `${crypto.randomUUID()}-${safeName}`;
    const pathname = `${folder}/${filename}`;
    const bytes = await file.arrayBuffer();

    const { bucket } = getR2Env();
    await client.send(
      new PutObjectCommand({
        Bucket: bucket!,
        Key: pathname,
        Body: new Uint8Array(bytes),
        ContentType: file.type || 'application/octet-stream',
      }),
    );

    return NextResponse.json({ url: uploadUrl(pathname) }, { headers: noStoreHeaders });
  } catch (err) {
    console.error('[upload error]', err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500, headers: noStoreHeaders });
  }
}
