import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { saveBytes, writeManifest, type Snapshot } from '../scripts/migration-lib'

test('Spaces import resumes identical objects, preserves metadata, and refuses newer content', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bravo-spaces-resume-'))
  const objects = new Map<string, { bytes: Buffer; headers: Record<string, string> }>()
  let writes = 0
  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, 'http://fixture')
    if (url.searchParams.has('list-type')) {
      const keys = [...objects.keys()].filter(k => k.startsWith('/fixture/'))
      res.setHeader('Content-Type', 'application/xml')
      res.end(`<ListBucketResult><IsTruncated>false</IsTruncated>${keys.map(k => `<Contents><Key>${k.slice(9)}</Key><Size>${objects.get(k)!.bytes.length}</Size></Contents>`).join('')}</ListBucketResult>`)
    } else if (req.method === 'PUT') {
      const chunks: Buffer[] = []
      for await (const chunk of req) chunks.push(chunk)
      const headers = Object.fromEntries(Object.entries(req.headers).filter(([k]) => k.startsWith('x-amz-meta-') || ['content-type', 'cache-control', 'content-disposition', 'content-encoding', 'content-language'].includes(k))) as Record<string, string>
      objects.set(url.pathname, { bytes: Buffer.concat(chunks), headers })
      writes++
      res.end()
    } else if (objects.has(url.pathname)) {
      const object = objects.get(url.pathname)!
      res.writeHead(200, object.headers).end(object.bytes)
    } else res.writeHead(404, { 'Content-Type': 'application/xml' }).end('<Error><Code>NoSuchKey</Code></Error>')
  })
  try {
    const bytes = Buffer.from('fixture photo')
    const digest = await saveBytes(dir, bytes)
    const snapshot: Snapshot = { version: 1, source: 'spaces', createdAt: new Date().toISOString(), documents: { menu: { price: 42 } }, entries: [{ origin: 'remote', key: 'photo.jpg', hash: digest, size: bytes.length, contentType: 'image/jpeg', metadata: { Metadata: { owner: 'fixture' }, CacheControl: 'max-age=60', ContentDisposition: 'inline' } }] }
    const documentBytes = Buffer.from('{\n  "price": 42\n}\n')
    snapshot.entries.push({ origin: 'remote', key: 'config/menu.json', hash: await saveBytes(dir, documentBytes), size: documentBytes.length, contentType: 'application/json; charset=utf-8', metadata: { Metadata: { owner: 'menu-fixture' }, CacheControl: 'no-store', ContentLanguage: 'en' } })
    await writeManifest(dir, snapshot)
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
    const address = server.address() as { port: number }
    const run = (...args: string[]) => promisify(execFile)(process.execPath, ['--import', 'tsx', 'scripts/migrate.ts', 'import-spaces', dir, ...args], { windowsHide: true, env: { ...process.env, DATABASE_URL: '', SPACES_ENDPOINT: `http://127.0.0.1:${address.port}`, SPACES_BUCKET: 'fixture', SPACES_REGION: 'sgp1', SPACES_ACCESS_KEY_ID: 'fixture', SPACES_SECRET_ACCESS_KEY: 'fixture' } })
    await run()
    assert.equal(writes, 0)
    await run('--apply')
    assert.equal(writes, 2)
    assert.equal(objects.get('/fixture/photo.jpg')!.headers['x-amz-meta-owner'], 'fixture')
    assert.equal(objects.get('/fixture/photo.jpg')!.headers['cache-control'], 'max-age=60')
    assert.deepEqual(objects.get('/fixture/config/menu.json')!.bytes, documentBytes)
    assert.equal(objects.get('/fixture/config/menu.json')!.headers['x-amz-meta-owner'], 'menu-fixture')
    assert.equal(objects.get('/fixture/config/menu.json')!.headers['cache-control'], 'no-store')
    await run('--apply', '--resume')
    assert.equal(writes, 2, 'identical resume must not rewrite objects')
    await assert.rejects(run('--apply'), /Destination bucket must be empty/)
    objects.get('/fixture/config/menu.json')!.bytes = Buffer.from('{"price":99}')
    await assert.rejects(run('--apply', '--resume'), /changed content/)
    assert.equal(writes, 2, 'newer client content must remain untouched')
  } finally {
    server.closeAllConnections()
    if (server.listening) await new Promise<void>(resolve => server.close(() => resolve()))
    await fs.rm(dir, { recursive: true, force: true })
  }
})
