// Parsiranje CSV izvoza "Transactions" iz tickets.rs promoter panela.
// Jedan red = jedna karta. Redovi sa istim TransactionID čine jednu porudžbinu.

function parseCsv(text) {
  const rows = []
  let row = [], field = '', inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += c
    } else if (c === '"') inQuotes = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      rows.push(row); row = []
    } else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows
}

// "24.11.2026 14:46:52" -> sortabilan broj
function salesKey(s) {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2}):(\d{2})/.exec(s || '')
  return m ? `${m[3]}${m[2]}${m[1]}${m[4]}${m[5]}${m[6]}` : ''
}

export function normalizePhone(p) {
  return String(p || '').replace(/\D/g, '').replace(/^381/, '0').replace(/^00381/, '0')
}

export function parseTicketsCsv(text) {
  const rows = parseCsv(String(text).replace(/^﻿/, ''))
  const headerIdx = rows.findIndex(r => r.includes('TransactionID'))
  if (headerIdx === -1) throw new Error('Ovo nije tickets.rs "Transactions" CSV (nema kolone TransactionID).')

  const header = rows[headerIdx].map(h => h.trim())
  const col = name => header.indexOf(name)
  const iTrn = col('TransactionID'), iTime = col('SalesTime')
  const iName = col('CustomerName'), iLast = col('CustomerLastName')
  const iPhone = col('CustomerPhone'), iEmail = col('CustomerEmail')
  const iVName = col('VisitorName'), iVLast = col('VisitorLastName')

  // Naslov događaja (prvi red ispod "Textbox1")
  const eventTitle = headerIdx > 1 ? (rows[1]?.[0] || '') : ''

  const byTrn = new Map()
  for (const r of rows.slice(headerIdx + 1)) {
    const trn = (r[iTrn] || '').trim()
    if (!trn) continue
    let o = byTrn.get(trn)
    if (!o) {
      const first = (r[iName] || '').trim() || (r[iVName] || '').trim()
      const last = (r[iLast] || '').trim() || (r[iVLast] || '').trim()
      o = {
        trnId: trn,
        name: [first, last].filter(Boolean).join(' '),
        phone: (r[iPhone] || '').trim(),
        email: (r[iEmail] || '').trim(),
        salesTime: (r[iTime] || '').trim(),
        count: 0,
      }
      byTrn.set(trn, o)
    }
    o.count += 1
  }

  const orders = [...byTrn.values()].sort((a, b) => salesKey(a.salesTime).localeCompare(salesKey(b.salesTime)))
  return { eventTitle, orders, tickets: orders.reduce((s, o) => s + o.count, 0) }
}
