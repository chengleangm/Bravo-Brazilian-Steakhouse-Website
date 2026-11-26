let nextAdminReadId = 0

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

    return response.json() as Promise<T>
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
