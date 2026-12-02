import { siteOrigin, siteIndexable } from '../../lib/siteConfig'
export const dynamic = 'force-dynamic'
export async function GET() {
  const body = siteIndexable() ? `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${siteOrigin()}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n'
  return new Response(body, { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } })
}
