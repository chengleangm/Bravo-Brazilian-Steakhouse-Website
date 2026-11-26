import { NextResponse } from 'next/server'
import defaultData from '../../../../data/page-images.json'
import { noStoreHeaders, revalidatePublicPages, storageReadErrorResponse } from '../_utils/cache'
import { readBlobJson, writeBlobJson } from '../_utils/storage'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const data = await readBlobJson('page-images', 'data/page-images.json')
    return NextResponse.json(data ?? defaultData, { headers: noStoreHeaders })
  } catch (error) {
    return storageReadErrorResponse(error, request, defaultData)
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    await writeBlobJson('page-images', 'data/page-images.json', body)
    const paths = ['/', '/about', '/menu', '/promotions', '/catering', '/gallery']
    revalidatePublicPages(paths)
    return NextResponse.json({ ok: true, revalidated: paths }, { headers: noStoreHeaders })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
