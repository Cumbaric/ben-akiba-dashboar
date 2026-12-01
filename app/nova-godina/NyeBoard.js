'use client'

import { useRef, useState } from 'react'
import styles from './nye.module.css'
import { VENUE_META } from './nyePdf'
import { smsHref, telHref } from '@/lib/phone'

const VENUE_STYLE = {
  ground_floor: { cls: 'ground', icon: '👥' },
  white_lounge: { cls: 'lounge', icon: '🍸' },
  after: { cls: 'after', icon: '★' },
}

const sum = (list, pick = () => true) =>
  list.filter(pick).reduce((s, r) => s + (r.num_people || 0), 0)

async function api(url, method, body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Greška pri čuvanju')
  }
  return res.json()
}

// Isti princip kao na ostalim događajima: klik na red -> izmena, ✓ čuva, ✕ otkazuje
function GuestRow({ row, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ name: row.name, phone: row.phone, num_people: row.num_people, note: row.note })
  const f = key => e => setForm(v => ({ ...v, [key]: e.target.value }))

  async function save() {
    setBusy(true)
    const ok = await onUpdate(row.id, form)
    setBusy(false)
    if (ok) setEditing(false)
  }
  function startEdit() {
    setForm({ name: row.name, phone: row.phone, num_people: row.num_people, note: row.note })
    setEditing(true)
  }
  const dash = <span style={{ color: 'var(--text-muted)' }}>—</span>

  if (editing) {
    return (
      <div className={`${styles.row} ${styles.editingRow}`}>
        <input className={styles.input} value={form.name} onChange={f('name')} placeholder="Ime i prezime" autoFocus />
        <input className={styles.input} value={form.phone} onChange={f('phone')} placeholder="Telefon" type="tel" inputMode="tel" />
        <input className={`${styles.input} ${styles.numInput}`} type="number" inputMode="numeric" min="1" value={form.num_people}
          onChange={e => setForm(v => ({ ...v, num_people: parseInt(e.target.value, 10) || 1 }))} />
        <span />
        <input className={styles.input} value={form.note} onChange={f('note')} placeholder="Napomena" />
        <div className={styles.rowBtns}>
          <button className={styles.okBtn} onClick={save} disabled={busy}>✓</button>
          <button className={styles.cancelBtn} onClick={() => setEditing(false)}>✕</button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.row}>
      <span className={`${styles.cell} ${styles.nameCell}`} onClick={startEdit}>{row.name || dash}</span>
      <span className={`${styles.cell} ${styles.phoneCell}`} onClick={startEdit}>
        <span>{row.phone || dash}</span>
        {telHref(row.phone) && (
          <span className={styles.contactLinks} onClick={e => e.stopPropagation()}>
            <a href={telHref(row.phone)} title="Pozovi">📞</a>
            <a href={smsHref(row.phone)} title="Pošalji SMS">✉</a>
          </span>
        )}
      </span>
      <span className={`${styles.cell} ${styles.numCell}`} onClick={startEdit}>{row.num_people}</span>
      <label className={styles.check}>
        <input type="checkbox" checked={row.ticket_bought}
          onChange={e => onUpdate(row.id, { ticket_bought: e.target.checked })} />
        <span />
      </label>
      <span className={styles.cell} onClick={startEdit}>{row.note || dash}</span>
      <button className={styles.delBtn} onClick={() => onDelete(row.id)} title="Obriši">🗑</button>
    </div>
  )
}

function AddRow({ venue, onAdd }) {
  const empty = { name: '', phone: '', num_people: 1, note: '', ticket_bought: false }
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState(empty)
  const f = key => e => setForm(v => ({ ...v, [key]: e.target.value }))

  async function add() {
    if (!form.name && !form.phone) return
    setBusy(true)
    const ok = await onAdd(venue, form)
    setBusy(false)
    if (ok) { setForm(empty); setAdding(false) }
  }

  if (!adding) {
    return <button className={styles.addBtn} onClick={() => setAdding(true)}>＋ Dodaj gosta</button>
  }
  return (
    <div className={`${styles.row} ${styles.addingRow}`}>
      <input className={styles.input} value={form.name} onChange={f('name')} placeholder="Ime i prezime" autoFocus />
      <input className={styles.input} value={form.phone} onChange={f('phone')} placeholder="Telefon" type="tel" inputMode="tel" />
      <input className={`${styles.input} ${styles.numInput}`} type="number" inputMode="numeric" min="1" value={form.num_people}
        onChange={e => setForm(v => ({ ...v, num_people: parseInt(e.target.value, 10) || 1 }))} />
      <label className={styles.check}>
        <input type="checkbox" checked={form.ticket_bought}
          onChange={e => setForm(v => ({ ...v, ticket_bought: e.target.checked }))} />
        <span />
      </label>
      <input className={styles.input} value={form.note} onChange={f('note')} placeholder="Napomena" />
      <div className={styles.rowBtns}>
        <button className={styles.okBtn} onClick={add} disabled={busy}>✓</button>
        <button className={styles.cancelBtn} onClick={() => setAdding(false)}>✕</button>
      </div>
    </div>
  )
}

function Panel({ v, rows, settings, onUpdate, onDelete, onAdd }) {
  const list = rows.filter(r => r.venue === v.key)
  const st = VENUE_STYLE[v.key]
  const performer = settings[v.perf]
  return (
    <section className={`${styles.panel} ${styles[st.cls]}`}>
      <header className={styles.panelHead}>
        <span className={styles.panelIcon}>{st.icon}</span>
        <h2 className={styles.panelTitle}>{v.label}</h2>
        <span className={styles.performers}>
          <b>Nastupaju:</b> {performer || <i>Ime izvođača / DJ-a</i>}
        </span>
        <span className={styles.counts}>{sum(list)} os. · {sum(list, r => r.ticket_bought)} karata</span>
      </header>
      <div className={styles.table}>
        <div className={`${styles.row} ${styles.headRow}`}>
          <span>Ime i prezime</span><span>Telefon</span><span>Br. osoba</span>
          <span>Kupljena karta</span><span>Napomena</span><span />
        </div>
        {list.map(r => (
          <GuestRow key={r.id} row={r} onUpdate={onUpdate} onDelete={onDelete} />
        ))}
        {!list.length && <div className={styles.empty}>Nema rezervacija</div>}
        <AddRow venue={v.key} onAdd={onAdd} />
      </div>
    </section>
  )
}

export default function NyeBoard({ initialRows, initialSettings, isAdmin }) {
  const [rows, setRowsState] = useState(initialRows)
  const rowsRef = useRef(initialRows)
  const [settings, setSettings] = useState(initialSettings)
  const [draft, setDraft] = useState(null) // uređivanje događaja
  const [status, setStatus] = useState({ type: '', text: '' })
  const [pdfLoading, setPdfLoading] = useState(false)
  const statusTimer = useRef(null)

  function setRows(next) {
    rowsRef.current = next
    setRowsState(next)
  }

  function flash(type, text) {
    clearTimeout(statusTimer.current)
    setStatus({ type, text })
    if (type !== 'error') statusTimer.current = setTimeout(() => setStatus({ type: '', text: '' }), 2500)
  }

  // Izmena jednog reda (✓ u režimu izmene ili kvadratić karte). Vraća true ako uspe.
  async function updateGuest(id, patch) {
    try {
      const saved = await api(`/api/nye/reservations/${id}`, 'PUT', patch)
      setRows(rowsRef.current.map(r => (r.id === id ? saved : r)))
      return true
    } catch (e) { flash('error', e.message); return false }
  }

  async function addGuest(venue, form) {
    const sort_order = rowsRef.current.filter(r => r.venue === venue).length
    try {
      const created = await api('/api/nye/reservations', 'POST', { ...form, venue, sort_order })
      setRows([...rowsRef.current, created])
      return true
    } catch (e) { flash('error', e.message); return false }
  }

  async function deleteGuest(id) {
    try {
      await api(`/api/nye/reservations/${id}`, 'DELETE')
      setRows(rowsRef.current.filter(r => r.id !== id))
    } catch (e) { flash('error', e.message) }
  }

  async function saveSettings() {
    try {
      await api('/api/nye/settings', 'PUT', draft)
      setSettings(draft)
      setDraft(null)
      flash('ok', 'Događaj sačuvan')
    } catch (e) { flash('error', e.message) }
  }

  async function downloadPdf() {
    setPdfLoading(true)
    try {
      const { generateNyePdf } = await import('./nyePdf')
      await generateNyePdf(rowsRef.current, settings)
    } catch (e) {
      console.error(e)
      flash('error', 'Greška pri generisanju PDF-a')
    }
    setPdfLoading(false)
  }

  async function logout() {
    await fetch('/api/auth', { method: 'DELETE' })
    window.location.assign('/')
  }

  const panelProps = { rows, settings, onUpdate: updateGuest, onDelete: deleteGuest, onAdd: addGuest }

  return (
    <div className={styles.page}>
      <div className={styles.glow} aria-hidden />
      <div className={styles.topBar}>
        <div className={styles.brand}>
          <img src="/logo-transparent.png" alt="Ben Akiba" className={styles.logo} />
          <span className={styles.badge}>{isAdmin ? 'Admin' : 'Osoblje'}</span>
        </div>
        <div className={styles.topActions}>
          {isAdmin && <a href="/admin" className={styles.ghostBtn}>← Admin panel</a>}
          <button className={styles.ghostBtn} onClick={logout}>Odjavi se</button>
        </div>
      </div>

      <header className={styles.hero}>
        <h1 className={styles.heroTitle}>New Year’s Eve</h1>
        <div className={styles.heroScript}>Ben Akiba</div>
        <div className={styles.heroBar}>
          <div className={styles.pills}>
            <span className={styles.pill}>🕘 Početak u <b>{settings.start}</b> sat</span>
            <span className={styles.pill}>🎟 Cena: <b>{settings.price}</b></span>
          </div>
          <div className={styles.heroBtns}>
            <button className={styles.pdfBtn} onClick={downloadPdf} disabled={pdfLoading}>
              {pdfLoading ? 'Generišem...' : '⬇ Preuzmi PDF'}
            </button>
            {isAdmin && (
              <button className={styles.ghostBtn} onClick={() => setDraft(draft ? null : { ...settings })}>
                ✎ Uredi događaj
              </button>
            )}
          </div>
        </div>
      </header>

      {isAdmin && draft && (
        <div className={styles.editor}>
          {[
            ['start', 'Početak (sat)'], ['price', 'Cena'],
            ['performer_ground_floor', 'Ground Floor – nastupaju'],
            ['performer_white_lounge', 'White Lounge – nastupaju'],
            ['performer_after', 'After – nastupaju'],
          ].map(([k, label]) => (
            <label key={k} className={styles.editorField}>
              <span>{label}</span>
              <input className={styles.input} value={draft[k]} onChange={e => setDraft({ ...draft, [k]: e.target.value })} />
            </label>
          ))}
          <div className={styles.editorBtns}>
            <button className={styles.pdfBtn} onClick={saveSettings}>Sačuvaj</button>
            <button className={styles.ghostBtn} onClick={() => setDraft(null)}>Otkaži</button>
          </div>
        </div>
      )}

      <div className={styles.grid}>
        <Panel v={VENUE_META[0]} {...panelProps} />
        <Panel v={VENUE_META[1]} {...panelProps} />
      </div>
      <Panel v={VENUE_META[2]} {...panelProps} />

      <div className={styles.footer}>
        <div className={styles.totals}>
          Ukupno: <b>{sum(rows)}</b> osoba · <b>{sum(rows, r => r.ticket_bought)}</b> kupljenih karata
        </div>
        {status.text && <div className={`${styles.toast} ${status.type === 'error' ? styles.toastErr : ''}`}>{status.text}</div>}
      </div>
    </div>
  )
}
