import { NextResponse } from 'next/server'
import { noStoreHeaders, revalidatePublicPages, storageReadErrorResponse, storageWriteErrorResponse, versionedNoStoreHeaders } from '../_utils/cache'
import { readBlobJson, readBlobJsonWithVersion, writeBlobJson } from '../_utils/storage'

export const dynamic = 'force-dynamic'

const LOCAL_DEFAULT_PHONE = '+855 78 938 333'
const LOCAL_FILE = 'data/contact-information.json'
const STORAGE_KEY = 'contact-information'

function isPhoneNumber(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 32 || !/^\+?[0-9][0-9\s().-]*$/.test(value)) {
    return false
  }

  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

function getStoredPhoneNumber(data: unknown): string | null {
  if (!data || typeof data !== 'object' || !('phoneNumber' in data)) return null
  const phoneNumber = data.phoneNumber
  return isPhoneNumber(phoneNumber) ? phoneNumber : null
}

export async function GET(request: Request) {
  try {
    const { value: data, etag } = await readBlobJsonWithVersion(STORAGE_KEY, LOCAL_FILE)
    if (data === null) {
      return NextResponse.json({ phoneNumber: LOCAL_DEFAULT_PHONE }, { headers: versionedNoStoreHeaders(etag) })
    }

    const phoneNumber = getStoredPhoneNumber(data)
    if (!phoneNumber) throw new Error('Stored contact information is invalid')

    return NextResponse.json({ phoneNumber }, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    return storageReadErrorResponse(error, request, { phoneNumber: LOCAL_DEFAULT_PHONE })
  }
}

export async function PUT(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 })
  }

  const phoneNumber =
    body && typeof body === 'object' && 'phoneNumber' in body ? body.phoneNumber : undefined
  if (!isPhoneNumber(phoneNumber)) {
    return NextResponse.json(
      { error: 'Enter a valid phone number with 7 to 15 digits.' },
      { status: 400 },
    )
  }

  try {
    const current = await readBlobJson(STORAGE_KEY, LOCAL_FILE)
    if (current !== null && !getStoredPhoneNumber(current)) {
      throw new Error('Stored contact information is invalid')
    }

    const etag = await writeBlobJson(STORAGE_KEY, LOCAL_FILE, { phoneNumber }, request.headers.get('if-match'))

    const persisted = await readBlobJson(STORAGE_KEY, LOCAL_FILE)
    if (getStoredPhoneNumber(persisted) !== phoneNumber) {
      throw new Error('Saved contact information could not be confirmed')
    }

    const paths = ['/', '/contact']
    revalidatePublicPages(paths)
    return NextResponse.json({ ok: true, phoneNumber }, { headers: versionedNoStoreHeaders(etag) })
  } catch (error) {
    const concurrencyResponse = storageWriteErrorResponse(error)
    if (concurrencyResponse) return concurrencyResponse
    console.error(
      '[admin contact information] Save failed:',
      error instanceof Error ? error.name : 'UnknownError',
    )
    return NextResponse.json(
      { error: 'Phone number could not be saved and confirmed in persistent storage.' },
      { status: 503, headers: noStoreHeaders },
    )
  }
}
