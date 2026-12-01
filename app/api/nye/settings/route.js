import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { canAccessNye, getSession } from '@/lib/auth'
import { DEFAULT_SETTINGS, settingsFromRows } from '@/lib/nye'

export async function GET() {
  if (!(await canAccessNye())) return NextResponse.json({ error: 'Neovlašćen pristup' }, { status: 401 })
  const { data, error } = await supabase.from('nye_settings').select('*')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(settingsFromRows(data))
}

// Podešavanja događaja (početak, cena, izvođači) menja samo glavni admin
export async function PUT(request) {
  if (!(await getSession())) return NextResponse.json({ error: 'Neovlašćen pristup' }, { status: 401 })
  let body
  try { body = await request.json() } catch { body = {} }
  const rows = Object.keys(DEFAULT_SETTINGS)
    .filter(k => k in body)
    .map(k => ({ key: k, value: String(body[k] ?? '').slice(0, 200) }))
  if (rows.length) {
    const { error } = await supabase.from('nye_settings').upsert(rows)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
