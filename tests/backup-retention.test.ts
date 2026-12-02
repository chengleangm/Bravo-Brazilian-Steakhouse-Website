import assert from 'node:assert/strict'
import test from 'node:test'
import { expiredSnapshotPrefixes } from '../scripts/migration-lib'

test('backup retention prunes only expired snapshots and protects current and unknown snapshots', () => {
  const now = new Date('2026-12-02T00:00:00.000Z')
  const cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const objects = [
    { key: 'snapshots/old/manifest.json', lastModified: new Date('2026-10-31T00:00:00.000Z') },
    { key: 'snapshots/current/manifest.json', lastModified: new Date('2026-10-01T00:00:00.000Z') },
    { key: 'snapshots/recent/manifest.json', lastModified: new Date('2026-12-01T00:00:00.000Z') },
    { key: 'snapshots/unknown/manifest.json' },
    { key: 'unrelated/old/object.json', lastModified: new Date('2026-01-01T00:00:00.000Z') },
  ]

  assert.deepEqual(expiredSnapshotPrefixes(objects, cutoff, 'snapshots/current/'), ['snapshots/old/'])
})

test('backup retention keeps the newest snapshot even when every snapshot is older than the cutoff', () => {
  const cutoff = new Date('2026-12-01T00:00:00.000Z')
  const objects = [
    { key: 'snapshots/older/manifest.json', lastModified: new Date('2026-10-01T00:00:00.000Z') },
    { key: 'snapshots/newest/manifest.json', lastModified: new Date('2026-11-01T00:00:00.000Z') },
  ]

  assert.deepEqual(expiredSnapshotPrefixes(objects, cutoff, 'snapshots/current/'), ['snapshots/older/'])
})
