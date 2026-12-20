import { mdcat, evaluateMdcat, mdcatBadge, chancePercent, academics, medicalEligible, type Profile } from '../lib/merit'
import { Card, Field, Input, ChanceBadge, LogoTile, SourceTag } from './ui'
import { medLogo } from '../lib/brand'
import { Stagger, StaggerItem, CountUp } from './motion'

export function MedicalTab({ profile, setProfile }: { profile: Profile; setProfile: (p: Profile) => void }) {
  const { aggregate, academicPart } = evaluateMdcat(profile)
  const a = academics(profile)
  const total = parseFloat(profile.mdcatTotal) || 200
  const lowFsc = a.hssc !== null && a.hssc < mdcat.eligibility.minHssc
  const notPreMed = !medicalEligible(profile)
  const alevel = profile.track === 'alevel'
  const groupRule = alevel ? 'MBBS needs Biology as one of your A Levels.' : 'MBBS needs FSc Pre-Medical, or Biology at A Level.'
  const hsscName = alevel ? 'your IBCC FSc equivalent' : 'FSc'

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Medical colleges</h1>
        <p className="mt-1 max-w-[70ch] text-[15px] leading-relaxed text-body">Your MBBS merit for Punjab's public medical colleges is made of 10% of your {alevel ? 'IBCC Matric equivalent' : 'matric marks'}, 40% of your {alevel ? 'IBCC FSc equivalent' : 'FSc marks'} and 50% of your MDCAT score. This is the same method the University of Health Sciences in Lahore uses to make its merit lists.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <div className="grid grid-cols-[1fr_auto_88px] items-end gap-2">
              <Field label="MDCAT score" htmlFor="mdcat">
                <Input id="mdcat" type="number" inputMode="numeric" value={profile.mdcatScore} onChange={(e) => setProfile({ ...profile, mdcatScore: e.target.value })} placeholder="172" />
              </Field>
              <span className="pb-3 text-muted">/</span>
              <Input aria-label="MDCAT total marks" type="number" value={profile.mdcatTotal} onChange={(e) => setProfile({ ...profile, mdcatTotal: e.target.value })} />
            </div>
            <p className="mt-2 text-[13px] text-muted">The total has been 200 and 180 in different years. Change it if yours differs.</p>

            <div className="mt-5 border-t border-line pt-5">
              <p className="text-[13px] text-muted">Your MBBS aggregate</p>
              <p className="mt-0.5 text-[34px] font-bold tabular-nums tracking-tight text-ink">{aggregate !== null ? <CountUp value={aggregate} suffix="%" /> : '-'}</p>
              {academicPart !== null && aggregate === null && (
                <p className="text-[14px] text-body">Your marks already give you {academicPart.toFixed(1)} of 50 points. Enter your MDCAT score for the rest.</p>
              )}
              {academicPart === null && <p className="text-[14px] text-body">Add your matric and FSc marks in your profile first.</p>}
            </div>
            {(notPreMed || lowFsc) && (
              <p className="mt-4 rounded-lg bg-reach-bg px-3 py-2.5 text-[14px] text-reach">
                {notPreMed ? groupRule + ' ' : ''}{lowFsc ? `MBBS needs at least ${mdcat.eligibility.minHssc}% in ${hsscName}.` : ''}
              </p>
            )}
          </Card>
        </aside>

        <Card className="px-4 py-4 sm:px-6">
          <h2 className="pb-3 text-[16px] font-bold">Last year's closing merit, 2025-26</h2>
          <div className="hidden grid-cols-[minmax(0,1.3fr)_110px_minmax(0,1.4fr)_96px] gap-4 border-b border-line pb-2 text-[13px] font-medium text-muted md:grid">
            <span>College</span><span className="text-right">Closing merit</span><span>Note</span><span className="text-right">Chance</span>
          </div>
          <Stagger as="ul">
            {mdcat.closingMerits.map((c) => {
              const need = academicPart !== null ? ((c.lastClosingMerit - academicPart) / 0.5 / 100) * total : null
              const logo = medLogo(c.college)
              const eligible = !notPreMed && !lowFsc
              let note: string
              if (academicPart === null) note = 'Add your matric and FSc marks in your profile to see what you need here.'
              else if (aggregate !== null) {
                const diff = aggregate - c.lastClosingMerit
                note = diff >= 0 ? `Your aggregate is ${diff.toFixed(1)} points above last year's closing merit.` : `Your aggregate is ${Math.abs(diff).toFixed(1)} points below last year's closing merit.`
              } else if (need !== null && need > total) note = 'Even full marks in MDCAT would not reach last year\'s closing merit.'
              else note = `You need about ${Math.ceil(need ?? 0)} out of ${total} in MDCAT to match last year's closing merit.`
              return (
                <StaggerItem as="li" key={c.college} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-line py-3.5 last:border-b-0 md:grid-cols-[minmax(0,1.3fr)_110px_minmax(0,1.4fr)_96px]">
                  <div className="flex min-w-0 items-center gap-3">
                    <LogoTile src={logo.src} short={logo.short} size={40} />
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold leading-snug text-ink">{c.college}</p>
                      <p className="text-[14px] text-muted">{c.city}</p>
                    </div>
                  </div>
                  <div className="text-right"><p className="text-[15px] tabular-nums text-ink">{c.lastClosingMerit.toFixed(1)}%</p><SourceTag confidence={c.confidence} source={c.source} /></div>
                  <p className="col-span-2 text-[14px] leading-snug text-body md:col-span-1">{eligible ? note : notPreMed ? (alevel ? 'MBBS admission needs Biology as one of your A Levels, so this college is not open to you yet.' : 'MBBS admission needs FSc Pre-Medical or Biology at A Level, so this college is not open to your group.') : `MBBS admission needs at least ${mdcat.eligibility.minHssc}% in ${hsscName}.`}</p>
                  <div className="col-span-2 md:col-span-1 md:text-right">
                    {!eligible ? <ChanceBadge badge="ineligible" /> : aggregate !== null ? <ChanceBadge badge={mdcatBadge(aggregate, c.lastClosingMerit)} percent={chancePercent(aggregate, c.lastClosingMerit, 1)} /> : <span className="text-[14px] text-muted">-</span>}
                  </div>
                </StaggerItem>
              )
            })}
          </Stagger>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">These closing merits are the lowest open-merit aggregate at each college in UHS's official thirteenth and final 2025-26 selection list. Medical merits sit very close together, so Safe means at least 1 point above last year's closing merit and Reach means at least 1 point below.</p>
        </Card>
      </div>
    </div>
  )
}
