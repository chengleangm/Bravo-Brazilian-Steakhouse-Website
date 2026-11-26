import { NextRequest, NextResponse } from 'next/server'
import { validAdminSession } from './app/lib/adminSession'

const PUBLIC_READ_APIS = /^\/api\/admin\/(menu-items|page-images|site-images|gallery|events|home-sections|hero-content|promo-video|short-videos|catering-content|contact-information|footer-settings)$/

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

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
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
