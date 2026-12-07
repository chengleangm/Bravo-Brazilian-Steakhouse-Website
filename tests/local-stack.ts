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
  const databasePort = Number(process.env.DATABASE_PORT || '55432')
  const pg = new PGLiteSocketServer({ db, host: '127.0.0.1', port: databasePort, maxConnections: 10 })
  await pg.start()
  const etagFor = (data: Buffer) => `"${createHash('md5').update(data).digest('hex')}"`
  const sendPreconditionFailed = (res: import('node:http').ServerResponse) => {
    res
      .writeHead(412, { 'Content-Type': 'application/xml' })
      .end('<Error><Code>PreconditionFailed</Code><Message>Object version does not match</Message></Error>')
  }
  const s3 = createServer(async (req, res) => {
    try {
      const url = new URL(req.url!, 'http://localhost')
      const key = decodeURIComponent(url.pathname)
      const id = createHash('sha256').update(key).digest('hex')
      const file = path.join(root, id)
      if (req.method === 'PUT') {
        const chunks: Buffer[] = []
        for await (const chunk of req) chunks.push(chunk)
        const data = Buffer.concat(chunks)
        let current: Buffer | null = null
        try {
          current = await fs.readFile(file)
        } catch (error) {
          if (!error || typeof error !== 'object' || !('code' in error) || error.code !== 'ENOENT') throw error
        }
        const currentEtag = current ? etagFor(current) : null
        const ifMatch = req.headers['if-match']?.replace(/^"|"$/g, '')
        if (
          (req.headers['if-none-match'] === '*' && current) ||
          (ifMatch && (!currentEtag || ifMatch !== currentEtag.replace(/^"|"$/g, '')))
        ) {
          sendPreconditionFailed(res)
          return
        }
        const etag = etagFor(data)
        await fs.writeFile(file, data)
        await fs.writeFile(file + '.json', JSON.stringify({ key, contentType: req.headers['content-type'], etag }))
        res.writeHead(200, { ETag: etag }).end()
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
        const etag = meta.etag || etagFor(data)
        const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
        if (range) {
          const start = Number(range[1]), end = range[2] ? Number(range[2]) : data.length - 1
          const rangeData = data.subarray(start, end + 1)
          res.writeHead(206, {
            'Content-Type': meta.contentType,
            'Content-Range': `bytes ${start}-${end}/${data.length}`,
            'Content-Length': rangeData.length,
            ETag: etag,
          }).end(rangeData)
        } else res.writeHead(200, { 'Content-Type': meta.contentType, 'Content-Length': data.length, ETag: etag }).end(data)
      }
    } catch {
      res.writeHead(404, { 'Content-Type': 'application/xml' }).end('<Error><Code>NoSuchKey</Code><Message>Missing</Message></Error>')
    }
  })
  const s3Port = Number(process.env.FIXTURE_S3_PORT || '59000')
  s3.listen(s3Port, '127.0.0.1', () => console.log(`Local test DB :${databasePort} and unsigned S3 fixture :${s3Port} ready`))
  async function stop() { s3.close(); await pg.stop(); await db.close(); process.exit(0) }
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
}
main().catch(() => { console.error('Local fixture failed'); process.exitCode = 1 })
