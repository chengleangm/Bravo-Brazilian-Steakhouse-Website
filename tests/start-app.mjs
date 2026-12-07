import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import { spawn } from 'node:child_process'

const port = process.env.PORT || '3100'
const appOrigin = process.env.APP_ORIGIN || `http://localhost:${port}`
const child = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '-p', port, '-H', '127.0.0.1'], {
  stdio: 'inherit',
  windowsHide: true,
  env: {
    ...process.env,
    CONTENT_STORE: process.argv.includes('--spaces') ? 'spaces' : 'postgres', DATABASE_URL: process.env.DATABASE_URL || `postgresql://postgres:postgres@127.0.0.1:${process.env.DATABASE_PORT || '55432'}/postgres`,
    STORAGE_PROVIDER: 'spaces', SPACES_ENDPOINT: `http://127.0.0.1:${process.env.FIXTURE_S3_PORT || '59000'}`, SPACES_BUCKET: process.argv.includes('--spaces') ? 'spaces-content-fixture' : 'local-fixture',
    SPACES_ACCESS_KEY_ID: 'fixture', SPACES_SECRET_ACCESS_KEY: 'fixture', SPACES_REGION: 'sgp1', SPACES_PUBLIC_URL: '',
    ADMIN_PASSWORD: 'local-test-password-not-production', ADMIN_SESSION_SECRET: 'local-test-secret-with-at-least-32-characters',
    TELEGRAM_BOT_TOKEN: '', TELEGRAM_CHAT_ID: '',     APP_ORIGIN: appOrigin, CONTENT_READ_ONLY: 'false',
  },
})
process.on('SIGINT', () => child.kill())
process.on('SIGTERM', () => child.kill())
child.on('exit', code => { process.exitCode = code || 0 })
