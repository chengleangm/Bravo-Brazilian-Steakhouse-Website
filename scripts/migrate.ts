import { promises as fs } from 'node:fs'
import path from 'node:path'
import { GetObjectCommand } from '@aws-sdk/client-s3'
import { createHash } from 'node:crypto'
import { getDatabase } from '../app/lib/database'
import { objectStore, inventory, snapshotRemote, snapshotLocal, writeManifest, verifySnapshot, readBytes, rewriteDocuments, targetKey, copyMissingObject, pruneRemoteSnapshots, restoreDatabaseSnapshot, type Snapshot } from './migration-lib'

async function main() {
  const [command, directory] = process.argv.slice(2)
  const apply = process.argv.includes('--apply')
  if (!['backup-source', 'backup-local', 'backup-target', 'backup-spaces', 'verify', 'restore-local', 'schema', 'import', 'import-spaces', 'backup-scheduled'].includes(command)) throw new Error('Commands: backup-source, backup-local, backup-target, backup-spaces, verify, restore-local, schema, import, import-spaces, backup-scheduled')
  const dir = path.resolve(directory || `backups/${new Date().toISOString().replace(/[:.]/g, '-')}`)
  if (['backup-source', 'backup-local', 'backup-target', 'backup-spaces', 'backup-scheduled'].includes(command)) {
    await fs.mkdir(dir, { recursive: true })
    if (await fs.stat(path.join(dir, 'manifest.json')).catch(() => null)) throw new Error('Use a new backup directory')
    const snapshot: Snapshot = { version: 1, createdAt: new Date().toISOString(), source: command === 'backup-source' ? 'r2' : command === 'backup-local' ? 'local-only' : command === 'backup-spaces' || (command === 'backup-scheduled' && process.env.CONTENT_STORE === 'spaces') ? 'spaces' : 'postgres', entries: [], documents: {} }
    if (snapshot.source === 'postgres') {
      const client = await getDatabase().connect()
      try {
        await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
        snapshot.documents = Object.fromEntries((await client.query('SELECT name, body FROM content_documents ORDER BY name')).rows.map(row => [row.name, row.body]))
        snapshot.revisions = (await client.query('SELECT name, body, saved_at FROM content_revisions ORDER BY id')).rows
        // Capture database first: uploads precede content saves and are never deleted by the app.
        await snapshotRemote(dir, objectStore('SPACES'), snapshot)
        await client.query('COMMIT')
      } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
    } else if (snapshot.source === 'spaces') {
      await snapshotRemote(dir, objectStore('SPACES'), snapshot)
    } else {
      await snapshotLocal(dir, 'public', snapshot)
      await snapshotLocal(dir, 'data', snapshot)
      if (snapshot.source === 'r2') await snapshotRemote(dir, objectStore('R2'), snapshot)
    }
    await writeManifest(dir, snapshot)
    await verifySnapshot(dir)
    console.log(JSON.stringify({ verifiedBackup: dir, source: snapshot.source, objects: snapshot.entries.length, documents: Object.keys(snapshot.documents).length }))
    if (command === 'backup-scheduled') {
      const store = objectStore('BACKUP')
      const media = objectStore('SPACES')
      if (store.bucket === media.bucket && store.endpoint === media.endpoint) throw new Error('Backup bucket must be separate from media')
      const prefix = `snapshots/${path.basename(dir)}`
      for (const file of ['manifest.json', 'manifest.sha256', ...new Set(snapshot.entries.map(e => `objects/${e.hash}`))]) {
        await copyMissingObject(store, `${prefix}/${file}`, await fs.readFile(path.join(dir, file)), 'application/octet-stream')
      }
      const retentionDays = Number(process.env.BACKUP_RETENTION_DAYS)
      if (!Number.isSafeInteger(retentionDays) || retentionDays < 1) throw new Error('Set BACKUP_RETENTION_DAYS to a positive whole number')
      const prunedSnapshots = await pruneRemoteSnapshots(store, retentionDays, `${prefix}/`)
      console.log(`Verified private remote backup: ${prefix}; pruned ${prunedSnapshots} expired snapshots`)
    }
  } else if (command === 'schema') {
    if (!apply) throw new Error('Schema requires --apply and target DATABASE_URL')
    await getDatabase().query(await fs.readFile('migrations/001_content.sql', 'utf8'))
    console.log('Additive schema applied; no content seeded or replaced.')
  } else {
    if (!directory) throw new Error('Snapshot directory required')
    const snapshot = await verifySnapshot(dir)
    if (command === 'verify') {
      console.log(`Verified ${snapshot.entries.length} files and ${Object.keys(snapshot.documents).length} documents`)
    } else if (command === 'restore-local') {
      const destination = path.resolve(process.env.RESTORE_DIRECTORY || '.migration-tests/restored')
      await fs.mkdir(destination, { recursive: false })
      for (const entry of snapshot.entries) {
        const file = path.resolve(destination, entry.origin, entry.key)
        if (!file.startsWith(destination + path.sep)) throw new Error('Unsafe backup path')
        await fs.mkdir(path.dirname(file), { recursive: true })
        await fs.writeFile(file, await readBytes(dir, entry), { flag: 'wx' })
        const restored = await fs.readFile(file)
        const { hash } = await import('./migration-lib')
        if (hash(restored) !== entry.hash) throw new Error('Local restore mismatch')
      }
      await fs.writeFile(path.join(destination, 'documents.json'), JSON.stringify(snapshot.documents, null, 2), { flag: 'wx' })
      console.log(`Restored and verified ${snapshot.entries.length} files into ${destination}`)
    } else if (command === 'import' || command === 'import-spaces') {
      if (snapshot.source === 'local-only') throw new Error('Local-only backup is not authoritative; use backup-source for migration')
      const origins = (process.env.SOURCE_MEDIA_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
      if (snapshot.source === 'r2' && !origins.length) throw new Error('Set SOURCE_MEDIA_ORIGINS to reviewed source media URL origins')
      if (process.argv.includes('--include-local-defaults')) {
        for (const entry of snapshot.entries.filter(e => e.origin === 'data' && e.key.endsWith('.json'))) {
          const name = entry.key.slice(0, -5)
          if (!(name in snapshot.documents)) snapshot.documents[name] = JSON.parse((await readBytes(dir, entry)).toString())
        }
      }
      const documents = snapshot.source === 'r2' ? rewriteDocuments(snapshot, origins) : snapshot.documents
      const media = snapshot.entries.filter(e => e.origin !== 'data' && !(e.origin === 'remote' && /^config\/[^/]+\.json$/.test(e.key)))
      console.log(JSON.stringify({ plan: command === 'import-spaces' ? 'Import into empty Spaces bucket; copy and read-back verify all content/media' : 'Insert into empty database; copy and verify media without replacing different objects', documents: Object.keys(documents), mediaObjects: media.length, apply }))
      if (!apply) return
      if (command === 'import-spaces') {
        const store = objectStore('SPACES')
        if (store.endpoint === process.env.R2_ENDPOINT && store.bucket === process.env.R2_BUCKET_NAME) throw new Error('Source and destination must differ')
        const existing = await inventory(store)
        if (existing.length && !process.argv.includes('--resume')) throw new Error('Destination bucket must be empty; import will not overwrite edits')
        const documentObjects = new Map<string, { bytes: Buffer; contentType: string; metadata?: import('./migration-lib').ObjectMetadata }>()
        for (const [name, body] of Object.entries(documents)) {
          if (!/^[a-zA-Z0-9_-]+$/.test(name)) throw new Error('Invalid content document name')
          const original = snapshot.entries.find(e => e.origin === 'remote' && e.key === `config/${name}.json`)
          if (original?.metadata?.ContentEncoding) throw new Error('Encoded JSON requires explicit decoding before migration')
          documentObjects.set(name, {
            bytes: snapshot.source === 'spaces' && original ? await readBytes(dir, original) : Buffer.from(JSON.stringify(body)),
            contentType: original?.contentType || 'application/json', metadata: original?.metadata,
          })
        }
        const expected = new Map(media.map(entry => [targetKey(entry), entry.hash]))
        for (const [name, object] of documentObjects) expected.set(`config/${name}.json`, createHash('sha256').update(object.bytes).digest('hex'))
        // Preflight the entire destination before writing anything on resume.
        for (const item of existing) {
          if (!expected.has(item.key)) throw new Error('Destination contains unrelated/new objects; refusing resume')
          const result = await store.client.send(new GetObjectCommand({ Bucket: store.bucket, Key: item.key }))
          if (createHash('sha256').update(await result.Body!.transformToByteArray()).digest('hex') !== expected.get(item.key)) throw new Error('Destination has changed content; refusing resume')
        }
        // Destination stays offline/read-only throughout import. Media first, content last.
        for (const entry of media) await copyMissingObject(store, targetKey(entry), await readBytes(dir, entry), entry.contentType, entry.metadata)
        for (const [name, object] of documentObjects) {
          await copyMissingObject(store, `config/${name}.json`, object.bytes, object.contentType, object.metadata)
        }
        console.log('Imported and read-back verified content and media in isolated Spaces destination. Source unchanged.')
        return
      }
      const db = getDatabase()
      const client = await db.connect()
      try {
        await client.query('BEGIN')
        await client.query('LOCK TABLE content_documents, content_revisions IN EXCLUSIVE MODE')
        if (Number((await client.query('SELECT count(*) FROM content_documents')).rows[0].count) || Number((await client.query('SELECT count(*) FROM content_revisions')).rows[0].count)) throw new Error('Destination database must be empty; import will not overwrite edits')
        const store = objectStore('SPACES')
        const sourceEndpoint = process.env.R2_ENDPOINT
        if (store.endpoint === sourceEndpoint && store.bucket === process.env.R2_BUCKET_NAME) throw new Error('Source and destination must differ')
        for (const entry of media) await copyMissingObject(store, targetKey(entry), await readBytes(dir, entry), entry.contentType, entry.metadata)
        await restoreDatabaseSnapshot((sql, values) => client.query(sql, values), documents, (snapshot.revisions || []) as { name: string; body: unknown; saved_at: string }[], snapshot.source === 'postgres')
        const actual = Object.fromEntries((await client.query('SELECT name, body FROM content_documents')).rows.map(row => [row.name, row.body]))
        const { isDeepStrictEqual } = await import('node:util')
        if (!isDeepStrictEqual(actual, documents)) throw new Error('Database restore verification failed')
        await client.query('COMMIT')
        console.log('Imported content and verified all copied media. Source unchanged.')
      } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
    } else throw new Error('Unknown command')
  }
}

main().catch(error => { console.error(error instanceof Error ? error.message.replace(/postgres(?:ql)?:\/\/\S+/g, '[redacted database URL]') : 'Migration failed'); process.exitCode = 1 }).finally(async () => {
  if (process.env.DATABASE_URL) await getDatabase().end()
})
