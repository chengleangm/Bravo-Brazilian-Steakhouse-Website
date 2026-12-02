import { GetObjectCommand } from '@aws-sdk/client-s3'
import { NextRequest } from 'next/server'
import { getR2Env, getS3Client } from '../../api/admin/_utils/storage'

export const dynamic = 'force-dynamic'
const mediaTypes: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  avif: 'image/avif', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ key: string[] }> }) {
  const parts = (await params).key
  const key = parts.join('/')
  if (parts.some(part => !part || part === '.' || part === '..') || /^(config|backups)\//i.test(key)) {
    return new Response('Not found', { status: 404 })
  }
  // Only media is public. Content snapshots and arbitrary bucket objects are private.
  if (!/\.(jpe?g|png|webp|gif|avif|mp4|mov|webm)$/i.test(key)) return new Response('Not found', { status: 404 })
  const client = getS3Client()
  if (!client) return new Response('Storage unavailable', { status: 503 })
  try {
    const result = await client.send(new GetObjectCommand({
      Bucket: getR2Env().bucket, Key: key, Range: request.headers.get('range') || undefined,
    }))
    const headers = new Headers({
      'Content-Type': mediaTypes[key.split('.').pop()!.toLowerCase()],
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "sandbox; default-src 'none'; media-src 'self'",
      'Accept-Ranges': 'bytes',
    })
    if (result.ContentLength !== undefined) headers.set('Content-Length', String(result.ContentLength))
    if (result.ContentRange) headers.set('Content-Range', result.ContentRange)
    if (result.ETag) headers.set('ETag', result.ETag)
    return new Response(result.Body!.transformToWebStream() as ReadableStream, { status: result.ContentRange ? 206 : 200, headers })
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode
    return new Response(status === 404 ? 'Not found' : 'Media unavailable', { status: status === 404 ? 404 : status === 416 ? 416 : 503 })
  }
}
