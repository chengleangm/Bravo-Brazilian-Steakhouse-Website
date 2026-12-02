let nextAdminReadId = 0
const adminContentVersions = new Map<string, string>()

export async function fetchAdminJson<T>(url: string): Promise<T> {
  const requestId = String(++nextAdminReadId)
  window.dispatchEvent(
    new CustomEvent('admin-storage-read-started', { detail: requestId }),
  )

  try {
    const response = await fetch(url, {
      cache: 'no-store',
      headers: { 'X-Admin-Editor': '1' },
    })

    if (!response.ok) {
      if (response.status >= 500) {
        window.dispatchEvent(new Event('admin-storage-read-failed'))
      }
      throw new Error(`Could not load admin content (${response.status})`)
    }

    const etag = response.headers.get('etag')
    if (!etag) throw new Error('Could not load the current content version. Reload this editor.')
    adminContentVersions.set(url, etag)
    return (await response.json()) as T
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('Could not load admin content')) {
      window.dispatchEvent(new Event('admin-storage-read-failed'))
    }
    throw error
  } finally {
    window.dispatchEvent(
      new CustomEvent('admin-storage-read-completed', { detail: requestId }),
    )
  }
}

export async function saveAdminJson(url: string, init: RequestInit): Promise<Response> {
  const etag = adminContentVersions.get(url)
  if (!etag) throw new Error('Content version is unavailable. Reload this editor before saving.')

  const headers = new Headers(init.headers)
  headers.set('If-Match', etag)
  const response = await fetch(url, { ...init, method: 'PUT', headers, cache: 'no-store' })

  if (response.status === 409 || response.status === 428) {
    adminContentVersions.delete(url)
    const payload = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(payload?.error ?? 'This content changed. Reload the latest version before saving.')
  }

  if (response.ok) {
    const nextEtag = response.headers.get('etag')
    if (!nextEtag) {
      adminContentVersions.delete(url)
      throw new Error('The saved content version could not be confirmed. Reload before saving again.')
    }
    adminContentVersions.set(url, nextEtag)
  }

  return response
}
