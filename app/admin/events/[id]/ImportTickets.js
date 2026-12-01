'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { parseTicketsCsv, normalizePhone } from '@/lib/ticketsImport'
import styles from '../../admin.module.css'

// Uvoz tickets.rs "Transactions" CSV-a u sekciju tickets.rs ovog događaja
export default function ImportTickets({ event, reservations }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [parsed, setParsed] = useState(null)
  const [picked, setPicked] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState('')

  const ticketRows = reservations.filter(r => r.section === 'tickets')
  const knownTrn = new Set(ticketRows.map(r => r.ticket_trn_id).filter(Boolean))
  const knownPhones = new Set(ticketRows.map(r => normalizePhone(r.phone)).filter(Boolean))

  // dd.mm.yyyy iz datuma događaja, da uhvatimo uvoz pogrešnog fajla
  const [y, m, d] = String(event.date).slice(0, 10).split('-')
  const eventDate = `${d}.${m}.${y}`
  const dateMismatch = parsed && parsed.eventTitle && !parsed.eventTitle.includes(eventDate)

  function status(o) {
    if (knownTrn.has(o.trnId)) return 'imported'
    if (o.phone && knownPhones.has(normalizePhone(o.phone))) return 'maybe'
    return 'new'
  }

  async function onFile(e) {
    const file = e.target.files?.[0]
    setError(''); setDone(''); setParsed(null)
    if (!file) return
    try {
      const result = parseTicketsCsv(await file.text())
      setParsed(result)
      setPicked(Object.fromEntries(result.orders.map(o => [o.trnId, status(o) === 'new'])))
    } catch (err) {
      setError(err.message)
    }
    e.target.value = ''
  }

  async function runImport() {
    const chosen = parsed.orders.filter(o => picked[o.trnId] && status(o) !== 'imported')
    if (!chosen.length) return
    setBusy(true); setError('')
    let added = 0
    let order = ticketRows.length
    try {
      for (const o of chosen) {
        const res = await fetch('/api/reservations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event_id: event.id,
            section: 'tickets',
            name: o.name,
            phone: o.phone,
            num_people: o.count,
            confirmed: false,
            sort_order: order++,
            ticket_trn_id: o.trnId,
          }),
        })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error || 'Greška pri upisu')
        }
        added++
      }
      setDone(`Dodato ${added} ${added === 1 ? 'rezervacija' : 'rezervacija'}.`)
      setParsed(null)
      router.refresh()
    } catch (err) {
      setError(`${err.message} (uspešno dodato: ${added})`)
      if (added) router.refresh()
    }
    setBusy(false)
  }

  const chosenCount = parsed ? parsed.orders.filter(o => picked[o.trnId] && status(o) !== 'imported').length : 0
  const chosenPeople = parsed
    ? parsed.orders.filter(o => picked[o.trnId] && status(o) !== 'imported').reduce((s, o) => s + o.count, 0)
    : 0

  return (
    <>
      <button className={styles.btnSecondary} style={{ padding: '10px 18px' }} onClick={() => setOpen(o => !o)}>
        🎟 Uvezi sa tickets.rs
      </button>

      {open && (
        <div style={{
          gridColumn: '1 / -1', flexBasis: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', padding: 16, marginTop: 6,
        }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 10 }}>
            U tickets.rs Promoter panelu otvori <b>Transactions</b> za ovaj događaj, pa
            disketa → <b>CSV (comma delimited)</b> i izaberi preuzeti fajl. Redovi se grupišu po porudžbini
            (broj karata = broj osoba). Već uvezene porudžbine se preskaču.
          </p>
          <input type="file" accept=".csv,text/csv" onChange={onFile} />

          {error && <div style={{ color: 'var(--red)', marginTop: 10, fontSize: 14 }}>{error}</div>}
          {done && <div style={{ color: 'var(--green)', marginTop: 10, fontSize: 14 }}>{done}</div>}

          {parsed && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>
                {parsed.eventTitle && <div>Fajl: <b style={{ color: '#fff' }}>{parsed.eventTitle}</b></div>}
                <div>{parsed.orders.length} porudžbina · {parsed.tickets} karata u fajlu</div>
              </div>
              {dateMismatch && (
                <div style={{ color: 'var(--yellow)', fontSize: 14, marginBottom: 10 }}>
                  ⚠ Datum u fajlu se ne poklapa sa ovim događajem ({eventDate}). Proveri da si izabrao pravi fajl.
                </div>
              )}
              <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead>
                    <tr style={{ textAlign: 'left', color: 'var(--text-secondary)', fontSize: 12 }}>
                      <th style={{ padding: 8, width: 36 }}></th>
                      <th style={{ padding: 8 }}>Ime i prezime</th>
                      <th style={{ padding: 8 }}>Telefon</th>
                      <th style={{ padding: 8 }}>Osoba</th>
                      <th style={{ padding: 8 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.orders.map(o => {
                      const st = status(o)
                      return (
                        <tr key={o.trnId} style={{ borderTop: '1px solid var(--border)', opacity: st === 'imported' ? 0.5 : 1 }}>
                          <td style={{ padding: 8 }}>
                            <input
                              type="checkbox"
                              disabled={st === 'imported'}
                              checked={!!picked[o.trnId] && st !== 'imported'}
                              onChange={e => setPicked(p => ({ ...p, [o.trnId]: e.target.checked }))}
                            />
                          </td>
                          <td style={{ padding: 8 }}>{o.name || '—'}</td>
                          <td style={{ padding: 8 }}>{o.phone || '—'}</td>
                          <td style={{ padding: 8 }}>{o.count}</td>
                          <td style={{ padding: 8, fontSize: 12 }}>
                            {st === 'imported' && <span style={{ color: 'var(--text-muted)' }}>već uvezeno</span>}
                            {st === 'maybe' && <span style={{ color: 'var(--yellow)' }}>isti telefon već postoji u tickets.rs listi</span>}
                            {st === 'new' && <span style={{ color: 'var(--green)' }}>novo</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12 }}>
                <button className={styles.btnPrimary} onClick={runImport} disabled={busy || !chosenCount}>
                  {busy ? 'Uvozim...' : `Uvezi ${chosenCount} (${chosenPeople} osoba)`}
                </button>
                <button className={styles.btnSecondary} style={{ padding: '10px 18px' }} onClick={() => setParsed(null)}>
                  Otkaži
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}
