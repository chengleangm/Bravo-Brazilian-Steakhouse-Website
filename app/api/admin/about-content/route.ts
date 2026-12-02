import { NextResponse } from 'next/server'
import { createDefaultAboutContent, parseAboutContent } from '../../../lib/aboutContent'
import { noStoreHeaders, revalidatePublicPages, storageReadErrorResponse, storageWriteErrorResponse, versionedNoStoreHeaders } from '../_utils/cache'
import { readBlobJson, readBlobJsonWithVersion, writeBlobJson } from '../_utils/storage'

export const dynamic = 'force-dynamic'

const STORAGE_KEY = 'about-content'
const LOCAL_FILE = 'data/about-content.json'
const MAX_BODY_BYTES = 64 * 1024

export async function GET(request: Request) {
  try {
    const { value, etag } = await readBlobJsonWithVersion(STORAGE_KEY, LOCAL_FILE)
    if (value === null) {
      return NextResponse.json(createDefaultAboutContent(), { headers: versionedNoStoreHeaders(etag) })
    }

    const content = parseAboutContent(value)
    if (!content) throw new Error('Stored About content is invalid')
    return NextResponse.json(content, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    return storageReadErrorResponse(error, request, createDefaultAboutContent())
  }
}

export async function PUT(request: Request) {
  const declaredLength = Number(request.headers.get('content-length') ?? 0)
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'About content request is too large.' },
      { status: 413, headers: noStoreHeaders },
    )
  }

  let body: unknown
  try {
    const rawBody = await request.text()
    if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'About content request is too large.' },
        { status: 413, headers: noStoreHeaders },
      )
    }
    body = JSON.parse(rawBody)
  } catch {
    return NextResponse.json(
      { error: 'Request body must be valid JSON.' },
      { status: 400, headers: noStoreHeaders },
    )
  }

  const content = parseAboutContent(body)
  if (!content) {
    return NextResponse.json(
      { error: 'About content contains invalid values.' },
      { status: 400, headers: noStoreHeaders },
    )
  }

  try {
    const etag = await writeBlobJson(
      STORAGE_KEY,
      LOCAL_FILE,
      content,
      request.headers.get('if-match'),
    )
    const persisted = parseAboutContent(await readBlobJson(STORAGE_KEY, LOCAL_FILE))
    if (!persisted || JSON.stringify(persisted) !== JSON.stringify(content)) {
      throw new Error('Saved About content could not be confirmed')
    }

    revalidatePublicPages(['/about'])
    return NextResponse.json(
      { ok: true, content: persisted, revalidated: ['/about'] },
      { headers: versionedNoStoreHeaders(etag) },
    )
  } catch (error) {
    const concurrencyResponse = storageWriteErrorResponse(error)
    if (concurrencyResponse) return concurrencyResponse
    console.error(
      '[admin About content] Save failed:',
      error instanceof Error ? error.name : 'UnknownError',
    )
    return NextResponse.json(
      { error: 'About content could not be saved and confirmed in persistent storage.' },
      { status: 503, headers: noStoreHeaders },
    )
  }
}
