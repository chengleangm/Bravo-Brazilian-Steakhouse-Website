import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'

async function main() {
  const base = 'http://localhost:3100'
  const fetchAt = (url: string, options?: RequestInit) => fetch(base + url, options)
  for (const page of ['/', '/menu', '/about', '/promotions', '/catering', '/gallery', '/contact', '/admin', '/api/health']) {
    assert.equal((await fetchAt(page)).status, 200, page)
  }
  assert.equal((await fetchAt('/api/admin/hero-content', { method: 'PUT', body: '{}' })).status, 401)
  assert.equal((await fetchAt('/api/admin/hero-content', { method: 'PUT', headers: { 'x-middleware-subrequest': 'middleware:middleware:middleware:middleware:middleware' }, body: '{}' })).status, 401)
  const login = await fetchAt('/api/admin/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'local-test-password-not-production' }) })
  assert.equal(login.status, 200)
  const setCookie = login.headers.get('set-cookie')!
  assert.match(setCookie, /HttpOnly/i)
  assert.match(setCookie, /Secure/i)
  assert.ok(!setCookie.includes('local-test-password'))
  const cookie = setCookie.split(';')[0]
  assert.equal((await fetchAt('/admin/dashboard', { headers: { cookie } })).status, 200)
  assert.equal((await fetchAt('/api/admin/hero-content', { method: 'PUT', headers: { cookie, origin: 'https://untrusted.example' }, body: '{}' })).status, 403)
  const old = await (await fetchAt('/api/admin/hero-content')).json()
  let media: string
  if (process.argv.includes('--after-restart')) {
    const saved = JSON.parse(await fs.readFile('.migration-tests/expected.json', 'utf8'))
    assert.deepEqual(old, saved.content)
    media = saved.media
  } else {
    const bytes = await fs.readFile('public/logo.png')
    const form = new FormData()
    form.set('file', new Blob([bytes], { type: 'image/png' }), 'fixture.png')
    form.set('folder', 'uploads')
    const upload = await fetchAt('/api/admin/upload', { method: 'POST', headers: { cookie }, body: form })
    assert.equal(upload.status, 200, await upload.clone().text())
    media = (await upload.json()).url
    const content = { ...old, tagline: 'Persistence check from isolated local staging', migrationTestPhoto: media }
    assert.equal((await fetchAt('/api/admin/hero-content', { method: 'PUT', headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(content) })).status, 200)
    assert.deepEqual(await (await fetchAt('/api/admin/hero-content')).json(), content)
    await fs.writeFile('.migration-tests/expected.json', JSON.stringify({ content, media }))
  }
  assert.deepEqual(Buffer.from(await (await fetchAt(media)).arrayBuffer()), await fs.readFile('public/logo.png'))
  assert.equal((await fetchAt(media, { headers: { range: 'bytes=0-9' } })).status, 206)
  assert.equal((await fetchAt('/media/config/private.json')).status, 404)
  assert.equal((await fetchAt('/api/telegram', { method: 'POST', body: '{}' })).status, 500, 'Messaging must be disabled in local test')
  console.log(process.argv.includes('--after-restart') ? 'PASS: content and uploaded bytes survived application restart' : 'PASS: public routes, login, authorization, editing, upload, media bytes, range requests')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
