import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NextRequest } from 'next/server'

test('Telegram accepts only confirmed delivery, escapes HTML and handles rejection without sending messages', async () => {
  const previous = { ...process.env }
  const originalFetch = globalThis.fetch
  process.env.TELEGRAM_BOT_TOKEN = 'fixture-token-not-real'
  process.env.TELEGRAM_CHAT_ID = 'fixture-chat-not-real'
  let calls = 0
  let accepted = true
  globalThis.fetch = async (_input, options) => {
    calls++
    const body = JSON.parse(String(options?.body))
    assert.equal(body.chat_id, 'fixture-chat-not-real')
    assert.equal(body.text, '<b>Reservation</b> &lt;script&gt;test&lt;/script&gt;')
    return Response.json({ ok: accepted }, { status: accepted ? 200 : 400 })
  }
  try {
    const { POST } = await import('../app/api/telegram/route')
    const request = (body: unknown) => new NextRequest('http://localhost/api/telegram', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    assert.equal((await POST(request({ text: '<b>Reservation</b> <script>test</script>' }))).status, 200)
    accepted = false
    assert.equal((await POST(request({ text: '<b>Reservation</b> <script>test</script>' }))).status, 502)
    assert.equal((await POST(request({ text: '' }))).status, 400)
    assert.equal(calls, 2)
  } finally { globalThis.fetch = originalFetch; process.env = previous }
})
