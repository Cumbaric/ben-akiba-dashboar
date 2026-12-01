import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { canAccessNye } from '@/lib/auth'
import { cleanReservation } from '@/lib/nye'

const DENIED = () => NextResponse.json({ error: 'Neovlašćen pristup' }, { status: 401 })

export async function PUT(request, { params }) {
  if (!(await canAccessNye())) return DENIED()
  const { id } = await params
  let body
  try { body = await request.json() } catch { body = {} }
  const patch = cleanReservation(body, { partial: true })
  if (!patch) return NextResponse.json({ error: 'Nepoznat prostor' }, { status: 400 })

  const { data, error } = await supabase
    .from('nye_reservations').update(patch).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(request, { params }) {
  if (!(await canAccessNye())) return DENIED()
  const { id } = await params
  const { error } = await supabase.from('nye_reservations').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
