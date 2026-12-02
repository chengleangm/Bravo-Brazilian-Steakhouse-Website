import { NextRequest, NextResponse } from 'next/server'
import { validAdminSession } from './app/lib/adminSession'

const PUBLIC_READ_APIS = /^\/api\/admin\/(menu-items|page-images|site-images|gallery|events|home-sections|hero-content|promo-video|short-videos|catering-content|contact-information|footer-settings|about-content)$/

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  // Only the explicitly approved alias redirects; staging hosts remain usable.
  const requestHosts = [
    request.nextUrl.hostname,
    request.headers.get('host')?.split(',')[0]?.trim(),
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim(),
  ].map((host) => host?.toLowerCase().replace(/:\d+$/, ''))
  if (requestHosts.includes('www.bravobraziliansteakhouse.com')) {
    const target = request.nextUrl.clone()
    target.protocol = 'https:'
    target.hostname = 'bravobraziliansteakhouse.com'
    target.port = ''
    return NextResponse.redirect(target, 308)
  }

  if (pathname.startsWith('/api/admin') && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    const origin = request.headers.get('origin')
    const expected = process.env.APP_ORIGIN || request.nextUrl.origin
    if (origin && origin !== expected) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })
    if (process.env.CONTENT_READ_ONLY === 'true' && pathname !== '/api/admin/auth') {
      return NextResponse.json({ error: 'Editing paused for migration' }, { status: 503 })
    }
  }

  if (pathname === '/admin' || pathname.startsWith('/api/admin/auth')) {
    return NextResponse.next()
  }

  // Allow public pages to read data (GET only) without admin session
  if (PUBLIC_READ_APIS.test(pathname) && request.method === 'GET') {
    return NextResponse.next()
  }

  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    const session = request.cookies.get('admin_session')
    if (!await validAdminSession(session?.value)) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      return NextResponse.redirect(new URL('/admin', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
