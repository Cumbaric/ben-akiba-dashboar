export const VENUES = ['ground_floor', 'white_lounge', 'after']

export const DEFAULT_SETTINGS = {
  start: '21',
  price: '2200',
  performer_ground_floor: '',
  performer_white_lounge: '',
  performer_after: '',
}

export function settingsFromRows(rows) {
  const out = { ...DEFAULT_SETTINGS }
  for (const r of rows || []) if (r.key in out) out[r.key] = r.value ?? ''
  return out
}

// Samo dozvoljena polja, sa tipovima — ne propuštamo sirov body u bazu.
export function cleanReservation(body, { partial = false } = {}) {
  const out = {}
  if (!partial || 'venue' in body) {
    if (!VENUES.includes(body.venue)) return null
    out.venue = body.venue
  }
  if (!partial || 'name' in body) out.name = String(body.name ?? '').slice(0, 200)
  if (!partial || 'phone' in body) out.phone = String(body.phone ?? '').slice(0, 60)
  if (!partial || 'note' in body) out.note = String(body.note ?? '').slice(0, 500)
  if (!partial || 'num_people' in body) {
    const n = parseInt(body.num_people, 10)
    out.num_people = Number.isFinite(n) ? Math.min(Math.max(n, 1), 999) : 1
  }
  if (!partial || 'ticket_bought' in body) out.ticket_bought = !!body.ticket_bought
  return out
}
