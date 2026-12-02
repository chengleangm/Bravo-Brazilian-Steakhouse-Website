import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'

async function main() {
  const base = process.env.HTTP_SMOKE_BASE_URL || 'http://localhost:3100'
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
  const secondLogin = await fetchAt('/api/admin/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'local-test-password-not-production' }) })
  assert.equal(secondLogin.status, 200)
  const secondCookie = secondLogin.headers.get('set-cookie')!.split(';')[0]
  assert.equal((await fetchAt('/admin/dashboard', { headers: { cookie } })).status, 200)
  assert.equal((await fetchAt('/api/admin/hero-content', { method: 'PUT', headers: { cookie, origin: 'https://untrusted.example' }, body: '{}' })).status, 403)
  const missingVersion = await fetchAt('/api/admin/hero-content', {
    method: 'PUT',
    headers: { cookie, 'Content-Type': 'application/json' },
    body: '{}',
  })
  assert.equal(missingVersion.status, 428, 'admin saves must include the version read by the editor')
  const firstRead = await fetchAt('/api/admin/hero-content', { headers: { cookie } })
  const firstEtag = firstRead.headers.get('etag')
  assert.ok(firstEtag, 'admin content reads must return a version')
  let old = await firstRead.json()
  if (!process.argv.includes('--after-restart')) {
    const secondRead = await fetchAt('/api/admin/hero-content', { headers: { cookie: secondCookie } })
    assert.equal(secondRead.headers.get('etag'), firstEtag)
    const secondContent = await secondRead.json()
    const concurrentSaves = await Promise.all([
      fetchAt('/api/admin/hero-content', {
        method: 'PUT',
        headers: { cookie, 'Content-Type': 'application/json', 'If-Match': firstEtag },
        body: JSON.stringify({ ...old, simultaneousEdit: 'editor-one' }),
      }),
      fetchAt('/api/admin/hero-content', {
        method: 'PUT',
        headers: { cookie: secondCookie, 'Content-Type': 'application/json', 'If-Match': firstEtag },
        body: JSON.stringify({ ...secondContent, simultaneousEdit: 'editor-two' }),
      }),
    ])
    assert.deepEqual(concurrentSaves.map((response) => response.status).sort(), [200, 409])
    const conflict = concurrentSaves.find((response) => response.status === 409)
    assert.ok(conflict)
    assert.match((await conflict.json()).error, /changed in another admin session/i)
    const current = await fetchAt('/api/admin/hero-content', { headers: { cookie } })
    old = await current.json()
    assert.ok(['editor-one', 'editor-two'].includes(old.simultaneousEdit))
  }
  let media: string
  if (process.argv.includes('--after-restart')) {
    const saved = JSON.parse(await fs.readFile(process.env.HTTP_SMOKE_EXPECTED_FILE || '.migration-tests/expected.json', 'utf8'))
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
    const current = await fetchAt('/api/admin/hero-content', { headers: { cookie } })
    const save = await fetchAt('/api/admin/hero-content', {
      method: 'PUT',
      headers: { cookie, 'Content-Type': 'application/json', 'If-Match': current.headers.get('etag')! },
      body: JSON.stringify(content),
    })
    assert.equal(save.status, 200)
    assert.deepEqual(await (await fetchAt('/api/admin/hero-content')).json(), content)
    await fs.writeFile(process.env.HTTP_SMOKE_EXPECTED_FILE || '.migration-tests/expected.json', JSON.stringify({ content, media }))
  }
  assert.deepEqual(Buffer.from(await (await fetchAt(media)).arrayBuffer()), await fs.readFile('public/logo.png'))
  assert.equal((await fetchAt(media, { headers: { range: 'bytes=0-9' } })).status, 206)
  assert.equal((await fetchAt('/media/config/private.json')).status, 404)
  assert.equal((await fetchAt('/api/telegram', { method: 'POST', body: '{}' })).status, 500, 'Messaging must be disabled in local test')
  console.log(process.argv.includes('--after-restart') ? 'PASS: content and uploaded bytes survived application restart' : 'PASS: public routes, two-session conflict protection, login, authorization, editing, upload and media checks')
}
main().catch(error => { console.error(error); process.exitCode = 1 })
