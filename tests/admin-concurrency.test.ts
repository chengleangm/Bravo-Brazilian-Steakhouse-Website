import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import {
  BlobVersionConflictError,
  BlobVersionRequiredError,
  getBlobEtag,
  isBlobConditionalWriteConflict,
  withBlobWriteLock,
} from '../app/api/admin/_utils/blobConcurrency'
import { normalizeS3ConditionalEtag } from '../app/api/admin/_utils/storage'

test('only one simultaneous admin save can use the same content version', async () => {
  let saved: unknown = { title: 'Original' }
  let writeCount = 0
  const initialEtag = getBlobEtag(saved)

  const save = (next: unknown) =>
    withBlobWriteLock(
      'config/menu-items.json',
      initialEtag,
      async () => ({ etag: getBlobEtag(saved) }),
      async () => {
        await delay(10)
        saved = next
        writeCount += 1
        return getBlobEtag(saved)
      },
    )

  const results = await Promise.allSettled([save({ title: 'Editor A' }), save({ title: 'Editor B' })])
  const fulfilled = results.filter((result) => result.status === 'fulfilled')
  const rejected = results.filter((result) => result.status === 'rejected')

  assert.equal(fulfilled.length, 1)
  assert.equal(rejected.length, 1)
  assert.ok(rejected[0].status === 'rejected' && rejected[0].reason instanceof BlobVersionConflictError)
  assert.equal(writeCount, 1)
  assert.ok(['Editor A', 'Editor B'].includes((saved as { title: string }).title))
})

test('saves to different content documents do not conflict', async () => {
  const saved = new Map<string, unknown>([
    ['config/menu-items.json', { title: 'Menu' }],
    ['config/gallery.json', { title: 'Gallery' }],
  ])
  const save = (key: string, value: unknown) =>
    withBlobWriteLock(
      key,
      getBlobEtag(saved.get(key)),
      async () => ({ etag: getBlobEtag(saved.get(key)) }),
      async () => {
        await delay(10)
        saved.set(key, value)
        return getBlobEtag(value)
      },
    )

  const results = await Promise.all([
    save('config/menu-items.json', { title: 'Updated menu' }),
    save('config/gallery.json', { title: 'Updated gallery' }),
  ])

  assert.equal(results.length, 2)
  assert.deepEqual(saved.get('config/menu-items.json'), { title: 'Updated menu' })
  assert.deepEqual(saved.get('config/gallery.json'), { title: 'Updated gallery' })
})

test('requires a content version before saving', async () => {
  await assert.rejects(
    withBlobWriteLock('config/events.json', null, async () => ({ etag: getBlobEtag(null) }), async () => undefined),
    BlobVersionRequiredError,
  )
})

test('identifies S3 conditional-write conflicts without exposing provider details', () => {
  assert.equal(isBlobConditionalWriteConflict({ name: 'PreconditionFailed', $metadata: { httpStatusCode: 412 } }), true)
  assert.equal(isBlobConditionalWriteConflict({ name: 'ConditionalRequestConflict', $metadata: { httpStatusCode: 409 } }), true)
  assert.equal(isBlobConditionalWriteConflict({ name: 'AccessDenied', $metadata: { httpStatusCode: 403 } }), false)
})

test('normalizes quoted S3 ETags for Spaces conditional writes', () => {
  assert.equal(normalizeS3ConditionalEtag('"object-version"'), 'object-version')
  assert.equal(normalizeS3ConditionalEtag('object-version'), 'object-version')
})
