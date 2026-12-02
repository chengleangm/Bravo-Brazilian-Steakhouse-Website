import { siteOrigin, siteIndexable, publicPaths } from '../../lib/siteConfig'
export const dynamic = 'force-dynamic'
export async function GET() {
  const origin = siteOrigin()
  const urls = origin && siteIndexable() ? publicPaths.map(p => `<url><loc>${origin}${p}</loc></url>`).join('') : ''
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'no-store' } })
}
