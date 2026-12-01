const FONT = 'DejaVuSans'

async function loadFontBase64(url) {
  const buf = await (await fetch(url)).arrayBuffer()
  const bytes = new Uint8Array(buf)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

export const VENUE_META = [
  { key: 'ground_floor', label: 'Ground Floor', perf: 'performer_ground_floor', rgb: [150, 20, 90] },
  { key: 'white_lounge', label: 'White Lounge', perf: 'performer_white_lounge', rgb: [90, 40, 150] },
  { key: 'after', label: 'After', perf: 'performer_after', rgb: [160, 115, 20] },
]

export async function generateNyePdf(rows, settings) {
  const { default: jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const [regular, bold] = await Promise.all([
    loadFontBase64('/fonts/DejaVuSans.ttf'),
    loadFontBase64('/fonts/DejaVuSans-Bold.ttf'),
  ])
  doc.addFileToVFS('DejaVuSans.ttf', regular)
  doc.addFont('DejaVuSans.ttf', FONT, 'normal')
  doc.addFileToVFS('DejaVuSans-Bold.ttf', bold)
  doc.addFont('DejaVuSans-Bold.ttf', FONT, 'bold')
  doc.addFont('DejaVuSans.ttf', FONT, 'italic')

  doc.setFont(FONT, 'bold')
  doc.setFontSize(20)
  doc.text("NEW YEAR'S EVE · BEN AKIBA", 105, 18, { align: 'center' })
  doc.setFont(FONT, 'normal')
  doc.setFontSize(10)
  doc.setTextColor(120, 120, 120)
  const meta = [settings.start && `Početak u ${settings.start} sat`, settings.price && `Cena: ${settings.price}`]
    .filter(Boolean).join('  ·  ')
  doc.text(meta, 105, 25, { align: 'center' })
  doc.setDrawColor(200, 200, 200)
  doc.line(14, 30, 196, 30)

  let y = 38
  for (const v of VENUE_META) {
    const list = rows.filter(r => r.venue === v.key)
    const total = list.reduce((s, r) => s + (r.num_people || 0), 0)
    const tickets = list.filter(r => r.ticket_bought).reduce((s, r) => s + (r.num_people || 0), 0)

    if (y > 240) { doc.addPage(); y = 20 }
    doc.setFont(FONT, 'bold')
    doc.setFontSize(12)
    doc.setTextColor(...v.rgb)
    doc.text(`${v.label}   (${total} osoba, ${tickets} kupljenih karata)`, 14, y)
    y += 5
    const performer = settings[v.perf]
    if (performer) {
      doc.setFont(FONT, 'normal')
      doc.setFontSize(9)
      doc.setTextColor(110, 110, 110)
      doc.text(`Nastupaju: ${performer}`, 14, y)
      y += 4
    }

    if (!list.length) {
      doc.setFont(FONT, 'italic')
      doc.setFontSize(9)
      doc.setTextColor(150, 150, 150)
      doc.text('Nema rezervacija', 14, y + 4)
      y += 14
      continue
    }

    autoTable(doc, {
      startY: y,
      head: [['#', 'Ime i prezime', 'Telefon', 'Br.', 'Karta', 'Napomena']],
      body: list.map((r, i) => [
        String(i + 1), r.name || '', r.phone || '', String(r.num_people || 1),
        r.ticket_bought ? 'DA' : '—', r.note || '',
      ]),
      foot: [[
        { content: 'UKUPNO OSOBA', colSpan: 3, styles: { halign: 'right' } },
        { content: String(total), styles: { halign: 'center' } },
        { content: String(tickets), styles: { halign: 'center' } },
        '',
      ]],
      theme: 'striped',
      styles: { font: FONT, cellPadding: 2.2, fontSize: 9 },
      headStyles: { fillColor: v.rgb, textColor: 255, fontStyle: 'bold' },
      footStyles: { fillColor: [240, 236, 245], textColor: v.rgb, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center', textColor: [150, 150, 150] },
        1: { cellWidth: 50 },
        2: { cellWidth: 34 },
        3: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
        4: { cellWidth: 16, halign: 'center' },
      },
      margin: { left: 14, right: 14 },
    })
    y = doc.lastAutoTable.finalY + 12
  }

  const pages = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFont(FONT, 'normal')
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.text('Ben Akiba · Nova godina', 14, 290)
    doc.text(`${i} / ${pages}`, 196, 290, { align: 'right' })
  }
  doc.save('Nova_godina_rezervacije.pdf')
}
