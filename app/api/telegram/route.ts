import { NextRequest, NextResponse } from 'next/server'

const TOKEN = process.env.TELEGRAM_BOT_TOKEN
const CHAT_ID = process.env.TELEGRAM_CHAT_ID
const MAX_REQUEST_BYTES = 32 * 1024
const MAX_MESSAGE_LENGTH = 4000

async function readRequestText(req: NextRequest): Promise<{ text: string } | { tooLarge: true } | null> {
  const contentLength = req.headers.get('content-length')
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) return null
    if (Number(contentLength) > MAX_REQUEST_BYTES) return { tooLarge: true }
  }

  const reader = req.body?.getReader()
  if (!reader) return null

  const chunks: Uint8Array[] = []
  let totalBytes = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      if (totalBytes > MAX_REQUEST_BYTES) return { tooLarge: true }
      chunks.push(value)
    }
  } catch {
    return null
  }

  const bytes = new Uint8Array(totalBytes)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }

  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) }
  } catch {
    return null
  }
}

function sanitizeTelegramHtml(text: string) {
  return text
    .replace(/&(?!(?:amp|lt|gt|quot|#\d+|#x[\da-f]+);)/gi, '&amp;')
    .replace(/<[^>]*>|[<>]/g, tag => {
      if (/^<\/?b>$/i.test(tag)) return tag
      return tag.replace(/</g, '&lt;').replace(/>/g, '&gt;')
    })
}

export async function POST(req: NextRequest) {
  if (!TOKEN || !CHAT_ID) {
    return NextResponse.json({ error: 'Telegram not configured' }, { status: 500 })
  }

  if (req.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
    return NextResponse.json({ error: 'Content-Type must be application/json' }, { status: 415 })
  }

  const requestText = await readRequestText(req)
  if (requestText === null) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  if ('tooLarge' in requestText) {
    return NextResponse.json({ error: 'Request body is too large' }, { status: 413 })
  }

  const requestBody = requestText.text
  let body: unknown
  try {
    body = JSON.parse(requestBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (typeof body !== 'object' || body === null || Array.isArray(body) || !('text' in body)) {
    return NextResponse.json({ error: 'Message text is required' }, { status: 400 })
  }

  const { text } = body
  if (typeof text !== 'string' || !text.trim()) {
    return NextResponse.json({ error: 'Message text is required' }, { status: 400 })
  }
  if (text.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json({ error: 'Message is too long' }, { status: 400 })
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: CHAT_ID, text: sanitizeTelegramHtml(text), parse_mode: 'HTML' }),
    })

    let data: { ok?: boolean }
    try {
      data = await res.json()
    } catch {
      return NextResponse.json({ error: 'Telegram returned an invalid response' }, { status: 502 })
    }

    if (!res.ok || data.ok !== true) {
      return NextResponse.json({ error: 'Telegram did not accept the message' }, { status: 502 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[telegram send error]', err instanceof Error ? err.name : 'Unknown error')
    return NextResponse.json({ error: 'Failed to contact Telegram' }, { status: 502 })
  }
}
