import { createHash } from 'node:crypto'

type BlobWriteLockRegistry = typeof globalThis & {
  __bravoBlobWriteLocks?: Map<string, Promise<void>>
}

export class BlobVersionConflictError extends Error {
  readonly statusCode = 409

  constructor() {
    super('This content changed in another admin session. Reload the latest version before saving again.')
    this.name = 'BlobVersionConflictError'
  }
}

export class BlobVersionRequiredError extends Error {
  readonly statusCode = 428

  constructor() {
    super('Content version is missing. Reload this editor before saving.')
    this.name = 'BlobVersionRequiredError'
  }
}

export type BlobVersion = {
  etag: string
  objectExists?: boolean
  storageEtag?: string
}

export function getBlobEtag(value: unknown): string {
  const serialized = JSON.stringify(value ?? null) ?? 'null'
  const digest = createHash('sha256').update(serialized).digest('hex')
  return `"${digest}"`
}

export function isBlobConditionalWriteConflict(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const candidate = error as {
    name?: unknown
    Code?: unknown
    code?: unknown
    $metadata?: { httpStatusCode?: unknown }
  }
  const names = [candidate.name, candidate.Code, candidate.code]
  return (
    names.includes('PreconditionFailed') ||
    names.includes('ConditionalRequestConflict') ||
    candidate.$metadata?.httpStatusCode === 409 ||
    candidate.$metadata?.httpStatusCode === 412
  )
}

export async function withBlobWriteLock<T>(
  key: string,
  expectedEtag: string | null,
  readCurrentVersion: () => Promise<BlobVersion>,
  write: (version: BlobVersion) => Promise<T>,
): Promise<T> {
  if (!expectedEtag) throw new BlobVersionRequiredError()

  const registry = globalThis as BlobWriteLockRegistry
  const locks = registry.__bravoBlobWriteLocks ?? new Map<string, Promise<void>>()
  registry.__bravoBlobWriteLocks = locks

  const previous = locks.get(key) ?? Promise.resolve()
  let release!: () => void
  const current = new Promise<void>((resolve) => {
    release = resolve
  })
  const tail = previous.then(() => current)
  locks.set(key, tail)

  await previous
  try {
    const currentVersion = await readCurrentVersion()
    if (currentVersion.etag !== expectedEtag) {
      throw new BlobVersionConflictError()
    }
    return await write(currentVersion)
  } finally {
    release()
    if (locks.get(key) === tail) locks.delete(key)
  }
}
