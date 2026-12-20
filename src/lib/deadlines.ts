import { universities, type Confidence } from './merit'

export interface DatedItem {
  uni: string
  uniId: string
  label: string
  date: Date
  approx: boolean
  confidence: Confidence
  portal: string
}

export const TODAY = new Date('2026-12-20T00:00:00')

export function allDeadlines(): DatedItem[] {
  const out: DatedItem[] = []
  for (const u of universities) {
    for (const d of u.deadlines) {
      if (!d.date) continue
      const [y, m, day] = d.date.split('-').map(Number)
      out.push({ uni: u.name, uniId: u.id, label: d.label, date: new Date(y, m - 1, day || 1), approx: !!d.approx || !day, confidence: d.confidence, portal: u.portal })
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime())
}

export function upcoming(limit?: number) {
  const list = allDeadlines().filter((d) => d.date >= TODAY)
  return limit ? list.slice(0, limit) : list
}

export function daysLeft(d: Date) {
  return Math.round((d.getTime() - TODAY.getTime()) / 86400000)
}

export function notAnnounced() {
  return universities.flatMap((u) => u.deadlines.filter((d) => !d.date).map((d) => ({ uni: u.name, label: d.label, note: d.note ?? '' })))
}

function icsDate(d: Date) {
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

export function downloadIcs(items: DatedItem[], name = 'pakapp-deadlines.ics') {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PakApp//Deadlines//EN']
  items.forEach((it, i) => {
    const end = new Date(it.date.getTime() + 86400000)
    lines.push('BEGIN:VEVENT', `UID:pakapp-${it.uniId}-${i}@pakapp`, `DTSTAMP:${icsDate(TODAY)}T000000Z`, `DTSTART;VALUE=DATE:${icsDate(it.date)}`, `DTEND;VALUE=DATE:${icsDate(end)}`, `SUMMARY:${it.uni}: ${it.label}`, `URL:${it.portal}`, 'END:VEVENT')
  })
  lines.push('END:VCALENDAR')
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

/** Prefilled single-event links for Google Calendar and Outlook on the web. */
export function calendarLinks(it: DatedItem) {
  const end = new Date(it.date.getTime() + 86400000)
  const title = `${it.uni}: ${it.label}`
  const details = `Admissions portal: ${it.portal}\nAdded from PakApp.`
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const google = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${icsDate(it.date)}/${icsDate(end)}`, details }).toString()
  const outlook = 'https://outlook.live.com/calendar/0/deeplink/compose?' + new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: title, startdt: iso(it.date), enddt: iso(end), allday: 'true', body: details }).toString()
  return { google, outlook }
}
