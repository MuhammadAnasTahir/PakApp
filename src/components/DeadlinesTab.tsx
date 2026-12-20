import { CalendarPlus } from '@phosphor-icons/react'
import { upcoming, daysLeft, notAnnounced, downloadIcs, type DatedItem } from '../lib/deadlines'
import { Card, Button } from './ui'

const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric' })
const wdFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })

function urgency(n: number) {
  if (n <= 7) return 'text-reach'
  if (n <= 30) return 'text-target'
  return 'text-muted'
}

export function DeadlineList({ items }: { items: DatedItem[] }) {
  return (
    <ul className="flex flex-col">
      {items.map((d, i) => {
        const n = daysLeft(d.date)
        return (
          <li key={i} className="flex items-center gap-4 py-3 [&+&]:border-t [&+&]:border-line">
            <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-canvas py-1.5">
              <span className="text-[17px] font-bold leading-tight tabular-nums text-ink">{d.approx ? '~' : dayFmt.format(d.date)}</span>
              <span className="text-[12px] text-muted">{d.approx ? 'month' : wdFmt.format(d.date)}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-ink">{d.uni}</p>
              <p className="text-[14px] text-body">{d.label}</p>
            </div>
            <span className={`shrink-0 text-[14px] font-semibold tabular-nums ${urgency(n)}`}>
              {n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days`}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function DeadlinesTab() {
  const items = upcoming()
  const byMonth = new Map<string, DatedItem[]>()
  items.forEach((d) => {
    const k = monthFmt.format(d.date)
    byMonth.set(k, [...(byMonth.get(k) ?? []), d])
  })
  const pending = notAnnounced()

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Deadlines</h1>
          <p className="mt-1 max-w-[60ch] text-[15px] text-body">Every registration, test and merit list date in one place, read from each university's own admissions page.</p>
        </div>
        <Button variant="secondary" onClick={() => downloadIcs(items)}>
          <CalendarPlus size={18} /> Add to my calendar
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-4">
          {[...byMonth.entries()].map(([month, list]) => (
            <Card key={month} className="px-5 py-4 sm:px-6">
              <h2 className="mb-1 text-[16px] font-bold">{month}</h2>
              <DeadlineList items={list} />
            </Card>
          ))}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <h2 className="text-[16px] font-bold">Not announced yet</h2>
            <p className="mt-1 text-[14px] text-body">Last year's dates, so you know roughly when to look.</p>
            <ul className="mt-4 flex flex-col gap-4">
              {pending.map((p, i) => (
                <li key={i}>
                  <p className="text-[14px] font-semibold text-ink">{p.uni}</p>
                  <p className="text-[14px] text-body">{p.note.replace(/^Not (yet )?announced\.\s*/, '')}</p>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  )
}
