import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NextRequest } from 'next/server'
import { DELETE, POST } from '../app/api/admin/auth/route'
import { validAdminSession } from '../app/lib/adminSession'

test('admin auth accepts 14-character passwords and retains session protections', async () => {
  const previous = { ...process.env }
  process.env.ADMIN_PASSWORD = '12345678901234'
  process.env.ADMIN_SESSION_SECRET = 'test-session-secret-with-at-least-32-chars'
  delete process.env.CONTENT_STORE

  const request = (password: string) => new NextRequest('http://localhost/api/admin/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  })

  try {
    const login = await POST(request('12345678901234'))
    assert.equal(login.status, 200)
    const setCookie = login.headers.get('set-cookie') ?? ''
    assert.match(setCookie, /admin_session=/)
    assert.match(setCookie, /HttpOnly/i)
    assert.match(setCookie, /SameSite=Strict/i)
    const session = setCookie.match(/admin_session=([^;]+)/)?.[1]
    assert.ok(session)
    assert.equal(await validAdminSession(session), true)
    assert.equal(await validAdminSession(session), true, 'unchanged credentials retain a valid session')

    process.env.ADMIN_SESSION_SECRET = 'different-session-secret-with-at-least-32-chars'
    assert.equal(await validAdminSession(session), false, 'changing the session secret invalidates existing sessions')
    process.env.ADMIN_SESSION_SECRET = 'test-session-secret-with-at-least-32-chars'
    assert.equal(await validAdminSession(session), true)

    const rejected = await POST(request('incorrect-password'))
    assert.equal(rejected.status, 401)

    const logout = await DELETE()
    assert.equal(logout.status, 200)
    assert.match(logout.headers.get('set-cookie') ?? '', /admin_session=;/)

    const secondLogin = await POST(request('12345678901234'))
    assert.equal(secondLogin.status, 200)
    const secondSession = secondLogin.headers.get('set-cookie')?.match(/admin_session=([^;]+)/)?.[1]
    assert.ok(secondSession)
    assert.equal(await validAdminSession(secondSession), true)

    process.env.ADMIN_PASSWORD = '1234567890123'
    assert.equal((await POST(request('1234567890123'))).status, 503)
  } finally {
    process.env = previous
  }
})
