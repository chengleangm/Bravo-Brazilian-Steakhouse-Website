import { NextResponse } from 'next/server';
import { noStoreHeaders } from '../_utils/cache';
import { getMissingR2EnvVars } from '../_utils/storage';
import { getDatabase } from '../../../lib/database';

export const dynamic = 'force-dynamic';

export async function GET() {
  const isHosted = process.env.NODE_ENV === 'production';
  const missingEnvVars = getMissingR2EnvVars();
  const hasR2 = missingEnvVars.length === 0;
  let databaseReady = false;
  if (process.env.CONTENT_STORE === 'postgres') {
    try {
      await getDatabase().query('SELECT name FROM content_documents LIMIT 1');
      databaseReady = true;
    } catch { missingEnvVars.push('DATABASE_URL / database migration'); }
  }
  const contentReady = process.env.CONTENT_STORE === 'postgres' ? databaseReady : hasR2;

  return NextResponse.json(
    {
      isHosted,
      contentStorage: contentReady ? 'ready' : isHosted ? 'missing' : 'local',
      mediaStorage: hasR2 ? 'ready' : isHosted ? 'missing' : 'local',
      canSaveContent: process.env.CONTENT_READ_ONLY !== 'true' && (contentReady || (!isHosted && process.env.CONTENT_STORE !== 'postgres')),
      canUploadMedia: process.env.CONTENT_READ_ONLY !== 'true' && hasR2,
      missingEnvVars,
    },
    { headers: noStoreHeaders },
  );
}
