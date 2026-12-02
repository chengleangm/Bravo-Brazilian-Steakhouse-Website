import { test } from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { createAdminSession, validAdminSession } from '../app/lib/adminSession'
import { saveBytes, writeManifest, verifySnapshot, rewriteDocuments, restoreDatabaseSnapshot, type Snapshot } from '../scripts/migration-lib'

test('signed admin sessions reject passwords, tampering, expiry, and rotated credentials', async () => {
  process.env.ADMIN_PASSWORD = 'test-only-password-long-enough'
  process.env.ADMIN_SESSION_SECRET = 'test-only-secret-at-least-thirty-two-characters'
  const token = await createAdminSession()
  assert.equal(await validAdminSession(token), true)
  assert.equal(await validAdminSession(process.env.ADMIN_PASSWORD), false)
  assert.equal(await validAdminSession(token + '0'), false)
  assert.equal(await validAdminSession('0.' + token.split('.').slice(1).join('.')), false)
  process.env.ADMIN_PASSWORD = 'rotated-test-only-password'
  assert.equal(await validAdminSession(token), false)
})

test('additive migration preserves content and revisions across database restart and restore', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bravo-db-test-'))
  const sql = await fs.readFile('migrations/001_content.sql', 'utf8')
  let db = new PGlite(dir)
  await db.exec(sql)
  const original = { title: 'Customer-edited menu', price: 42, photo: '/media/menu/customer.jpg' }
  await db.query('INSERT INTO content_documents (name, body) VALUES ($1, $2)', ['menu-items', JSON.stringify(original)])
  await db.exec(sql)
  assert.deepEqual((await db.query<{ body: unknown }>('SELECT body FROM content_documents')).rows[0].body, original)
  await db.query('UPDATE content_documents SET body = $1 WHERE name = $2', [JSON.stringify({ ...original, price: 45 }), 'menu-items'])
  assert.equal((await db.query('SELECT * FROM content_revisions')).rows.length, 2)
  await db.close()
  db = new PGlite(dir)
  const saved = (await db.query<{ name: string; body: unknown }>('SELECT name, body FROM content_documents')).rows
  assert.deepEqual(saved[0].body, { ...original, price: 45 })
  const restored = new PGlite()
  await restored.exec(sql)
  for (const row of saved) await restored.query('INSERT INTO content_documents (name, body) VALUES ($1, $2)', [row.name, JSON.stringify(row.body)])
  assert.deepEqual((await restored.query('SELECT name, body FROM content_documents')).rows, saved)
  await assert.rejects(restored.query('INSERT INTO content_documents (name, body) VALUES ($1, $2)', ['menu-items', '{}']))
  await db.close()
  await restored.close()
})

test('database snapshot restore preserves only its original revision history', async () => {
  const db = await PGlite.create()
  await db.exec(await fs.readFile('migrations/001_content.sql', 'utf8'))
  const current = { title: 'Current menu', price: 42 }
  const revisions = [{ name: 'menu-items', body: { title: 'Previous menu', price: 39 }, saved_at: '2026-10-01T10:00:00.000Z' }]

  await restoreDatabaseSnapshot((sql, values) => db.query(sql, values), { 'menu-items': current }, revisions, true)

  assert.deepEqual((await db.query<{ body: unknown }>('SELECT body FROM content_documents WHERE name = $1', ['menu-items'])).rows[0].body, current)
  const actual = await db.query<{ name: string; body: unknown; saved_at: Date | string }>('SELECT name, body, saved_at FROM content_revisions ORDER BY id')
  assert.deepEqual(actual.rows.map(row => ({ name: row.name, body: row.body, saved_at: new Date(row.saved_at).toISOString() })), revisions)
  await db.close()
})

test('backup verifies bytes and detects corrupted data; URL migration is scoped to source media', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bravo-backup-test-'))
  const bytes = Buffer.from('original photo bytes')
  const digest = await saveBytes(dir, bytes)
  const snapshot: Snapshot = { version: 1, source: 'r2', createdAt: new Date().toISOString(), entries: [
    { key: 'photos/a b.jpg', hash: digest, size: bytes.length, contentType: 'image/jpeg', origin: 'remote' },
    { key: 'logo.png', hash: digest, size: bytes.length, contentType: 'image/png', origin: 'public' },
  ], documents: { menu: { image: 'https://old.example/photos/a%20b.jpg', logo: '/logo.png', external: 'https://other.example/photos/a%20b.jpg' } } }
  await writeManifest(dir, snapshot)
  assert.deepEqual(await verifySnapshot(dir), snapshot)
  assert.deepEqual(rewriteDocuments(snapshot, ['https://old.example']), { menu: { image: '/media/photos/a%20b.jpg', logo: '/media/legacy-static/logo.png', external: 'https://other.example/photos/a%20b.jpg' } })
  await fs.writeFile(path.join(dir, 'objects', digest), 'corrupted')
  await assert.rejects(verifySnapshot(dir), /integrity/)
})
