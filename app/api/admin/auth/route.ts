import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual, createHash } from 'node:crypto'
import { createAdminSession, SESSION_SECONDS } from '../../../lib/adminSession'
import { getDatabase } from '../../../lib/database'
import { noStoreHeaders } from '../_utils/cache'

const attempts = new Map<string, { count: number; expires: number }>()

export async function POST(request: NextRequest) {
  try {
    const adminPassword = process.env.ADMIN_PASSWORD
    if (!adminPassword || adminPassword.length < 16 || !process.env.ADMIN_SESSION_SECRET) {
      return NextResponse.json({ error: 'Admin credentials need secure configuration' }, { status: 503 })
    }
    // Global limit avoids trusting client-controlled proxy IP headers.
    const bucket = `login:${Math.floor(Date.now() / 600000)}`
    let count: number
    if (process.env.CONTENT_STORE === 'postgres') {
      const result = await getDatabase().query(`INSERT INTO admin_login_attempts (bucket, attempts, expires_at)
        VALUES ($1, 1, now() + interval '10 minutes')
        ON CONFLICT (bucket) DO UPDATE SET attempts = admin_login_attempts.attempts + 1 RETURNING attempts`, [bucket])
      count = result.rows[0].attempts
      await getDatabase().query('DELETE FROM admin_login_attempts WHERE expires_at < now()')
    } else {
      for (const [key, value] of attempts) if (value.expires < Date.now()) attempts.delete(key)
      const entry = attempts.get(bucket) || { count: 0, expires: Date.now() + 600000 }
      count = ++entry.count
      attempts.set(bucket, entry)
    }
    if (count > 20) return NextResponse.json({ error: 'Too many attempts. Try again in ten minutes.' }, { status: 429, headers: { 'Retry-After': '600' } })
    if (Number(request.headers.get('content-length')) > 4096) return NextResponse.json({ error: 'Request too large' }, { status: 413 })
    const { password } = await request.json()
    const digest = (text: string) => createHash('sha256').update(text).digest()
    if (typeof password !== 'string' || password.length > 1024 || !timingSafeEqual(digest(password), digest(adminPassword))) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401, headers: noStoreHeaders })
    }
    const response = NextResponse.json({ ok: true }, { headers: noStoreHeaders })
    response.cookies.set('admin_session', await createAdminSession(), {
      httpOnly: true, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_SECONDS, sameSite: 'strict',
    })
    return response
  } catch {
    return NextResponse.json({ error: 'Sign-in unavailable' }, { status: 503, headers: noStoreHeaders })
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true }, { headers: noStoreHeaders })
  response.cookies.delete('admin_session')
  return response
}
