import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { S3Client, ListObjectsV2Command, GetObjectCommand, PutObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3'

export type ObjectMetadata = { Metadata?: Record<string, string>; CacheControl?: string; ContentDisposition?: string; ContentEncoding?: string; ContentLanguage?: string }
export type Entry = { key: string; hash: string; size: number; contentType: string; metadata?: ObjectMetadata; origin: 'remote' | 'public' | 'data' }
function objectMetadata(value: ObjectMetadata): ObjectMetadata {
  return Object.fromEntries(Object.entries({ Metadata: value.Metadata && Object.keys(value.Metadata).length ? value.Metadata : undefined, CacheControl: value.CacheControl, ContentDisposition: value.ContentDisposition, ContentEncoding: value.ContentEncoding, ContentLanguage: value.ContentLanguage }).filter(([,v]) => v !== undefined))
}
export type Snapshot = { version: 1; createdAt: string; source: string; entries: Entry[]; documents: Record<string, unknown>; revisions?: unknown[] }
export const hash = (data: Uint8Array | string) => createHash('sha256').update(data).digest('hex')

type QueryExecutor = (sql: string, values?: unknown[]) => Promise<unknown>
type ContentRevision = { name: string; body: unknown; saved_at: string }

export async function restoreDatabaseSnapshot(
  query: QueryExecutor,
  documents: Record<string, unknown>,
  revisions: ContentRevision[],
  restoreHistory: boolean,
) {
  for (const [name, body] of Object.entries(documents)) {
    await query('INSERT INTO content_documents (name, body) VALUES ($1, $2::jsonb)', [name, JSON.stringify(body)])
  }
  if (restoreHistory) await query('DELETE FROM content_revisions')
  for (const revision of revisions) {
    await query('INSERT INTO content_revisions (name, body, saved_at) VALUES ($1, $2::jsonb, $3)', [revision.name, JSON.stringify(revision.body), revision.saved_at])
  }
}

export function objectStore(prefix: 'R2' | 'SPACES' | 'BACKUP') {
  const bucket = process.env[`${prefix}_BUCKET`] || process.env[`${prefix}_BUCKET_NAME`]
  const endpoint = process.env[`${prefix}_ENDPOINT`]
  const accessKeyId = process.env[`${prefix}_ACCESS_KEY_ID`]
  const secretAccessKey = process.env[`${prefix}_SECRET_ACCESS_KEY`]
  if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) throw new Error(`${prefix} credentials incomplete`)
  const client = new S3Client({ endpoint, region: process.env[`${prefix}_REGION`] || (prefix === 'R2' ? 'auto' : 'sgp1'), credentials: { accessKeyId, secretAccessKey, sessionToken: process.env[`${prefix}_SESSION_TOKEN`] }, forcePathStyle: true })
  return { client, bucket, endpoint }
}

export async function inventory(store: ReturnType<typeof objectStore>) {
  const objects: { key: string; etag?: string; size?: number }[] = []
  let token: string | undefined
  do {
    const page = await store.client.send(new ListObjectsV2Command({ Bucket: store.bucket, ContinuationToken: token }))
    for (const item of page.Contents || []) if (item.Key) objects.push({ key: item.Key, etag: item.ETag, size: item.Size })
    token = page.IsTruncated ? page.NextContinuationToken : undefined
  } while (token)
  return objects.sort((a, b) => a.key.localeCompare(b.key))
}

type SnapshotObject = { key: string; lastModified?: Date }

export function expiredSnapshotPrefixes(
  objects: SnapshotObject[],
  cutoff: Date,
  currentPrefix: string,
): string[] {
  const activePrefix = currentPrefix.endsWith('/') ? currentPrefix : `${currentPrefix}/`
  const snapshots = new Map<string, number>()

  for (const object of objects) {
    if (!object.key.startsWith('snapshots/')) continue
    const snapshotName = object.key.slice('snapshots/'.length).split('/')[0]
    if (!snapshotName) continue
    const prefix = `snapshots/${snapshotName}/`
    if (!snapshots.has(prefix)) snapshots.set(prefix, Number.NEGATIVE_INFINITY)
    const timestamp = object.lastModified?.getTime()
    if (timestamp !== undefined && Number.isFinite(timestamp)) {
      snapshots.set(prefix, Math.max(snapshots.get(prefix)!, timestamp))
    }
  }

  const newest = [...snapshots.entries()]
    .filter(([, timestamp]) => Number.isFinite(timestamp))
    .sort((left, right) => right[1] - left[1])[0]?.[0]

  return [...snapshots.entries()]
    .filter(([prefix, timestamp]) =>
      prefix !== activePrefix &&
      prefix !== newest &&
      Number.isFinite(timestamp) &&
      timestamp < cutoff.getTime(),
    )
    .map(([prefix]) => prefix)
    .sort()
}

export async function pruneRemoteSnapshots(
  store: ReturnType<typeof objectStore>,
  retentionDays: number,
  currentPrefix: string,
  now = new Date(),
): Promise<number> {
  if (!Number.isSafeInteger(retentionDays) || retentionDays < 1) {
    throw new Error('Backup retention must be a positive whole number of days')
  }
  if (!currentPrefix.startsWith('snapshots/')) {
    throw new Error('Current backup prefix must be within snapshots/')
  }

  const objects: SnapshotObject[] = []
  let token: string | undefined
  do {
    const page = await store.client.send(new ListObjectsV2Command({
      Bucket: store.bucket,
      Prefix: 'snapshots/',
      ContinuationToken: token,
    }))
    for (const item of page.Contents || []) {
      if (item.Key) objects.push({ key: item.Key, lastModified: item.LastModified })
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined
  } while (token)

  const cutoff = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000)
  const expired = expiredSnapshotPrefixes(objects, cutoff, currentPrefix)
  for (const prefix of expired) {
    const keys = objects.filter((object) => object.key.startsWith(prefix)).map((object) => object.key)
    for (let offset = 0; offset < keys.length; offset += 1000) {
      const batch = keys.slice(offset, offset + 1000)
      const result = await store.client.send(new DeleteObjectsCommand({
        Bucket: store.bucket,
        Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
      }))
      if (result.Errors?.length) throw new Error('Failed to remove expired remote backup objects')
    }
  }
  return expired.length
}

export async function saveBytes(dir: string, bytes: Uint8Array) {
  const digest = hash(bytes)
  await fs.mkdir(path.join(dir, 'objects'), { recursive: true })
  await fs.writeFile(path.join(dir, 'objects', digest), bytes, { flag: 'wx' }).catch(error => { if (error.code !== 'EEXIST') throw error })
  return digest
}

export async function readBytes(dir: string, entry: Pick<Entry, 'hash' | 'size'>) {
  if (!/^[a-f0-9]{64}$/.test(entry.hash)) throw new Error('Invalid snapshot hash')
  const bytes = await fs.readFile(path.join(dir, 'objects', entry.hash))
  if (hash(bytes) !== entry.hash || bytes.length !== entry.size) throw new Error('Backup integrity check failed')
  return bytes
}

export async function writeManifest(dir: string, snapshot: Snapshot) {
  const raw = JSON.stringify(snapshot, null, 2)
  await fs.writeFile(path.join(dir, 'manifest.json'), raw, { flag: 'wx' })
  await fs.writeFile(path.join(dir, 'manifest.sha256'), hash(raw), { flag: 'wx' })
}

export async function verifySnapshot(dir: string): Promise<Snapshot> {
  const raw = await fs.readFile(path.join(dir, 'manifest.json'), 'utf8')
  if (hash(raw) !== (await fs.readFile(path.join(dir, 'manifest.sha256'), 'utf8')).trim()) throw new Error('Manifest checksum mismatch')
  const snapshot = JSON.parse(raw) as Snapshot
  if (snapshot.version !== 1) throw new Error('Unsupported snapshot')
  for (const entry of snapshot.entries) await readBytes(dir, entry)
  return snapshot
}

export async function snapshotRemote(dir: string, store: ReturnType<typeof objectStore>, snapshot: Snapshot) {
  const before = await inventory(store)
  for (const item of before) {
    const result = await store.client.send(new GetObjectCommand({ Bucket: store.bucket, Key: item.key, IfMatch: item.etag }))
    const bytes = await result.Body!.transformToByteArray()
    snapshot.entries.push({ key: item.key, hash: await saveBytes(dir, bytes), size: bytes.length, contentType: result.ContentType || 'application/octet-stream', metadata: objectMetadata(result), origin: 'remote' })
    if (['r2', 'spaces'].includes(snapshot.source) && /^config\/[^/]+\.json$/.test(item.key)) snapshot.documents[item.key.slice(7, -5)] = JSON.parse(new TextDecoder().decode(bytes))
  }
  if (JSON.stringify(before) !== JSON.stringify(await inventory(store))) throw new Error('Source changed during backup. Freeze edits and take a new snapshot.')
}

const mime: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.json': 'application/json' }
export async function snapshotLocal(dir: string, origin: 'public' | 'data', snapshot: Snapshot) {
  async function walk(folder: string) {
    for (const item of await fs.readdir(folder, { withFileTypes: true })) {
      const full = path.join(folder, item.name)
      if (item.isDirectory()) await walk(full)
      else if (item.isFile()) {
        const bytes = await fs.readFile(full)
        snapshot.entries.push({ key: path.relative(origin, full).split(path.sep).join('/'), hash: await saveBytes(dir, bytes), size: bytes.length, contentType: mime[path.extname(full).toLowerCase()] || 'application/octet-stream', origin })
      }
    }
  }
  await walk(origin)
}

export function targetKey(entry: Entry) { return entry.origin === 'public' ? `legacy-static/${entry.key}` : entry.key }

export function rewriteDocuments(snapshot: Snapshot, allowedOrigins: string[]) {
  const remoteKeys = new Set(snapshot.entries.filter(e => e.origin === 'remote' && !e.key.startsWith('config/')).map(e => e.key))
  const localKeys = new Set(snapshot.entries.filter(e => e.origin === 'public').map(e => e.key))
  function walk(value: unknown): unknown {
    if (typeof value === 'string') {
      if (value.startsWith('/') && localKeys.has(value.slice(1))) return `/media/legacy-static/${value.slice(1).split('/').map(encodeURIComponent).join('/')}`
      try {
        const url = new URL(value)
        if (allowedOrigins.includes(url.origin)) {
          const key = decodeURIComponent(url.pathname.slice(1))
          const bucket = process.env.R2_BUCKET_NAME
          const stripped = bucket && key.startsWith(`${bucket}/`) ? key.slice(bucket.length + 1) : key
          if (remoteKeys.has(stripped)) return `/media/${stripped.split('/').map(encodeURIComponent).join('/')}`
          throw new Error(`Referenced source media missing from snapshot: ${stripped}`)
        }
      } catch (error) { if (!(error instanceof TypeError)) throw error }
      return value
    }
    if (Array.isArray(value)) return value.map(walk)
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, walk(child)]))
    return value
  }
  return walk(snapshot.documents) as Record<string, unknown>
}

export async function copyMissingObject(store: ReturnType<typeof objectStore>, key: string, bytes: Uint8Array, contentType: string, metadata: ObjectMetadata = {}) {
  try {
    const existing = await store.client.send(new GetObjectCommand({ Bucket: store.bucket, Key: key }))
    if (hash(await existing.Body!.transformToByteArray()) !== hash(bytes)) throw new Error(`Destination differs; refusing overwrite: ${key}`)
    if (existing.ContentType !== contentType || !isDeepStrictEqual(objectMetadata(existing), objectMetadata(metadata))) throw new Error(`Destination metadata differs; refusing overwrite: ${key}`)
    return
  } catch (error) {
    if ((error as { name: string }).name !== 'NoSuchKey') throw error
  }
  await store.client.send(new PutObjectCommand({ Bucket: store.bucket, Key: key, Body: bytes, ContentType: contentType, ...metadata, ACL: 'private' }))
  const check = await store.client.send(new GetObjectCommand({ Bucket: store.bucket, Key: key }))
  if (hash(await check.Body!.transformToByteArray()) !== hash(bytes)) throw new Error(`Destination verification failed: ${key}`)
  if (check.ContentType !== contentType || !isDeepStrictEqual(objectMetadata(check), objectMetadata(metadata))) throw new Error(`Destination metadata verification failed: ${key}`)
}
