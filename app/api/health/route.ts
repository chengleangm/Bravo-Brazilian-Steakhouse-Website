import { NextResponse } from 'next/server'
import { getDatabase } from '../../lib/database'
import { getS3Client, getR2Env } from '../admin/_utils/storage'
import { ListObjectsV2Command } from '@aws-sdk/client-s3'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    if (process.env.CONTENT_STORE === 'postgres') await getDatabase().query('SELECT name FROM content_documents LIMIT 1')
    if (process.env.CONTENT_STORE === 'spaces') {
      if (process.env.STORAGE_PROVIDER !== 'spaces') throw new Error('Spaces configuration required')
      // Health checks verify access only and must never initialize or mutate stored content.
      const client = getS3Client()
      if (!client) throw new Error('Storage unavailable')
      await client.send(new ListObjectsV2Command({ Bucket: getR2Env().bucket, Prefix: 'config/', MaxKeys: 1 }))
    }
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
  }
}
