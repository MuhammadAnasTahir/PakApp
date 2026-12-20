import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, UserCircle } from '@phosphor-icons/react'
import { universities, evaluate, academics, sampleProfile, profileComplete, type Profile, type Badge } from '../lib/merit'
import { upcoming } from '../lib/deadlines'
import { Card, Button, ChanceBadge } from './ui'
import { DeadlineList } from './DeadlinesTab'
import type { Tab } from '../App'

function topMatches(p: Profile, n: number) {
  const rows: { uni: string; prog: string; campus?: string; agg: number; closing: number; badge: Badge }[] = []
  for (const u of universities) {
    for (const pr of u.programs) {
      if (p.fields.length && !p.fields.includes(pr.field)) continue
      const r = evaluate(u, pr, p)
      if (r.aggregate !== null && pr.lastClosingMerit !== null && r.badge !== 'ineligible')
        rows.push({ uni: u.name, prog: pr.name, campus: pr.campus, agg: r.aggregate, closing: pr.lastClosingMerit, badge: r.badge })
    }
  }
  const order: Record<Badge, number> = { target: 0, safe: 1, reach: 2, ineligible: 3, none: 4 }
  return rows.sort((a, b) => order[a.badge] - order[b.badge] || b.closing - a.closing).slice(0, n)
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
  const rows = mixed ? mixedMatches(p) : topMatches(p, n)
  return (
    <ul>
      {rows.map((r, i) => (
        <li key={i} className="flex items-center gap-3 py-3 [&+&]:border-t [&+&]:border-line">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-ink">{r.prog}</p>
            <p className="truncate text-[13px] text-muted">{r.uni}{r.campus ? `, ${r.campus}` : ''}</p>
            <p className="text-[13px] tabular-nums text-body sm:hidden">You {r.agg.toFixed(1)}%, closed at {r.closing.toFixed(1)}%</p>
          </div>
          <div className="hidden text-right sm:block">
            <p className="text-[14px] font-semibold tabular-nums text-ink">{r.agg.toFixed(1)}%</p>
            <p className="text-[12px] tabular-nums text-muted">closed at {r.closing.toFixed(1)}%</p>
          </div>
          <div className="shrink-0 text-right sm:w-[84px]"><ChanceBadge badge={r.badge} /></div>
        </li>
      ))}
    </ul>
  )
}

function Landing({ go, useSample }: { go: (t: Tab) => void; useSample: () => void }) {
  const reduce = useReducedMotion()
  const enter = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: d, ease: [0.16, 1, 0.3, 1] as const } })
  const next = upcoming(5)

  return (
    <div className="flex flex-col gap-14 lg:gap-20">
      <section className="grid grid-cols-1 items-center gap-10 pt-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 lg:pt-10">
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

        <motion.div {...enter(0.2)}>
          <Card className="p-5 shadow-[0_24px_48px_-24px_rgba(9,74,41,0.25)] sm:p-6">
            <div className="flex items-center gap-3 border-b border-line pb-4">
              <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-[14px] font-bold text-brand-700">AS</span>
              <div className="flex-1">
                <p className="text-[15px] font-semibold">{sampleProfile.name}</p>
                <p className="text-[13px] text-muted">FSc Pre-Engineering, {sampleProfile.city}</p>
              </div>
              <div className="text-right">
                <p className="text-[13px] text-muted">FSc</p>
                <p className="text-[15px] font-bold tabular-nums">{academics(sampleProfile).hssc?.toFixed(1)}%</p>
              </div>
            </div>
            <MatchList p={sampleProfile} n={5} mixed />
          </Card>
        </motion.div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Ten universities, one form</h2>
          <p className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-body">
            Each university weighs matric, FSc and its entry test differently. PakApp applies each one's published formula, so you see your real standing instead of a guess.
          </p>
          <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
            {universities.map((u) => (
              <li key={u.id} className="text-[15px] text-ink">{u.fullName}</li>
            ))}
          </ul>
        </div>
        <Card className="px-5 py-4 sm:px-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[16px] font-bold">Coming up</h2>
            <button type="button" onClick={() => go('deadlines')} className="text-[14px] font-semibold text-brand-700 hover:underline">All deadlines</button>
          </div>
          <DeadlineList items={next} />
        </Card>
      </section>
    </div>
  )
}

function Dashboard({ p, go }: { p: Profile; go: (t: Tab) => void }) {
  const a = academics(p)
  const counts: Record<Badge, number> = { safe: 0, target: 0, reach: 0, ineligible: 0, none: 0 }
  universities.forEach((u) => u.programs.forEach((pr) => { if (!p.fields.length || p.fields.includes(pr.field)) counts[evaluate(u, pr, p).badge]++ }))
  const first = p.name.split(' ')[0]

  const stats = [
    { label: p.track === 'alevel' ? 'O Level equivalent' : 'Matric', value: a.ssc !== null ? `${a.ssc.toFixed(1)}%` : '-' },
    { label: p.track === 'alevel' ? 'A Level equivalent' : 'FSc', value: a.hssc !== null ? `${a.hssc.toFixed(1)}%` : '-' },
    { label: 'Entry test', value: p.testPercent ? `${p.testPercent}%` : 'Not set' },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{first ? `Welcome back, ${first}` : 'Your dashboard'}</h1>
          <p className="mt-1 text-[15px] text-body">Here is where you stand for the 2027 intake.</p>
        </div>
        <Button variant="secondary" onClick={() => go('profile')}><UserCircle size={18} /> Edit profile</Button>
      </div>

      <Card className="mb-6 grid grid-cols-2 divide-line sm:grid-cols-[repeat(3,1fr)_1.4fr] sm:divide-x">
        {stats.map((s) => (
          <div key={s.label} className="px-5 py-4">
            <p className="text-[13px] text-muted">{s.label}</p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight">{s.value}</p>
          </div>
        ))}
        <div className="col-span-2 flex items-center gap-4 border-t border-line px-5 py-4 sm:col-span-1 sm:border-t-0">
          {(['safe', 'target', 'reach'] as const).map((b) => (
            <div key={b} className="flex flex-col items-start gap-1">
              <span className="text-2xl font-bold tabular-nums">{counts[b]}</span>
              <ChanceBadge badge={b} />
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card className="px-5 py-4 sm:px-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[16px] font-bold">Programmes closest to your score</h2>
            <button type="button" onClick={() => go('universities')} className="text-[14px] font-semibold text-brand-700 hover:underline">See all</button>
          </div>
          {p.testPercent ? <MatchList p={p} n={7} /> : (
            <p className="py-6 text-[15px] text-body">Add an expected entry test score in your profile to see your chances. The Universities tab already shows the score you need for each programme.</p>
          )}
        </Card>
        <Card className="px-5 py-4 sm:px-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[16px] font-bold">Coming up</h2>
            <button type="button" onClick={() => go('deadlines')} className="text-[14px] font-semibold text-brand-700 hover:underline">All deadlines</button>
          </div>
          <DeadlineList items={upcoming(6)} />
        </Card>
      </div>
    </div>
  )
}

export function OverviewTab({ profile, go, useSample }: { profile: Profile; go: (t: Tab) => void; useSample: () => void }) {
  return profileComplete(profile) ? <Dashboard p={profile} go={go} /> : <Landing go={go} useSample={useSample} />
}
