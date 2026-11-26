import { Pool } from 'pg'

let pool: Pool | undefined

export function getDatabase() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')
  if (!pool) {
    const url = new URL(process.env.DATABASE_URL)
    // pg connection-string SSL options can override the verified CA below.
    for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(key)
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    pool = new Pool({
      connectionString: url.toString(),
      ssl: local ? false : { rejectUnauthorized: true, ca: process.env.DATABASE_CA_CERT?.replace(/\\n/g, '\n') },
      max: 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
    })
  }
  return pool
}

export async function readDocument(name: string) {
  const result = await getDatabase().query('SELECT body FROM content_documents WHERE name = $1', [name])
  return result.rows[0]?.body ?? null
}

export async function writeDocument(name: string, body: unknown) {
  await getDatabase().query(`
    INSERT INTO content_documents (name, body) VALUES ($1, $2::jsonb)
    ON CONFLICT (name) DO UPDATE SET body = EXCLUDED.body, updated_at = now()
  `, [name, JSON.stringify(body)])
}
