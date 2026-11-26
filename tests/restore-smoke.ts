import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { promises as fs } from 'node:fs'
import assert from 'node:assert/strict'

async function main() {
  const db = await PGlite.create()
  const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 55434, maxConnections: 5 })
  await server.start()
  const env = { ...process.env, DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:55434/postgres', SPACES_ENDPOINT: 'http://127.0.0.1:59000', SPACES_BUCKET: 'restored-fixture', SPACES_REGION: 'sgp1', SPACES_ACCESS_KEY_ID: 'fixture', SPACES_SECRET_ACCESS_KEY: 'fixture' }
  const run = (...args: string[]) => promisify(execFile)(process.execPath, ['--import', 'tsx', 'scripts/migrate.ts', ...args], { env, windowsHide: true })
  try {
    await run('schema', '--apply')
    await run('import', 'backups/local-stack-snapshot', '--apply')
    const snapshot = JSON.parse(await fs.readFile('backups/local-stack-snapshot/manifest.json', 'utf8'))
    const expected = { content: snapshot.documents['hero-content'] }
    const result = await db.query<{ body: unknown }>('SELECT body FROM content_documents WHERE name = $1', ['hero-content'])
    assert.deepEqual(result.rows[0].body, expected.content)
    await assert.rejects(run('import', 'backups/local-stack-snapshot', '--apply'), /Destination database must be empty/)
    await run('schema', '--apply')
    assert.deepEqual((await db.query<{ body: unknown }>('SELECT body FROM content_documents WHERE name = $1', ['hero-content'])).rows[0].body, expected.content)
    console.log('PASS: actual migration CLI restored database and media, refused overwrite, and preserved content after schema reapply')
  } finally { await server.stop(); await db.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
