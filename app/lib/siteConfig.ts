// Set at build and runtime. The new domain is deliberately not guessed.
export function siteOrigin() {
  const value = process.env.SITE_URL || process.env.APP_ORIGIN
  if (!value) return null
  const url = new URL(value)
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error('SITE_URL must be a bare HTTP(S) origin')
  if (url.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(url.hostname)) throw new Error('Public SITE_URL must use HTTPS')
  return url.origin
}
export const publicPaths = ['/', '/menu', '/about', '/location', '/promotions', '/gallery', '/contact', '/catering']
export function siteIndexable() { return process.env.SITE_INDEXABLE === 'true' && !!siteOrigin() }

export function pageMetadata(pathname: string) {
  const origin = siteOrigin()
  if (!origin) return {}
  const url = new URL(pathname, origin).href
  return { alternates: { canonical: url }, openGraph: { url, type: 'website' as const, siteName: 'BRAVO Brazilian Steakhouse' } }
}
