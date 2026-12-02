import { NextResponse } from 'next/server'
import {
  createDefaultBusinessInformation,
  parseBusinessInformation,
  readLegacyBusinessDefaults,
  type BusinessInformation,
} from '../../../lib/businessInformation'
import { noStoreHeaders, revalidatePublicPages, storageReadErrorResponse, storageWriteErrorResponse, versionedNoStoreHeaders } from '../_utils/cache'
import { readBlobJson, readBlobJsonWithVersion, writeBlobJson } from '../_utils/storage'

export const dynamic = 'force-dynamic'

const LOCAL_FILE = 'data/contact-information.json'
const FOOTER_LOCAL_FILE = 'data/footer-settings.json'
const STORAGE_KEY = 'contact-information'
const FOOTER_STORAGE_KEY = 'footer-settings'
const MAX_BODY_BYTES = 64 * 1024

async function loadCurrentBusinessInformation() {
  const [stored, footerSettings] = await Promise.all([
    readBlobJsonWithVersion(STORAGE_KEY, LOCAL_FILE),
    readBlobJson(FOOTER_STORAGE_KEY, FOOTER_LOCAL_FILE),
  ])
  const information =
    stored.value === null
      ? createDefaultBusinessInformation(footerSettings)
      : readLegacyBusinessDefaults(footerSettings, stored.value)

  return { ...stored, information }
}

function responseData(information: BusinessInformation) {
  return {
    ...information,
    phoneNumber: information.phoneNumbers[1] ?? information.phoneNumbers[0] ?? '',
  }
}

export async function GET(request: Request) {
  try {
    const { information, etag } = await loadCurrentBusinessInformation()
    return NextResponse.json(responseData(information), { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    return storageReadErrorResponse(error, request, responseData(createDefaultBusinessInformation()))
  }
}

export async function PUT(request: Request) {
  const declaredLength = Number(request.headers.get('content-length') ?? 0)
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Business information request is too large.' },
      { status: 413, headers: noStoreHeaders },
    )
  }

  let body: unknown
  try {
    const rawBody = await request.text()
    if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Business information request is too large.' },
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

  try {
    const current = await loadCurrentBusinessInformation()
    const legacyPhone =
      typeof body === 'object' &&
      body !== null &&
      !Array.isArray(body) &&
      !('phoneNumbers' in body) &&
      'phoneNumber' in body
    let information: BusinessInformation | null

    if (legacyPhone) {
      const defaults = current.information
      information = parseBusinessInformation(body, defaults)
    } else {
      information = parseBusinessInformation(body)
    }

    if (!information) {
      return NextResponse.json(
        { error: 'Business information contains invalid values or unsafe links.' },
        { status: 400, headers: noStoreHeaders },
      )
    }

    const etag = await writeBlobJson(
      STORAGE_KEY,
      LOCAL_FILE,
      information,
      request.headers.get('if-match'),
    )
    const persistedValue = await readBlobJson(STORAGE_KEY, LOCAL_FILE)
    const persisted = parseBusinessInformation(persistedValue, current.information)
    if (!persisted || JSON.stringify(persisted) !== JSON.stringify(information)) {
      throw new Error('Saved business information could not be confirmed')
    }

    const paths = ['/', '/about', '/contact', '/location', '/catering']
    revalidatePublicPages(paths)
    return NextResponse.json(
      { ok: true, data: responseData(persisted), revalidated: paths },
      { headers: versionedNoStoreHeaders(etag) },
    )
  } catch (error) {
    const concurrencyResponse = storageWriteErrorResponse(error)
    if (concurrencyResponse) return concurrencyResponse
    console.error(
      '[admin business information] Save failed:',
      error instanceof Error ? error.name : 'UnknownError',
    )
    return NextResponse.json(
      { error: 'Business information could not be saved and confirmed in persistent storage.' },
      { status: 503, headers: noStoreHeaders },
    )
  }
}
