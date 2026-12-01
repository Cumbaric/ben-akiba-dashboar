import { NextResponse } from 'next/server'
import { authenticate } from '@/lib/auth'
import { cookies } from 'next/headers'
import { SESSION_COOKIE, SESSION_MAX_AGE, createSessionToken } from '@/lib/session'

export async function POST(request) {
  let body
  try { body = await request.json() } catch { body = {} }
  const { username, password } = body

  const role = authenticate(username, password)
  if (!role) {
    return NextResponse.json({ error: 'Pogrešni podaci' }, { status: 401 })
  }

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, await createSessionToken(role), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MAX_AGE,
    path: '/',
  })

  return NextResponse.json({ ok: true, role })
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
  return NextResponse.json({ ok: true })
}
