import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NextRequest } from 'next/server'
import { middleware } from '../middleware'

test('redirects the www alias using the forwarded host while preserving path and query', async () => {
  const request = new NextRequest('https://bravo-website-jp66o.ondigitalocean.app/menu?source=test', {
    headers: { 'x-forwarded-host': 'www.bravobraziliansteakhouse.com' },
  })

  const response = await middleware(request)

  assert.equal(response.status, 308)
  assert.equal(response.headers.get('location'), 'https://bravobraziliansteakhouse.com/menu?source=test')
})
