import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { canAccessNye } from '@/lib/auth'
import { cleanReservation } from '@/lib/nye'

const DENIED = () => NextResponse.json({ error: 'Neovlašćen pristup' }, { status: 401 })

export async function GET() {
  if (!(await canAccessNye())) return DENIED()
  const { data, error } = await supabase
    .from('nye_reservations').select('*').order('sort_order').order('created_at')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request) {
  if (!(await canAccessNye())) return DENIED()
  let body
  try { body = await request.json() } catch { body = {} }
  const row = cleanReservation(body)
  if (!row) return NextResponse.json({ error: 'Nepoznat prostor' }, { status: 400 })
  if (body.sort_order !== undefined) row.sort_order = parseInt(body.sort_order, 10) || 0

  const { data, error } = await supabase.from('nye_reservations').insert([row]).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
