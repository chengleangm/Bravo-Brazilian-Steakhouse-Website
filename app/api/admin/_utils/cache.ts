import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'

export const noStoreHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0, s-maxage=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
}

export function versionedNoStoreHeaders(etag: string) {
  return { ...noStoreHeaders, ETag: etag }
}

export function storageWriteErrorResponse(error: unknown) {
  if (!error || typeof error !== 'object' || !('statusCode' in error)) return null

  const statusCode = error.statusCode
  if (statusCode !== 409 && statusCode !== 428) return null

  const message =
    statusCode === 409
      ? 'This content changed in another admin session. Reload the latest version before saving again.'
      : 'Content version is missing. Reload this editor before saving.'

  return NextResponse.json({ error: message }, { status: statusCode, headers: noStoreHeaders })
}

export function revalidatePublicPages(paths: string[]) {
  for (const path of new Set(paths)) {
    revalidatePath(path)
  }
}

export function storageReadErrorResponse(error: unknown, request: Request, fallbackData: unknown) {
  void request
  void fallbackData
  console.error(
    '[admin content storage] Read failed:',
    error instanceof Error ? error.name : 'UnknownError',
  )

  return NextResponse.json(
    { error: 'Existing content could not be loaded from storage.' },
    { status: 503, headers: noStoreHeaders },
  )
}
