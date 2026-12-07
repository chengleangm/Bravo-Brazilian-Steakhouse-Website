import { NextResponse } from 'next/server'
import { validCateringContent } from '../../../lib/cateringContent'
import defaultData from '../../../../data/catering-content.json'
import { noStoreHeaders, revalidatePublicPages, storageReadErrorResponse, storageWriteErrorResponse, versionedNoStoreHeaders } from '../_utils/cache'
import { readBlobJsonWithVersion, writeBlobJson } from '../_utils/storage'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const { value: data, etag } = await readBlobJsonWithVersion('catering-content', 'data/catering-content.json')
    return NextResponse.json(data ?? defaultData, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    return storageReadErrorResponse(error, request, defaultData)
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    if (!validCateringContent(body)) return NextResponse.json({ error: 'Each package needs a name, price, positive minimum guest count and valid included items.' }, { status: 400, headers: noStoreHeaders })
    const etag = await writeBlobJson('catering-content', 'data/catering-content.json', body, request.headers.get('if-match'))
    revalidatePublicPages(['/catering'])
    return NextResponse.json({ ok: true, revalidated: ['/catering'] }, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    const concurrencyResponse = storageWriteErrorResponse(error)
    if (concurrencyResponse) return concurrencyResponse
    const message = error instanceof Error ? error.message : 'Failed to save'
    return NextResponse.json({ error: message }, { status: 500, headers: noStoreHeaders })
  }
}
