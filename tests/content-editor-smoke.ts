import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const base = process.env.HTTP_SMOKE_BASE_URL || 'http://localhost:3100'
const stateFile = process.env.CONTENT_EDITOR_EXPECTED_FILE || path.join(tmpdir(), 'bravo-content-editor-expected.json')
const afterRestart = process.argv.includes('--after-restart')
const localPassword = 'local-test-password-not-production'
const existingEditorEndpoints = [
  'hero-content',
  'home-sections',
  'page-images',
  'site-images',
  'promo-video',
  'menu-items',
  'events',
  'catering-content',
  'gallery',
  'short-videos',
]

type JsonRecord = Record<string, unknown>

async function main() {
  const fetchAt = (url: string, options?: RequestInit) => fetch(base + url, options)
  const login = await fetchAt('/api/admin/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: localPassword }),
  })
  assert.equal(login.status, 200)
  const cookie = login.headers.get('set-cookie')?.split(';')[0]
  assert.ok(cookie)
  assert.ok(!cookie.includes(localPassword))

  const unauthorizedAboutSave = await fetchAt('/api/admin/about-content', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  })
  assert.equal(unauthorizedAboutSave.status, 401)

  const businessResponse = await fetchAt('/api/admin/contact-information')
  assert.equal(businessResponse.status, 200)
  const businessEtag = businessResponse.headers.get('etag')
  assert.ok(businessEtag)
  const businessWithLegacyField = (await businessResponse.json()) as JsonRecord
  const { phoneNumber: _legacyPhoneNumber, ...business } = businessWithLegacyField

  const aboutResponse = await fetchAt('/api/admin/about-content')
  assert.equal(aboutResponse.status, 200)
  const aboutEtag = aboutResponse.headers.get('etag')
  assert.ok(aboutEtag)
  const about = (await aboutResponse.json()) as JsonRecord

  if (afterRestart) {
    const saved = JSON.parse(await fs.readFile(stateFile, 'utf8')) as {
      business: JsonRecord
      about: JsonRecord
      footer: JsonRecord
      existingEditors: Record<string, unknown>
    }
    assert.deepEqual(business, saved.business, 'business information persisted across restart')
    assert.deepEqual(about, saved.about, 'About content persisted across restart')

    const footerResponse = await fetchAt('/api/admin/footer-settings')
    assert.equal(footerResponse.status, 200)
    assert.deepEqual(await footerResponse.json(), saved.footer, 'footer settings persisted across restart')
    for (const endpoint of existingEditorEndpoints) {
      const response = await fetchAt(`/api/admin/${endpoint}`, { headers: { cookie, 'X-Admin-Editor': '1' } })
      assert.equal(response.status, 200, `${endpoint} loaded after restart`)
      assert.deepEqual(
        await response.json(),
        saved.existingEditors[endpoint],
        `${endpoint} persisted across restart`,
      )
    }
    assert.equal((await fetchAt('/about')).status, 200)
    assert.equal((await fetchAt('/contact')).status, 200)
    console.log('PASS: all admin content documents persisted across restart')
    return
  }

  const nextBusiness = {
    ...business,
    restaurantName: 'Isolated Bravo Content Test',
    addressLabel: 'Temporary test location, Phnom Penh',
    phoneNumbers: ['+855 23 111 222', '+855 78 111 222'],
  }
  const businessSave = await fetchAt('/api/admin/contact-information', {
    method: 'PUT',
    headers: {
      cookie,
      'Content-Type': 'application/json',
      'If-Match': businessEtag,
    },
    body: JSON.stringify(nextBusiness),
  })
  assert.equal(businessSave.status, 200, await businessSave.clone().text())
  const savedBusinessResult = (await businessSave.json()) as { ok?: boolean; data?: JsonRecord }
  assert.equal(savedBusinessResult.ok, true)
  const savedBusinessResponse = await fetchAt('/api/admin/contact-information')
  const savedBusinessWithLegacyField = (await savedBusinessResponse.json()) as JsonRecord
  const { phoneNumber: _savedLegacyPhoneNumber, ...savedBusiness } = savedBusinessWithLegacyField
  assert.deepEqual(savedBusiness, nextBusiness)

  const staleBusinessSave = await fetchAt('/api/admin/contact-information', {
    method: 'PUT',
    headers: {
      cookie,
      'Content-Type': 'application/json',
      'If-Match': businessEtag,
    },
    body: JSON.stringify({ ...nextBusiness, restaurantName: 'Stale editor value' }),
  })
  assert.equal(staleBusinessSave.status, 409, 'stale business edits must be rejected')

  const nextAbout = {
    ...about,
    heroTitle: 'Isolated About Content Test',
    storyParagraphs: ['Temporary isolated persistence check.', ...((about.storyParagraphs as string[]).slice(1))],
  }
  const aboutSave = await fetchAt('/api/admin/about-content', {
    method: 'PUT',
    headers: {
      cookie,
      'Content-Type': 'application/json',
      'If-Match': aboutEtag,
    },
    body: JSON.stringify(nextAbout),
  })
  assert.equal(aboutSave.status, 200, await aboutSave.clone().text())
  const savedAboutResult = (await aboutSave.json()) as { ok?: boolean; content?: JsonRecord }
  assert.equal(savedAboutResult.ok, true)
  assert.deepEqual(await (await fetchAt('/api/admin/about-content')).json(), nextAbout)

  const footerResponse = await fetchAt('/api/admin/footer-settings')
  assert.equal(footerResponse.status, 200)
  const footerEtag = footerResponse.headers.get('etag')
  assert.ok(footerEtag)
  const footer = (await footerResponse.json()) as JsonRecord
  const nextFooter = { ...footer, copyrightText: 'Temporary isolated footer save check.' }
  const footerSave = await fetchAt('/api/admin/footer-settings', {
    method: 'PUT',
    headers: {
      cookie,
      'Content-Type': 'application/json',
      'If-Match': footerEtag,
    },
    body: JSON.stringify(nextFooter),
  })
  assert.equal(footerSave.status, 200, await footerSave.clone().text())
  const savedFooterResult = (await footerSave.json()) as { ok?: boolean; settings?: JsonRecord }
  assert.equal(savedFooterResult.ok, true)
  assert.deepEqual(await (await fetchAt('/api/admin/footer-settings')).json(), nextFooter)

  const existingEditors: Record<string, unknown> = {}
  for (const endpoint of existingEditorEndpoints) {
    const url = `/api/admin/${endpoint}`
    const editorResponse = await fetchAt(url, { headers: { cookie, 'X-Admin-Editor': '1' } })
    assert.equal(editorResponse.status, 200, `${endpoint} loaded`)
    const editorEtag = editorResponse.headers.get('etag')
    assert.ok(editorEtag, `${endpoint} returned a content version`)
    const editorContent = await editorResponse.json()
    const editorSave = await fetchAt(url, {
      method: 'PUT',
      headers: {
        cookie,
        'Content-Type': 'application/json',
        'If-Match': editorEtag,
      },
      body: JSON.stringify(editorContent),
    })
    assert.equal(editorSave.status, 200, `${endpoint} saved to isolated storage`)
    const persistedResponse = await fetchAt(url, { headers: { cookie, 'X-Admin-Editor': '1' } })
    assert.equal(persistedResponse.status, 200, `${endpoint} reloaded after save`)
    const persistedContent = await persistedResponse.json()
    assert.deepEqual(persistedContent, editorContent, `${endpoint} matched its saved content`)
    existingEditors[endpoint] = persistedContent
  }

  assert.equal((await fetchAt('/about')).status, 200)
  assert.equal((await fetchAt('/contact')).status, 200)
  await fs.writeFile(
    stateFile,
    JSON.stringify({
      business: savedBusiness,
      about: nextAbout,
      footer: nextFooter,
      existingEditors,
    }),
    'utf8',
  )
  console.log('PASS: all admin content endpoints saved and read back with version checks')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Content editor smoke failed')
  process.exitCode = 1
})
