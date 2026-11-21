import { supabase } from '@/lib/supabase'

// Supabase vraća najviše 1000 redova po upitu, pa čitamo u stranicama
// da zbirovi po događaju ne bi bili odsečeni.
export async function fetchAllReservations(columns, eventIds) {
  const PAGE = 1000
  const all = []
  for (let from = 0; ; from += PAGE) {
    let q = supabase.from('reservations').select(columns).order('id').range(from, from + PAGE - 1)
    if (eventIds) q = q.in('event_id', eventIds.length ? eventIds : ['00000000-0000-0000-0000-000000000000'])
    const { data, error } = await q
    if (error || !data) break
    all.push(...data)
    if (data.length < PAGE) break
  }
  return all
}
