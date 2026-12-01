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

export function getBlobEtag(value: unknown): string {
  const serialized = JSON.stringify(value ?? null) ?? 'null'
  const digest = createHash('sha256').update(serialized).digest('hex')
  return `"${digest}"`
}

export async function withBlobWriteLock<T>(
  key: string,
  expectedEtag: string | null,
  readCurrentEtag: () => Promise<string>,
  write: () => Promise<T>,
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
    if ((await readCurrentEtag()) !== expectedEtag) {
      throw new BlobVersionConflictError()
    }
    return await write()
  } finally {
    release()
    if (locks.get(key) === tail) locks.delete(key)
  }
}
