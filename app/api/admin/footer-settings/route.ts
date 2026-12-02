import { NextResponse } from 'next/server'
import { noStoreHeaders, revalidatePublicPages, storageWriteErrorResponse, versionedNoStoreHeaders } from '../_utils/cache'
import { readBlobJson, readBlobJsonWithVersion, writeBlobJson } from '../_utils/storage'
import {
  createDefaultFooterSettings,
  parseFooterSettings,
  type FooterSettings,
} from '../../../lib/footerSettings'

export const dynamic = 'force-dynamic'

const STORAGE_KEY = 'footer-settings'
const LOCAL_FILE = 'data/footer-settings.json'
const MAX_BODY_BYTES = 64 * 1024

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPhoneNumber(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 32 || !/^\+?[0-9][0-9\s().-]*$/.test(value)) {
    return false
  }
  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

async function loadFooterSettings(): Promise<{ settings: FooterSettings; etag: string }> {
  const { value: stored, etag } = await readBlobJsonWithVersion(STORAGE_KEY, LOCAL_FILE)
  if (stored !== null) {
    const parsed = parseFooterSettings(stored)
    if (!parsed) throw new Error('Stored footer settings are invalid')
    return { settings: parsed, etag }
  }

  const settings = createDefaultFooterSettings()
  const legacyContact = await readBlobJson(
    'contact-information',
    'data/contact-information.json',
  )
  if (legacyContact === null) return { settings, etag }

  const phoneNumber = isRecord(legacyContact) ? legacyContact.phoneNumber : undefined
  if (!isPhoneNumber(phoneNumber)) {
    throw new Error('Stored contact information is invalid')
  }

  settings.phoneNumbers[1] = phoneNumber
  return { settings, etag }
}

function storageErrorResponse(error: unknown) {
  console.error(
    '[footer settings] Storage request failed:',
    error instanceof Error ? error.name : 'UnknownError',
  )
  return NextResponse.json(
    { error: 'Footer settings could not be loaded from persistent storage.' },
    { status: 503, headers: noStoreHeaders },
  )
}

export async function GET() {
  try {
    const { settings, etag } = await loadFooterSettings()
    return NextResponse.json(settings, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    return storageErrorResponse(error)
  }
}

export async function PUT(request: Request) {
  const declaredLength = Number(request.headers.get('content-length') ?? 0)
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Footer settings request is too large.' },
      { status: 413, headers: noStoreHeaders },
    )
  }

  let body: unknown
  try {
    const rawBody = await request.text()
    if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Footer settings request is too large.' },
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

  const settings = parseFooterSettings(body)
  if (!settings) {
    return NextResponse.json(
      { error: 'Footer settings contain invalid values or unsafe links.' },
      { status: 400, headers: noStoreHeaders },
    )
  }

  try {
    await loadFooterSettings()
    const etag = await writeBlobJson(STORAGE_KEY, LOCAL_FILE, settings, request.headers.get('if-match'))

    const persisted = parseFooterSettings(await readBlobJson(STORAGE_KEY, LOCAL_FILE))
    if (!persisted || JSON.stringify(persisted) !== JSON.stringify(settings)) {
      throw new Error('Saved footer settings could not be confirmed')
    }

    revalidatePublicPages([
      '/',
      '/about',
      '/menu',
      '/contact',
      '/location',
      '/gallery',
      '/catering',
      '/promotions',
    ])
    return NextResponse.json({ ok: true, settings: persisted }, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    const concurrencyResponse = storageWriteErrorResponse(error)
    if (concurrencyResponse) return concurrencyResponse
    return storageErrorResponse(error)
  }
}
