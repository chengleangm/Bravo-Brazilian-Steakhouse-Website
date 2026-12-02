import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getS3Client, readBlobJson } from '../app/api/admin/_utils/storage'
import { storageReadErrorResponse } from '../app/api/admin/_utils/cache'
import { siteOrigin, siteIndexable } from '../app/lib/siteConfig'

test('development does not connect to remote storage merely because credentials exist', async () => {
  const saved = {...process.env}
  try {
    Object.assign(process.env,{NODE_ENV:'development',CONTENT_STORE:'spaces',STORAGE_PROVIDER:'spaces',SPACES_BUCKET:'must-not-connect',SPACES_ENDPOINT:'https://invalid.example',SPACES_ACCESS_KEY_ID:'fake',SPACES_SECRET_ACCESS_KEY:'fake',ALLOW_REMOTE_STORAGE_IN_DEVELOPMENT:'false'})
    assert.equal(getS3Client(),null)
    assert.ok(await readBlobJson('hero-content','data/hero-content.json'))
  } finally { process.env=saved }
})

test('storage errors are unavailable responses, never successful defaults', async () => {
  const response=storageReadErrorResponse(new Error('test failure'),new Request('http://localhost/api/admin/menu-items'),{sample:'must not appear'})
  assert.equal(response.status,503)
  assert.ok(!(await response.text()).includes('must not appear'))
})

test('domain configuration refuses credentials and non-HTTPS public origins; indexing is opt-in', () => {
  const saved={...process.env}
  try {
    delete process.env.APP_ORIGIN; delete process.env.SITE_URL; delete process.env.SITE_INDEXABLE
    assert.equal(siteOrigin(),null); assert.equal(siteIndexable(),false)
    process.env.SITE_URL='https://new-domain.example'; process.env.SITE_INDEXABLE='true'
    assert.equal(siteOrigin(),'https://new-domain.example'); assert.equal(siteIndexable(),true)
    process.env.SITE_URL='https://user:password@example.com'; assert.throws(siteOrigin)
    process.env.SITE_URL='http://example.com'; assert.throws(siteOrigin)
  } finally {process.env=saved}
})
