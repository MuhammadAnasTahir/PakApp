import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { CalendarPlus, GoogleLogo, MicrosoftOutlookLogo, DownloadSimple } from '@phosphor-icons/react'
import { upcoming, daysLeft, notAnnounced, downloadIcs, calendarLinks, type DatedItem } from '../lib/deadlines'
import { universities } from '../lib/merit'
import { UNI_LOGO, UNI_SHORT } from '../lib/brand'
import { Card, Button, LogoTile } from './ui'
import { Stagger, StaggerItem } from './motion'

const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric' })
const wdFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })

function urgency(n: number) {
  if (n <= 7) return 'text-reach'
  if (n <= 30) return 'text-target'
  return 'text-muted'
}

/** A small menu that closes on outside click or Escape. */
function useMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  return { open, setOpen, ref }
}

const menuItem = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[14px] font-medium text-ink transition-colors hover:bg-canvas'

function MenuPanel({ open, children, align = 'right' }: { open: boolean; children: React.ReactNode; align?: 'left' | 'right' }) {
  const reduce = useReducedMotion()
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="menu"
          initial={reduce ? false : { opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute top-full z-30 mt-2 w-[290px] rounded-xl border border-line bg-white p-1.5 shadow-[0_20px_40px_-20px_rgba(7,57,31,0.35)] ${align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function AddOne({ item }: { item: DatedItem }) {
  const m = useMenu()
  const links = calendarLinks(item)
  return (
    <div ref={m.ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={m.open}
        aria-label={`Add ${item.uni} ${item.label} to a calendar`}
        onClick={() => m.setOpen(!m.open)}
        className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-brand-50 hover:text-brand-700"
      >
        <CalendarPlus size={19} />
      </button>
      <MenuPanel open={m.open}>
        <a role="menuitem" href={links.google} target="_blank" rel="noreferrer" onClick={() => m.setOpen(false)} className={menuItem}><GoogleLogo size={18} className="text-brand-700" /> Google Calendar</a>
        <a role="menuitem" href={links.outlook} target="_blank" rel="noreferrer" onClick={() => m.setOpen(false)} className={menuItem}><MicrosoftOutlookLogo size={18} className="text-brand-700" /> Outlook</a>
        <button role="menuitem" type="button" onClick={() => { downloadIcs([item], fileName(item)); m.setOpen(false) }} className={menuItem}><DownloadSimple size={18} className="text-brand-700" /> Windows or Apple Calendar</button>
      </MenuPanel>
    </div>
  )
}

const fileName = (it: DatedItem) => `${it.uniId}-${it.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.ics`

export function DeadlineList({ items, actions }: { items: DatedItem[]; actions?: boolean }) {
  return (
    <ul className="flex flex-col">
      {items.map((d, i) => {
        const n = daysLeft(d.date)
        return (
          <li key={i} className="flex items-center gap-3 py-3 sm:gap-4 [&+&]:border-t [&+&]:border-line">
            <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-canvas py-1.5">
              <span className="text-[17px] font-bold leading-tight tabular-nums text-ink">{d.approx ? '~' : dayFmt.format(d.date)}</span>
              <span className="text-[12px] text-muted">{d.approx ? 'month' : wdFmt.format(d.date)}</span>
            </div>
            <LogoTile src={UNI_LOGO[d.uniId]} short={UNI_SHORT[d.uniId]} size={40} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-ink">{d.uni}</p>
              <p className="text-[14px] text-body">{d.label}</p>
            </div>
            <span className={`shrink-0 text-[14px] font-semibold tabular-nums ${urgency(n)}`}>
              {n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days`}
            </span>
            {actions && <AddOne item={d} />}
          </li>
        )
      })}
    </ul>
  )
}

function AddAll({ items }: { items: DatedItem[] }) {
  const m = useMenu()
  return (
    <div ref={m.ref} className="relative self-start sm:self-auto">
      <Button variant="secondary" onClick={() => m.setOpen(!m.open)}>
        <CalendarPlus size={18} /> Add all to my calendar
      </Button>
      <MenuPanel open={m.open}>
        <button role="menuitem" type="button" onClick={() => { downloadIcs(items); m.setOpen(false) }} className={menuItem}>
          <DownloadSimple size={18} className="shrink-0 text-brand-700" />
          <span>
            <span className="block">Windows, Outlook or Apple Calendar</span>
            <span className="block text-[13px] font-normal text-muted">Open the downloaded file to add all {items.length} dates.</span>
          </span>
        </button>
        <p className="px-3 pb-2 pt-1 text-[13px] text-muted">For Google Calendar, use the calendar button next to each date.</p>
      </MenuPanel>
    </div>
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
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Deadlines</h1>
        <AddAll items={items} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Stagger className="flex flex-col gap-4">
          {[...byMonth.entries()].map(([month, list]) => (
            <StaggerItem key={month}>
              <Card className="px-4 py-4 sm:px-6">
                <h2 className="mb-1 text-[16px] font-bold">{month}</h2>
                <DeadlineList items={list} actions />
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <h2 className="text-[16px] font-bold">Not announced yet</h2>
            <p className="mt-1 text-[14px] text-body">Last year's dates, so you know roughly when to look.</p>
            <ul className="mt-4 flex flex-col gap-4">
              {pending.map((p, i) => {
                const u = universities.find((x) => x.name === p.uni)
                return (
                  <li key={i} className="flex gap-3">
                    <LogoTile src={u ? UNI_LOGO[u.id] : undefined} short={u ? UNI_SHORT[u.id] : p.uni.slice(0, 3)} size={36} />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-ink">{p.uni}</p>
                      <p className="text-[14px] text-body">{p.note.replace(/^Not (yet )?announced\.\s*/, '')}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  )
}
