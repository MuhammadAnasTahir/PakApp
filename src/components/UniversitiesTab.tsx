import { useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { CaretDown, ArrowSquareOut, CheckCircle, Circle } from '@phosphor-icons/react'
import { universities, evaluate, chancePercent, evaluateGeneric, academics, fmt, weightsFor, testFor, testScore, type Profile, type University, type Field as FieldT, type Badge } from '../lib/merit'
import { Card, ChanceBadge, SourceTag, LogoTile } from './ui'
import { Stagger, StaggerItem } from './motion'
import { UNI_LOGO, UNI_SHORT, UNI_WEBSITE, sectorLabel } from '../lib/brand'

const filters: { id: FieldT | 'all'; label: string }[] = [
  { id: 'all', label: 'All fields' },
  { id: 'computing', label: 'Computing' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'business', label: 'Business' },
  { id: 'sciences', label: 'Sciences' },
]

function needText(n: number | null, hasTest: boolean) {
  if (!hasTest || n === null) return '-'
  if (n > 100) return 'Out of reach'
  if (n <= 0) return 'Any pass'
  return `${n.toFixed(1)}%`
}

function summary(u: University, p: Profile, filter: FieldT | 'all') {
  const counts: Record<Badge, number> = { safe: 0, target: 0, reach: 0, ineligible: 0, none: 0 }
  u.programs.filter((pr) => filter === 'all' || pr.field === filter).forEach((pr) => counts[evaluate(u, pr, p).badge]++)
  return counts
}

function weightsLine(u: University) {
  if (u.admissionType === 'holistic') return 'Holistic review, no published formula'
  if (u.admissionType === 'pu-basic') return 'Matric ÷ 4 + FSc, with a 30% test share for test-based programmes'
  if (u.formulaByGroup) {
    const e = u.formulaByGroup.engineering, c = u.formulaByGroup.computing
    return `Engineering ${e.ssc * 100}/${e.hssc * 100}/${e.test * 100}, others ${c.ssc * 100}/${c.hssc * 100}/${c.test * 100} (matric/FSc/test)`
  }
  const w = weightsFor(u, 'computing')
  return w ? `Matric ${Math.round(w.ssc * 100)}%, FSc ${Math.round(w.hssc * 100)}%, ${u.formula?.testName?.split(' (')[0] ?? 'test'} ${Math.round(w.test * 100)}%` : ''
}

function UniversityRow({ u, p, filter, open, toggle }: { u: University; p: Profile; filter: FieldT | 'all'; open: boolean; toggle: () => void }) {
  const reduce = useReducedMotion()
  const progs = u.programs.filter((pr) => filter === 'all' || pr.field === filter)
  const c = summary(u, p, filter)
  const a = academics(p)
  const hasTest = (weightsFor(u, 'computing')?.test ?? 0) > 0

  return (
    <Card className="overflow-hidden">
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-[#fbfcfb] sm:px-6">
        <LogoTile src={UNI_LOGO[u.id]} short={UNI_SHORT[u.id] ?? u.name} size={48} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-semibold text-ink">{u.fullName}</span>
          <span className="block truncate text-[14px] text-muted">{u.city.split(',')[0]}{u.city.includes(',') ? ' and other campuses' : ''} <span className="px-1 text-[#b8c2bd]" aria-hidden>|</span> {sectorLabel(u.sector)}</span>
        </span>
        <span className="hidden items-center gap-1.5 md:flex">
          {u.admissionType === 'holistic' ? (
            <span className="text-[13px] text-muted">Holistic admission</span>
          ) : progs.length === 0 ? (
            <span className="text-[13px] text-muted">No published cutoffs</span>
          ) : (
            (['safe', 'target', 'reach'] as const).filter((b) => c[b] > 0).map((b) => (
              <span key={b} className="flex items-center gap-1"><ChanceBadge badge={b} /><span className="text-[13px] tabular-nums text-muted">{c[b]}</span></span>
            ))
          )}
        </span>
        <CaretDown size={18} className={`shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-line px-5 pb-6 pt-5 sm:px-6">
              <p className="text-[14px] text-body">{weightsLine(u)}</p>
              {testFor(u) && (() => {
                const ts = testScore(u, p)
                return <p className="mt-1 text-[14px] text-body">{ts.value !== null ? <>Your {ts.via} score: <strong className="tabular-nums text-ink">{ts.value.toFixed(1)}%</strong></> : <>You have not entered a {testFor(u)!.name} score, so the table shows what you need on it.</>}</p>
              })()}

              {u.admissionType === 'holistic' && u.holistic && (
                <div className="mt-4 grid gap-5 md:grid-cols-2">
                  <div>
                    <h4 className="text-[15px] font-semibold">What they look at</h4>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {u.holistic.criteria.map((c) => <li key={c} className="flex items-center gap-2 text-[14px] text-body"><Circle size={6} weight="fill" className="text-brand-600" />{c}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-[15px] font-semibold">Minimum marks</h4>
                    <p className="mt-2 text-[14px] leading-relaxed text-body">{u.holistic.minimums ?? 'Not published.'}</p>
                    {u.id === 'lums' && a.ssc !== null && a.hssc !== null && (
                      <p className={`mt-3 flex items-center gap-2 text-[14px] font-medium ${a.ssc >= 75 && a.hssc >= 75 ? 'text-safe' : 'text-reach'}`}>
                        <CheckCircle size={16} weight="fill" />
                        {a.ssc >= 75 && a.hssc >= 75 ? 'You meet the 75% minimum.' : 'You are below the 75% minimum.'}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {u.admissionType !== 'holistic' && progs.length === 0 && (
                <div className="mt-4 rounded-lg bg-canvas p-4 text-[14px] text-body">
                  {u.name} has not published closing merits.
                  {(() => {
                    const g = evaluateGeneric(u, 'engineering', p)
                    return g !== null ? <> Your aggregate would be <strong className="text-ink tabular-nums">{g.toFixed(1)}%</strong>.</> : ' Add your entry test score in your profile to see your aggregate.'
                  })()}
                </div>
              )}

              {progs.length > 0 && (
                <motion.div key={filter} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-[14px]">
                    <thead>
                      <tr className="text-[13px] text-muted">
                        <th className="pb-2 pr-3 font-medium">Programme</th>
                        <th className="pb-2 pr-3 font-medium">Last closing</th>
                        <th className="pb-2 pr-3 font-medium">Your aggregate</th>
                        <th className="pb-2 pr-3 font-medium">{testFor(u)?.short ?? 'Test'} score needed</th>
                        <th className="pb-2 font-medium">Chance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {progs.map((pr, i) => {
                        const r = evaluate(u, pr, p)
                        return (
                          <tr key={i} className="border-t border-line align-top">
                            <td className="py-3 pr-3">
                              <span className="block font-medium text-ink">{pr.name}</span>
                              {pr.campus && <span className="text-[13px] text-muted">{pr.campus}</span>}
                            </td>
                            <td className="py-3 pr-3">
                              <span className="block tabular-nums text-ink">{fmt(pr.lastClosingMerit)}</span>
                              <SourceTag confidence={pr.confidence} year={pr.meritYear} source={pr.source} />
                            </td>
                            <td className="py-3 pr-3 tabular-nums text-ink">{r.aggregate !== null ? `${r.aggregate.toFixed(1)}%` : '-'}</td>
                            <td className="py-3 pr-3 tabular-nums text-ink">{r.badge === 'ineligible' ? '-' : needText(r.needOnTest, hasTest)}</td>
                            <td className="py-3">
                              <ChanceBadge badge={r.badge} percent={r.aggregate !== null && pr.lastClosingMerit !== null && r.badge !== 'ineligible' ? chancePercent(r.aggregate, pr.lastClosingMerit) : null} />
                              {r.reason && <span className="mt-1 block text-[13px] text-muted">{r.reason}</span>}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </motion.div>
              )}

              {u.closingMeritNote && <p className="mt-3 text-[13px] text-muted">{u.closingMeritNote}</p>}

              <div className="mt-6 grid gap-6 border-t border-line pt-5 md:grid-cols-[1fr_auto]">
                <div>
                  <h4 className="text-[15px] font-semibold">How to apply</h4>
                  <ol className="mt-2 flex flex-col gap-1.5">
                    {u.howToApply.map((s, i) => (
                      <li key={i} className="flex gap-3 text-[14px] text-body">
                        <span className="w-4 shrink-0 text-right font-semibold tabular-nums text-brand-700">{i + 1}</span>{s}
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="flex flex-wrap gap-2 self-start">
                  <a href={u.portal} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-[14px] font-semibold text-brand-700 transition-colors hover:border-brand-200 hover:bg-brand-50">
                    Admissions portal <ArrowSquareOut size={15} weight="bold" />
                  </a>
                  {UNI_WEBSITE[u.id] && (
                    <a href={UNI_WEBSITE[u.id]} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-[14px] font-semibold text-body transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-ink">
                      Website <ArrowSquareOut size={15} weight="bold" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}

export function UniversitiesTab({ profile }: { profile: Profile }) {
  const [filter, setFilter] = useState<FieldT | 'all'>('all')
  const [open, setOpen] = useState<string | null>(null)

  return (
    <div>
      <div className="mb-6 flex flex-col gap-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Universities</h1>
          <p className="mt-1 max-w-[60ch] text-[15px] text-body">Your aggregate at each university, worked out with its own formula and compared with last year's closing merit.</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by field">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`h-9 rounded-full border px-3.5 text-sm font-medium transition-colors ${filter === f.id ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white text-body hover:border-brand-200'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted">
        <span className="flex items-center gap-1.5"><ChanceBadge badge="safe" /> 2 or more points above last closing</span>
        <span className="flex items-center gap-1.5"><ChanceBadge badge="target" /> within 2 points</span>
        <span className="flex items-center gap-1.5"><ChanceBadge badge="reach" /> 2 or more points below</span>
        <span className="basis-full">The percentage is an estimated chance from the gap between your aggregate and last year's closing merit: level with it is 50%, 2 points above is about 73%. Cutoffs move a little each year, so it never goes above 97%.</span>
        <span className="basis-full">Closing merits come from each university's own merit lists where it publishes them (Official). NUST, FAST and GIKI publish none, so theirs come from prep sites. Click a source to open it.</span>
      </div>

      <Stagger className="flex flex-col gap-3">
        {universities.map((u) => (
          <StaggerItem key={u.id}>
            <UniversityRow u={u} p={profile} filter={filter} open={open === u.id} toggle={() => setOpen(open === u.id ? null : u.id)} />
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  )
}
