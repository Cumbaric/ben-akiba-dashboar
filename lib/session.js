// Potpisan admin token (HMAC-SHA256, Web Crypto — radi i u middleware-u i u rutama).
// Format: "<rola>.<istek_u_ms>.<potpis>". Rola je deo potpisa, pa se ne može izmeniti.
// Role: 'admin' (sve) i 'nye' (samo sekcija Nova godina).

export const SESSION_COOKIE = 'admin_session'
export const ROLE_ADMIN = 'admin'
export const ROLE_NYE = 'nye'
export const SESSION_MAX_AGE = 60 * 60 * 8 // 8 sati (sekunde)

function getSecret() {
  // Preporuka: postavi poseban SESSION_SECRET (dugačak nasumičan string).
  // Do tada se koristi ADMIN_PASSWORD, koji je takođe tajan na serveru.
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || ''
}

const enc = new TextEncoder()

async function sign(payload) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(getSecret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload))
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('')
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function createSessionToken(role = ROLE_ADMIN) {
  const payload = `${role}.${Date.now() + SESSION_MAX_AGE * 1000}`
  return `${payload}.${await sign(payload)}`
}

// Vraća rolu ('admin' | 'nye') ili null ako token nije validan.
export async function verifySessionToken(token) {
  if (!token || !getSecret()) return null
  const [role, exp, sig] = String(token).split('.')
  if (role !== ROLE_ADMIN && role !== ROLE_NYE) return null
  if (!exp || !sig || !/^\d+$/.test(exp)) return null
  if (Number(exp) < Date.now()) return null
  return safeEqual(sig, await sign(`${role}.${exp}`)) ? role : null
}
