import { NextResponse } from 'next/server'
import defaultData from '../../../../data/page-images.json'
import { noStoreHeaders, revalidatePublicPages, storageReadErrorResponse, storageWriteErrorResponse, versionedNoStoreHeaders } from '../_utils/cache'
import { readBlobJsonWithVersion, writeBlobJson } from '../_utils/storage'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const { value: data, etag } = await readBlobJsonWithVersion('page-images', 'data/page-images.json')
    return NextResponse.json(data ?? defaultData, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    return storageReadErrorResponse(error, request, defaultData)
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const etag = await writeBlobJson('page-images', 'data/page-images.json', body, request.headers.get('if-match'))
    const paths = ['/', '/about', '/menu', '/promotions', '/catering', '/gallery']
    revalidatePublicPages(paths)
    return NextResponse.json({ ok: true, revalidated: paths }, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    const concurrencyResponse = storageWriteErrorResponse(error)
    if (concurrencyResponse) return concurrencyResponse
    const message = error instanceof Error ? error.message : 'Failed to save'
    return NextResponse.json({ error: message }, { status: 500, headers: noStoreHeaders })
  }
}
