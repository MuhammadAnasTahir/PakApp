import { mdcat, evaluateMdcat, mdcatBadge, academics, type Profile } from '../lib/merit'
import { Card, Field, Input, ChanceBadge, SourceTag } from './ui'

export function MedicalTab({ profile, setProfile }: { profile: Profile; setProfile: (p: Profile) => void }) {
  const { aggregate, academicPart } = evaluateMdcat(profile)
  const a = academics(profile)
  const total = parseFloat(profile.mdcatTotal) || 200
  const lowFsc = a.hssc !== null && a.hssc < mdcat.eligibility.minHssc
  const notPreMed = profile.group !== 'pre-medical'

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Medical colleges</h1>
        <p className="mt-1 max-w-[62ch] text-[15px] text-body">MBBS merit in Punjab public colleges: matric 10%, FSc 40% and MDCAT 50%, worked out the way UHS does it.</p>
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
              <p className="mt-0.5 text-[34px] font-bold tabular-nums tracking-tight text-ink">{aggregate !== null ? `${aggregate.toFixed(4)}%` : '-'}</p>
              {academicPart !== null && aggregate === null && (
                <p className="text-[14px] text-body">Your marks already give you {academicPart.toFixed(2)} of 50 points. Enter your MDCAT score for the rest.</p>
              )}
              {academicPart === null && <p className="text-[14px] text-body">Add your matric and FSc marks in your profile first.</p>}
            </div>
            {(notPreMed || lowFsc) && (
              <p className="mt-4 rounded-lg bg-reach-bg px-3 py-2.5 text-[14px] text-reach">
                {notPreMed ? 'MBBS needs FSc Pre-Medical. ' : ''}{lowFsc ? `MBBS needs at least ${mdcat.eligibility.minHssc}% in FSc.` : ''}
              </p>
            )}
          </Card>
        </aside>

        <Card className="px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2">
            <h2 className="text-[16px] font-bold">Last closing merit, 2025-26</h2>
            <SourceTag confidence="third-party" />
          </div>
          <ul>
            {mdcat.closingMerits.map((c) => {
              const need = academicPart !== null ? ((c.lastClosingMerit - academicPart) / 0.5 / 100) * total : null
              return (
                <li key={c.college} className="flex items-center gap-4 border-t border-line py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold text-ink">{c.college}</p>
                    <p className="text-[14px] text-muted">{c.city}</p>
                  </div>
                  <div className="hidden w-32 text-right sm:block">
                    <p className="text-[15px] tabular-nums text-ink">{c.lastClosingMerit.toFixed(4)}%</p>
                    {need !== null && <p className="text-[13px] tabular-nums text-muted">{need > total ? 'Out of reach' : `Needs ${Math.ceil(need)}/${total}`}</p>}
                  </div>
                  <div className="w-[92px] text-right">
                    {aggregate !== null && !notPreMed && !lowFsc ? <ChanceBadge badge={mdcatBadge(aggregate, c.lastClosingMerit)} /> : <span className="text-muted">-</span>}
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-[13px] text-muted">{mdcat.closingMeritNote} Medical merits sit close together, so the bands here are 1 point wide instead of 2.</p>
        </Card>
      </div>
    </div>
  )
}
