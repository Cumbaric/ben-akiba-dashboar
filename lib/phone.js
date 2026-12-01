// Pravi sms: link iz srpskog broja (063/123-456, 063 80 87 604, +381 63 ...).
// Vraća null ako nema upotrebljivog broja.
export function smsHref(phone) {
  let p = String(phone || '').replace(/[^\d+]/g, '')
  if (!p) return null
  if (p.startsWith('00')) p = '+' + p.slice(2)
  else if (p.startsWith('0')) p = '+381' + p.slice(1)
  else if (p.startsWith('381')) p = '+' + p
  if (p.replace(/\D/g, '').length < 8) return null
  return `sms:${p}`
}

// tel: link za poziv (isti broj, bez sms: prefiksa)
export function telHref(phone) {
  const sms = smsHref(phone)
  return sms ? sms.replace(/^sms:/, 'tel:') : null
}
