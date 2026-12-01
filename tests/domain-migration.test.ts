import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NextRequest } from 'next/server'
import { middleware } from '../middleware'
import { pageMetadata, publicPaths } from '../app/lib/siteConfig'
import { existsSync } from 'node:fs'

test('www permanently redirects paths and queries while staging remains reachable', async () => {
  const response = await middleware(new NextRequest('https://www.bravobraziliansteakhouse.com/menu?category=grill'))
  assert.equal(response.status, 308)
  assert.equal(response.headers.get('location'), 'https://bravobraziliansteakhouse.com/menu?category=grill')
  assert.equal((await middleware(new NextRequest('https://staging.ondigitalocean.app/menu'))).headers.get('location'), null)
})

test('canonical URLs are route-specific and every sitemap entry has a page', () => {
  const previous = process.env.SITE_URL
  process.env.SITE_URL = 'https://bravobraziliansteakhouse.com'
  try {
    for (const route of publicPaths) {
      assert.ok(existsSync(`app${route === '/' ? '' : route}/page.tsx`), route)
      assert.equal(pageMetadata(route).alternates?.canonical, `https://bravobraziliansteakhouse.com${route}`)
    }
  } finally {
    if (previous === undefined) delete process.env.SITE_URL
    else process.env.SITE_URL = previous
  }
})
