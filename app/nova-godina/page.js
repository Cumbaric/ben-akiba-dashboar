import { supabase } from '@/lib/supabase'
import { getRole } from '@/lib/auth'
import { settingsFromRows } from '@/lib/nye'
import NyeBoard from './NyeBoard'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Nova godina | Ben Akiba' }

export default async function NovaGodinaPage() {
  const role = await getRole()
  const [{ data: reservations }, { data: settings }] = await Promise.all([
    supabase.from('nye_reservations').select('*').order('sort_order').order('created_at'),
    supabase.from('nye_settings').select('*'),
  ])

  return (
    <NyeBoard
      initialRows={reservations || []}
      initialSettings={settingsFromRows(settings)}
      isAdmin={role === 'admin'}
    />
  )
}
