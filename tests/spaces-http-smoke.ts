import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {S3Client,GetObjectCommand,ListObjectsV2Command} from '@aws-sdk/client-s3'
import {promises as fs} from 'node:fs'
const client=new S3Client({endpoint:'http://127.0.0.1:59000',region:'sgp1',credentials:{accessKeyId:'fixture',secretAccessKey:'fixture'},forcePathStyle:true})
const Bucket='spaces-content-fixture'
async function read(Key:string){return Buffer.from(await (await client.send(new GetObjectCommand({Bucket,Key}))).Body!.transformToByteArray())}
async function main(){
  const menu=await read('config/menu-items.json')
  const hero=await read('config/hero-content.json')
  await promisify(execFile)(process.execPath,['--import','tsx','tests/http-smoke.ts'],{windowsHide:true})
  assert.deepEqual(await read('config/menu-items.json'),menu,'Editing hero must preserve menu')
  const history=await client.send(new ListObjectsV2Command({Bucket,Prefix:'revisions/hero-content/'}))
  const keys=(history.Contents||[]).map(x=>x.Key!).filter(k=>k.startsWith('revisions/hero-content/'))
  let found=false
  for(const key of keys)if((await read(key)).equals(hero))found=true
  assert.ok(found,'Previous hero document must be archived')
  await fs.writeFile('.migration-tests/spaces-menu-before-redeploy.json',menu)
  console.log('PASS: Spaces admin edits and uploads; changing hero preserved menu and archived previous hero')
}
main().catch(e=>{console.error(e);process.exitCode=1})
