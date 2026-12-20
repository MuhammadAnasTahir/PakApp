import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, UserCircle } from '@phosphor-icons/react'
import { universities, evaluate, academics, profileComplete, TESTS, type Profile, type Badge, testModes, testFor, evaluateGeneric, chancePercent, holisticEligibility } from '../lib/merit'
import { upcoming, daysLeft } from '../lib/deadlines'
import { Card, Button, ChanceBadge, LogoTile } from './ui'
import { LogoMark } from './Logo'
import { Stagger, StaggerItem, CountUp } from './motion'
import { UNI_LOGO, UNI_SHORT } from '../lib/brand'
import type { Tab } from '../App'

interface Row {
  uniId: string; uni: string; prog: string; campus?: string
  agg: number | null; closing: number | null; badge: Badge
  /** Shown when there is no aggregate: the test score needed, or why there is none. */
  note?: string
  /** LUMS and IBA: whether the published minimum marks are met. */
  eligible?: boolean | null
}

/** One university's rows, best chance first. */
function uniRows(u: (typeof universities)[number], p: Profile): Row[] {
  const order: Record<Badge, number> = { target: 0, safe: 1, reach: 2, none: 3, ineligible: 4 }
  const t = testFor(u)
  const base = { uniId: u.id, uni: u.name }
  // LUMS and IBA publish no formula; PIEAS and NED publish a formula but no programme cutoffs.
  if (!u.programs.length) {
    if (u.admissionType === 'holistic') {
      const e = holisticEligibility(u.id, p)
      const how = u.id === 'lums' ? 'Admission is by overall review; science and engineering also need SAT, ACT or LCAT.' : 'Admission is by the IBA aptitude test and an interview.'
      return [{ ...base, prog: 'Undergraduate programmes', agg: null, closing: null, badge: 'none', eligible: e?.ok ?? null, note: e ? `${e.ok ? 'You meet the minimum marks.' : e.rule} ${how}` : how }]
    }
    const g = evaluateGeneric(u, 'engineering', p)
    return [{ ...base, prog: 'Engineering and science programmes', agg: null, closing: null, badge: 'none', note: g !== null ? `Your aggregate is ${g.toFixed(1)}%. No programme cutoffs are published.` : `Add your ${t?.short ?? 'test'} score for an aggregate. No programme cutoffs are published.` }]
  }
  const rows: Row[] = []
  for (const pr of u.programs) {
    if (p.fields.length && !p.fields.includes(pr.field)) continue
    const r = evaluate(u, pr, p)
    if (r.badge === 'ineligible') continue
    const row = { ...base, prog: pr.name, campus: pr.campus, closing: pr.lastClosingMerit }
    if (r.aggregate !== null && pr.lastClosingMerit !== null) { rows.push({ ...row, agg: r.aggregate, badge: r.badge }); continue }
    let note = 'No cutoff published yet'
    if (r.needOnTest !== null && r.needOnTest > 100) note = `Even full marks on the ${t?.short ?? 'test'} would not reach last year's cutoff`
    else if (r.needOnTest !== null) note = `Needs ${Math.max(0, r.needOnTest).toFixed(1)}% on the ${t?.short ?? 'entry test'}`
    rows.push({ ...row, agg: null, badge: r.needOnTest !== null && r.needOnTest > 100 ? 'reach' : 'none', note })
  }
  const rank = (r: Row) => (r.agg === null ? (r.badge === 'reach' ? 4 : 3) : order[r.badge])
  return rows.sort((a, b) => rank(a) - rank(b) || (b.closing ?? 0) - (a.closing ?? 0))
}

/** Every programme, grouped by university in the same order as the Universities tab. */
function allMatches(p: Profile): Row[] {
  return universities.flatMap((u) => uniRows(u, p))
}

function topMatches(p: Profile, n: number) {
  return allMatches(p).filter((r) => r.agg !== null).slice(0, n)
}

/** A spread across all three bands, for the sample preview. */
function mixedMatches(p: Profile) {
  const all = topMatches(p, 200)
  const pick = (b: Badge, k: number, uniSeen: Set<string>) =>
    all.filter((r) => r.badge === b && !uniSeen.has(r.uni) && uniSeen.add(r.uni)).slice(0, k)
  const seen = new Set<string>()
  return [...pick('safe', 2, seen), ...pick('target', 2, seen), ...pick('reach', 1, new Set())]
}

function MatchList({ p, n, mixed }: { p: Profile; n: number; mixed?: boolean }) {
  const all = mixed ? mixedMatches(p) : allMatches(p)
  const [open, setOpen] = useState(false)
  const firstPerUni = all.filter((r, i) => all.findIndex((x) => x.uniId === r.uniId) === i)
  const rows = mixed || open ? all : firstPerUni.slice(0, n)
  return (
    <>
    <Stagger as="ul">
      {rows.map((r, i) => (
        <StaggerItem as="li" key={i} className="flex items-center gap-3 py-3 [&+&]:border-t [&+&]:border-line">
          <LogoTile src={UNI_LOGO[r.uniId]} short={UNI_SHORT[r.uniId]} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-ink">{r.prog}</p>
            <p className="truncate text-[13px] text-muted">{r.uni}{r.campus ? `, ${r.campus}` : ''}</p>
            <p className="text-[13px] tabular-nums text-body sm:hidden">{r.agg !== null && r.closing !== null ? `You ${r.agg.toFixed(1)}%, closed at ${r.closing.toFixed(1)}%` : r.note}</p>
          </div>
          {r.agg !== null && r.closing !== null ? (
            <div className="hidden text-right sm:block">
              <p className="text-[14px] font-semibold tabular-nums text-ink">{r.agg.toFixed(1)}%</p>
              <p className="text-[12px] tabular-nums text-muted">closed at {r.closing.toFixed(1)}%</p>
            </div>
          ) : (
            <p className="hidden max-w-[260px] text-right text-[13px] text-body sm:block">{r.note}</p>
          )}
          <div className="shrink-0 text-right sm:w-[112px]">
            {r.agg !== null && r.closing !== null ? <ChanceBadge badge={r.badge} percent={chancePercent(r.agg, r.closing)} />
              : r.eligible != null ? <span className={`inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold ${r.eligible ? 'bg-safe-bg text-safe' : 'bg-[#eef0ef] text-muted'}`}>{r.eligible ? 'Eligible' : 'Not eligible'}</span>
              : r.badge === 'reach' ? <ChanceBadge badge="reach" /> : null}
          </div>
        </StaggerItem>
      ))}
    </Stagger>
    {!mixed && all.length > firstPerUni.length && (
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-2 w-full rounded-lg py-2.5 text-[14px] font-semibold text-brand-700 transition-colors hover:bg-brand-50">
        {open ? 'Show one per university' : `Show all ${all.length} programmes`}
      </button>
    )}
    </>
  )
}

function HeroGraphic() {
  const reduce = useReducedMotion()
  const ring = universities.map((u, i) => {
    const a = (i / universities.length) * Math.PI * 2 - Math.PI / 2
    return { u, x: 50 + Math.cos(a) * 40, y: 50 + Math.sin(a) * 40 }
  })
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[460px]" aria-hidden>
      <div className="absolute inset-[6%] rounded-full bg-brand-50" />
      <div className="absolute inset-[22%] rounded-full border border-brand-100 bg-white/60" />
      {/* The ring turns slowly; each logo turns back so it stays upright. */}
      <div className="orbit absolute inset-0">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        {ring.map(({ u, x, y }, i) => (
          <motion.line
            key={u.id}
            x1={50} y1={50} x2={x} y2={y}
            stroke="var(--color-brand-200)" strokeWidth={0.35} strokeDasharray="1.2 1.2"
            initial={reduce ? false : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.25 + i * 0.05, ease: 'easeOut' }}
          />
        ))}
      </svg>
      {ring.map(({ u, x, y }, i) => (
        <motion.div
          key={u.id}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: x + '%', top: y + '%' }}
          initial={reduce ? false : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.35 + i * 0.06 }}
        >
          <span className="orbit-counter flex size-[76px] items-center justify-center rounded-full bg-white shadow-[0_10px_24px_-14px_rgba(9,74,41,0.35)]">
            <LogoTile src={UNI_LOGO[u.id]} short={UNI_SHORT[u.id]} size={52} />
          </span>
        </motion.div>
      ))}
      </div>
      <motion.div
        className="absolute left-1/2 top-1/2 z-[1] flex size-[26%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[22%] bg-brand-700 shadow-[0_20px_40px_-16px_rgba(9,74,41,0.6)]"
        initial={reduce ? false : { scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
      >
        <LogoMark size={64} plain />
      </motion.div>
    </div>
  )
}

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

function DeadlineStrip({ go, n = 8 }: { go: (t: Tab) => void; n?: number }) {
  const items = upcoming(n)
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Upcoming deadlines</h2>
        <button type="button" onClick={() => go('deadlines')} className="shrink-0 text-[14px] font-semibold text-brand-700 hover:underline">All deadlines</button>
      </div>
      <Stagger as="ul" inView className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((d, i) => {
          const left = daysLeft(d.date)
          return (
            <StaggerItem as="li" key={i} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-brand-200">
              <div className="flex items-center gap-3">
                <LogoTile src={UNI_LOGO[d.uniId]} short={UNI_SHORT[d.uniId]} size={40} />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-ink">{d.uni}</p>
                  <p className="text-[13px] tabular-nums text-muted">{d.approx ? 'Around ' + new Intl.DateTimeFormat('en-GB', { month: 'long' }).format(d.date) : dateFmt.format(d.date)}</p>
                </div>
              </div>
              <p className="flex-1 text-[14px] leading-snug text-body">{d.label}</p>
              <p className={`text-[14px] font-semibold tabular-nums ${left <= 7 ? 'text-reach' : left <= 30 ? 'text-target' : 'text-muted'}`}>
                {left === 0 ? 'Today' : left === 1 ? 'Tomorrow' : `${left} days left`}
              </p>
            </StaggerItem>
          )
        })}
      </Stagger>
    </section>
  )
}

function Landing({ go, useSample }: { go: (t: Tab) => void; useSample: () => void }) {
  const reduce = useReducedMotion()
  const enter = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: d, ease: [0.16, 1, 0.3, 1] as const } })

  return (
    <div className="flex flex-col gap-14 lg:gap-16">
      <section className="grid grid-cols-1 items-center gap-10 pt-2 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 lg:pt-6">
        <div>
          <motion.h1 {...enter(0)} className="text-[38px] font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[56px]">
            One profile for every university in Pakistan.
          </motion.h1>
          <motion.p {...enter(0.08)} className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-body">
            Upload your result cards once. See your aggregate, your chances and every deadline across 10 universities and Punjab medical colleges.
          </motion.p>
          <motion.div {...enter(0.16)} className="mt-8 flex flex-wrap gap-3">
            <Button onClick={() => go('profile')}>Start my profile <ArrowRight size={16} weight="bold" /></Button>
            <Button variant="secondary" onClick={useSample}>Try a sample student</Button>
          </motion.div>
        </div>
        <HeroGraphic />
      </section>
      <DeadlineStrip go={go} />
    </div>
  )
}

function Dashboard({ p, go }: { p: Profile; go: (t: Tab) => void }) {
  const a = academics(p)
  const counts: Record<Badge, number> = { safe: 0, target: 0, reach: 0, ineligible: 0, none: 0 }
  universities.forEach((u) => u.programs.forEach((pr) => { if (!p.fields.length || p.fields.includes(pr.field)) counts[evaluate(u, pr, p).badge]++ }))
  const name = p.name.trim()
  const m = testModes(p)
  const sat = p.satScore ? `SAT ${p.satScore}` : p.actScore ? `ACT ${p.actScore}` : '-'

  const stats = [
    { label: p.track === 'alevel' ? 'Matric equivalent (IBCC)' : 'Matric', value: a.ssc !== null ? <CountUp value={a.ssc} suffix="%" /> : '-', sub: p.track === 'alevel' && a.ssc !== null ? `${Math.round(a.ssc * 11)} of 1100 marks` : null },
    { label: p.track === 'alevel' ? 'FSc equivalent (IBCC)' : 'FSc', value: a.hssc !== null ? <CountUp value={a.hssc} suffix="%" /> : '-', sub: p.track === 'alevel' && a.hssc !== null ? `${Math.round(a.hssc * 11)} of 1100 marks` : null },
    m.entry || !m.sat
      ? { label: 'Entry tests entered', value: `${TESTS.filter((t) => p.tests?.[t.id]).length} of ${TESTS.length}` }
      : { label: 'SAT or ACT', value: sat },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{name ? `Welcome back, ${name}` : 'Your dashboard'}</h1>
          <p className="mt-1 text-[15px] text-body">Here is where you stand for the 2027 intake.</p>
        </div>
        <Button variant="secondary" onClick={() => go('profile')}><UserCircle size={18} /> Edit profile</Button>
      </div>

      <Card className="mb-6 grid grid-cols-2 divide-line sm:grid-cols-[repeat(3,1fr)_1.4fr] sm:divide-x">
        {stats.map((s) => (
          <div key={s.label} className="px-5 py-4">
            <p className="text-[13px] text-muted">{s.label}</p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight">{s.value}</p>
            {'sub' in s && s.sub && <p className="text-[13px] tabular-nums text-muted">{s.sub}</p>}
          </div>
        ))}
        <div className="col-span-2 flex items-center gap-4 border-t border-line px-5 py-4 sm:col-span-1 sm:border-t-0">
          {(['safe', 'target', 'reach'] as const).map((b) => (
            <div key={b} className="flex flex-col items-center gap-1">
              <span className="text-2xl font-bold tabular-nums"><CountUp value={counts[b]} decimals={0} /></span>
              <ChanceBadge badge={b} />
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-col gap-10">
        <Card className="px-5 py-4 sm:px-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[16px] font-bold">Your programmes</h2>
            <button type="button" onClick={() => go('universities')} className="text-[14px] font-semibold text-brand-700 hover:underline">See all</button>
          </div>
          <p className="mt-1 text-[14px] text-body">Your best programme at each university, in the same order as the Universities tab. Where a test score is missing, you see the score you need.</p>
          <MatchList p={p} n={10} />
        </Card>
        <DeadlineStrip go={go} />
      </div>
    </div>
  )
}

export function OverviewTab({ profile, go, useSample }: { profile: Profile; go: (t: Tab) => void; useSample: () => void }) {
  return profileComplete(profile) ? <Dashboard p={profile} go={go} /> : <Landing go={go} useSample={useSample} />
}
