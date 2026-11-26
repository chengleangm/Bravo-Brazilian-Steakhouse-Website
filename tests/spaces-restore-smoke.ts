import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import { verifySnapshot, rewriteDocuments, inventory, objectStore } from '../scripts/migration-lib'

async function main() {
  const env = { ...process.env, CONTENT_STORE:'spaces', SPACES_ENDPOINT:'http://127.0.0.1:59000', SPACES_REGION:'sgp1', SPACES_ACCESS_KEY_ID:'fixture', SPACES_SECRET_ACCESS_KEY:'fixture', SOURCE_MEDIA_ORIGINS:'https://pub-11575509112d4c2c97301ca8c6c4f447.r2.dev' }
  const stamp=Date.now()
  const source='backups/source-20261126-verified'
  const bucket=`spaces-restore-${stamp}`
  const backup=`backups/spaces-fixture-${stamp}`
  const run=(target:string,...args:string[])=>promisify(execFile)(process.execPath,['--import','tsx','scripts/migrate.ts',...args],{env:{...env,SPACES_BUCKET:target},windowsHide:true})
  await run(bucket,'import-spaces',source,'--apply')
  await assert.rejects(run(bucket,'import-spaces',source,'--apply'),/Destination bucket must be empty/)
  await run(bucket,'backup-spaces',backup)
  const saved=await verifySnapshot(backup)
  const original=await verifySnapshot(source)
  assert.deepEqual(saved.documents,rewriteDocuments(original,env.SOURCE_MEDIA_ORIGINS.split(',')))
  await run(`${bucket}-restored`,'import-spaces',backup,'--apply')
  await run(`${bucket}-restored`,'backup-spaces',`${backup}-restored`)
  const restored=await verifySnapshot(`${backup}-restored`)
  assert.deepEqual(saved.documents,restored.documents)
  assert.deepEqual(saved.entries,restored.entries)
  Object.assign(process.env,env,{SPACES_BUCKET:`${bucket}-restored`})
  assert.equal((await inventory(objectStore('SPACES'))).length,saved.entries.length)
  console.log(`PASS: R2 snapshot imported into Spaces fixture; ${Object.keys(saved.documents).length} documents and ${saved.entries.length} objects backed up/restored identically; overwrite refused`)
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
