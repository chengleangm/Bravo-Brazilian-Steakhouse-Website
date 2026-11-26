const encoder = new TextEncoder()
export const SESSION_SECONDS = 60 * 60 * 8

async function key() {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('ADMIN_SESSION_SECRET must contain at least 32 characters')
  // Changing the password invalidates existing sessions as well.
  return crypto.subtle.importKey('raw', encoder.encode(`${secret}:${process.env.ADMIN_PASSWORD}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

export async function createAdminSession() {
  const payload = `${Math.floor(Date.now() / 1000) + SESSION_SECONDS}.${crypto.randomUUID()}`
  const signature = await crypto.subtle.sign('HMAC', await key(), encoder.encode(payload))
  return `${payload}.${Array.from(new Uint8Array(signature), b => b.toString(16).padStart(2, '0')).join('')}`
}

export async function validAdminSession(token?: string) {
  try {
    if (!token || token.length > 200) return false
    const [expires, nonce, signature, extra] = token.split('.')
    if (extra || !/^\d+$/.test(expires) || !nonce || !/^[a-f0-9]{64}$/.test(signature)) return false
    const now = Math.floor(Date.now() / 1000)
    if (Number(expires) <= now || Number(expires) > now + SESSION_SECONDS) return false
    const bytes = Uint8Array.from(signature.match(/../g)!, b => parseInt(b, 16))
    return await crypto.subtle.verify('HMAC', await key(), bytes, encoder.encode(`${expires}.${nonce}`))
  } catch { return false }
}
