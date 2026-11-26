import { NextResponse } from 'next/server'
import defaultData from '../../../../data/gallery.json'
import { noStoreHeaders, revalidatePublicPages, storageReadErrorResponse } from '../_utils/cache'
import { readBlobJson, writeBlobJson } from '../_utils/storage'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const data = await readBlobJson('gallery', 'data/gallery.json')
    return NextResponse.json(data ?? defaultData, { headers: noStoreHeaders })
  } catch (error) {
    return storageReadErrorResponse(error, request, defaultData)
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    await writeBlobJson('gallery', 'data/gallery.json', body)
    revalidatePublicPages(['/gallery'])
    return NextResponse.json({ ok: true, revalidated: ['/gallery'] }, { headers: noStoreHeaders })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
