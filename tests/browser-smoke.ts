import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      const page = await context.newPage()
      const errors: string[] = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto('http://localhost:3100/admin')
      await page.getByPlaceholder('Enter admin password').fill('local-test-password-not-production')
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()
      await page.waitForURL('**/admin/dashboard')
      for (const route of ['hero-content', 'menu', 'gallery', 'settings']) {
        await page.goto(`http://localhost:3100/admin/${route}`)
        await page.waitForLoadState('networkidle')
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
        assert.ok(fits, `${route} overflows at ${width}px`)
      }
      await page.goto('http://localhost:3100/admin/hero-content')
      await page.waitForLoadState('networkidle')
      await page.locator('input').first().fill(`Saved through ${width}px browser`)
      await page.screenshot({ path: `.migration-tests/admin-before-${width}.png`, fullPage: true })
      const [savedResponse] = await Promise.all([
        page.waitForResponse(response => response.url().endsWith('/api/admin/hero-content') && response.request().method() === 'PUT'),
        page.getByRole('button', { name: /Save/i }).click(),
      ])
      assert.equal(savedResponse.status(), 200)
      await page.screenshot({ path: `.migration-tests/admin-${width}.png`, fullPage: true })
      const content = await (await context.request.get('http://localhost:3100/api/admin/hero-content')).json()
      assert.equal(content.tagline, `Saved through ${width}px browser`)
      const expected = JSON.parse(await fs.readFile('.migration-tests/expected.json', 'utf8'))
      await fs.writeFile('.migration-tests/expected.json', JSON.stringify({ ...expected, content }))
      assert.deepEqual(errors, [], 'Browser runtime errors')
      console.log(`PASS: browser login, admin screens, no horizontal overflow, and content save at ${width}px`)
      await context.close()
    }
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
