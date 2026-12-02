// Local integration fixture only. Never uses real storage or messaging credentials.
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { createServer } from 'node:http'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

async function main() {
  const root = path.resolve(process.env.MIGRATION_TEST_ROOT || '.migration-tests/stack')
  await fs.mkdir(root, { recursive: true })
  const db = await PGlite.create(path.join(root, 'db'))
  await db.exec(await fs.readFile('migrations/001_content.sql', 'utf8'))
  const pg = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 55432, maxConnections: 10 })
  await pg.start()
  const s3 = createServer(async (req, res) => {
    try {
      const url = new URL(req.url!, 'http://localhost')
      const key = decodeURIComponent(url.pathname)
      const id = createHash('sha256').update(key).digest('hex')
      const file = path.join(root, id)
      if (req.method === 'PUT') {
        const chunks: Buffer[] = []
        for await (const chunk of req) chunks.push(chunk)
        await fs.writeFile(file, Buffer.concat(chunks))
        await fs.writeFile(file + '.json', JSON.stringify({ key, contentType: req.headers['content-type'] }))
        res.writeHead(200, { ETag: '"fixture"' }).end()
      } else if (req.method === 'GET' && url.searchParams.has('list-type')) {
        const entries = []
        for (const item of await fs.readdir(root)) if (item.endsWith('.json')) {
          const meta = JSON.parse(await fs.readFile(path.join(root, item), 'utf8'))
          if (meta.key.startsWith(key.replace(/\/$/, '') + '/')) {
            const data = await fs.readFile(path.join(root, item.slice(0, -5)))
            entries.push(`<Contents><Key>${meta.key.split('/').slice(2).join('/')}</Key><Size>${data.length}</Size><ETag>"fixture"</ETag></Contents>`)
          }
        }
        res.writeHead(200, { 'Content-Type': 'application/xml' }).end(`<ListBucketResult><IsTruncated>false</IsTruncated>${entries.join('')}</ListBucketResult>`)
      } else {
        const data = await fs.readFile(file)
        const meta = JSON.parse(await fs.readFile(file + '.json', 'utf8'))
        const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
        if (range) {
          const start = Number(range[1]), end = range[2] ? Number(range[2]) : data.length - 1
          res.writeHead(206, { 'Content-Type': meta.contentType, 'Content-Range': `bytes ${start}-${end}/${data.length}` }).end(data.subarray(start, end + 1))
        } else res.writeHead(200, { 'Content-Type': meta.contentType, 'Content-Length': data.length }).end(data)
      }
    } catch {
      res.writeHead(404, { 'Content-Type': 'application/xml' }).end('<Error><Code>NoSuchKey</Code><Message>Missing</Message></Error>')
    }
  })
  s3.listen(59000, '127.0.0.1', () => console.log('Local test DB :55432 and unsigned S3 fixture :59000 ready'))
  async function stop() { s3.close(); await pg.stop(); await db.close(); process.exit(0) }
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
}
main().catch(() => { console.error('Local fixture failed'); process.exitCode = 1 })
