import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { verifySnapshot, rewriteDocuments } from '../scripts/migration-lib'

async function main() {
  const directory = process.argv[2]
  if (!directory || !process.env.SOURCE_MEDIA_ORIGINS) throw new Error('Provide snapshot path and SOURCE_MEDIA_ORIGINS')
  const snapshot = await verifySnapshot(directory)
  const expected = rewriteDocuments(snapshot, process.env.SOURCE_MEDIA_ORIGINS.split(','))
  const db = await PGlite.create()
  const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 55434, maxConnections: 5 })
  await server.start()
  const env = { ...process.env, DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:55434/postgres', SPACES_ENDPOINT: 'http://127.0.0.1:59000', SPACES_BUCKET: 'source-restore-fixture', SPACES_REGION: 'sgp1', SPACES_ACCESS_KEY_ID: 'fixture', SPACES_SECRET_ACCESS_KEY: 'fixture' }
  const run = (...args: string[]) => promisify(execFile)(process.execPath, ['--import', 'tsx', 'scripts/migrate.ts', ...args], { env, windowsHide: true })
  try {
    await run('schema', '--apply')
    await run('import', directory, '--apply')
    const actual = Object.fromEntries((await db.query<{name:string;body:unknown}>('SELECT name, body FROM content_documents')).rows.map(r => [r.name,r.body]))
    assert.deepEqual(actual,expected)
    await assert.rejects(run('import',directory,'--apply'),/Destination database must be empty/)
    console.log(`PASS: restored all ${Object.keys(expected).length} source documents and verified media via migration CLI; refused repeat overwrite`)
  } finally { await server.stop(); await db.close() }
}
main().catch(error=>{console.error(error.message);process.exitCode=1})
