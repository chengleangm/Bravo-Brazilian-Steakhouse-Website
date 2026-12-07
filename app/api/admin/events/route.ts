import { NextResponse } from 'next/server'
import defaultData from '../../../../data/events.json'
import { noStoreHeaders, revalidatePublicPages, storageReadErrorResponse, storageWriteErrorResponse, versionedNoStoreHeaders } from '../_utils/cache'
import { readBlobJsonWithVersion, writeBlobJson } from '../_utils/storage'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const { value: data, etag } = await readBlobJsonWithVersion('events', 'data/events.json')
    return NextResponse.json(data ?? defaultData, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    return storageReadErrorResponse(error, request, defaultData)
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
      (body.heroShowText !== undefined && typeof body.heroShowText !== 'boolean') ||
      (body.heroOverlayOpacity !== undefined && (typeof body.heroOverlayOpacity !== 'number' || !Number.isFinite(body.heroOverlayOpacity) || body.heroOverlayOpacity < 0 || body.heroOverlayOpacity > 100))) {
      return NextResponse.json({ error: 'Hero text must be on or off, and overlay opacity must be between 0 and 100.' }, { status: 400, headers: noStoreHeaders })
    }
    const etag = await writeBlobJson('events', 'data/events.json', body, request.headers.get('if-match'))
    revalidatePublicPages(['/promotions'])
    return NextResponse.json({ ok: true, revalidated: ['/promotions'] }, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    const concurrencyResponse = storageWriteErrorResponse(error)
    if (concurrencyResponse) return concurrencyResponse
    const message = error instanceof Error ? error.message : 'Failed to save'
    return NextResponse.json({ error: message }, { status: 500, headers: noStoreHeaders })
  }
}
