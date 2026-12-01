import { cookies } from 'next/headers'
import { timingSafeEqual } from 'node:crypto'
import { SESSION_COOKIE, ROLE_ADMIN, ROLE_NYE, verifySessionToken } from '@/lib/session'

// Rola trenutnog korisnika: 'admin' | 'nye' | null
export async function getRole() {
  const cookieStore = await cookies()
  return verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value)
}

// Samo glavni admin (true/false). Sve postojeće admin rute koriste ovo,
// pa 'nye' korisnici nemaju pristup ničemu osim Nova godina sekciji.
export async function getSession() {
  return (await getRole()) === ROLE_ADMIN
}

// Admin ili 'nye' zaposleni — za Nova godina rute.
export async function canAccessNye() {
  const role = await getRole()
  return role === ROLE_ADMIN || role === ROLE_NYE
}

function safeEq(a, b) {
  const ba = Buffer.from(String(a ?? ''))
  const bb = Buffer.from(String(b ?? ''))
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

// NYE_USERS="korisnik1:lozinka1,korisnik2:lozinka2"
function getNyeUsers() {
  return (process.env.NYE_USERS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .map(pair => {
      const i = pair.indexOf(':')
      return i > 0 ? { username: pair.slice(0, i), password: pair.slice(i + 1) } : null
    })
    .filter(u => u && u.password)
}

// Vraća rolu za ispravne kredencijale, inače null.
export function authenticate(username, password) {
  if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
    const u = safeEq(username, process.env.ADMIN_USERNAME)
    const p = safeEq(password, process.env.ADMIN_PASSWORD)
    if (u && p) return ROLE_ADMIN
  }
  let match = false
  for (const user of getNyeUsers()) {
    // bez prevremenog izlaska, da vreme odgovora ne otkriva korisnike
    const u = safeEq(username, user.username)
    const p = safeEq(password, user.password)
    if (u && p) match = true
  }
  return match ? ROLE_NYE : null
}
