import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { BookOpenText, Certificate, Check, ArrowRight, FloppyDisk } from '@phosphor-icons/react'
import { academics, GRADES, TESTS, type Field as FieldT, type Group, type Profile, type Track, testModes, ibccBreakdown, IBCC_YEARS } from '../lib/merit'
import { Card, Field, Input, Select, Button } from './ui'
import { ResultUpload, type Extracted } from './ResultUpload'
import { CountUp } from './motion'

const tracks: { id: Track; title: string; body: string; icon: typeof BookOpenText }[] = [
  { id: 'fsc', title: 'Matric and FSc', body: 'Board results out of 1100, or FSc Part 1 if Part 2 is not out yet.', icon: BookOpenText },
  { id: 'alevel', title: 'O and A Levels', body: 'Cambridge grades, converted to marks with the IBCC equivalence.', icon: Certificate },
]

const groups: { id: Group; label: string }[] = [
  { id: 'pre-engineering', label: 'Pre-Engineering' },
  { id: 'pre-medical', label: 'Pre-Medical' },
  { id: 'ics', label: 'ICS (Computer Science)' },
  { id: 'commerce', label: 'Commerce' },
  { id: 'humanities', label: 'Humanities' },
]

const fieldOptions: { id: FieldT; label: string }[] = [
  { id: 'computing', label: 'Computing' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'business', label: 'Business' },
  { id: 'sciences', label: 'Sciences' },
]

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5 sm:p-7">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex size-7 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{n}</span>
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
      </div>
      {children}
    </Card>
  )
}

/** Subjects read from certificates, each with its exam year and IBCC marks. */
function CertSubjects({ title, level, rows, counted, onManual }: { title: string; level: 'O' | 'A'; rows: { subject: string; grade: string; year?: number | null; marks: number }[]; counted: number; onManual: () => void }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-ink">{title}, from your {level === 'O' ? 'O Level' : 'A Level'} certificates</p>
        <button type="button" onClick={onManual} className="shrink-0 text-[13px] font-semibold text-brand-700 hover:underline">Edit by hand</button>
      </div>
      <table className="mt-2 w-full text-[14px]">
        <thead><tr className="text-left text-[12px] text-muted"><th className="py-1.5 font-medium">Subject</th><th className="py-1.5 font-medium">Year</th><th className="py-1.5 font-medium">Grade</th><th className="py-1.5 text-right font-medium">Marks</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={`border-t border-line ${i < counted ? 'text-ink' : 'text-muted'}`}>
              <td className="py-1.5 pr-2">{r.subject || 'Subject ' + (i + 1)}{i >= counted && <span className="ml-2 text-[12px]">Not counted</span>}</td>
              <td className="py-1.5 pr-2 tabular-nums">{r.year ?? '-'}</td>
              <td className="py-1.5 pr-2 font-semibold">{r.grade}</td>
              <td className="py-1.5 text-right tabular-nums">{r.marks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ProfileTab({ profile, setProfile, onDone, onSave }: { profile: Profile; setProfile: (p: Profile | ((prev: Profile) => Profile)) => void; onDone: () => void; onSave: () => void }) {
  const reduce = useReducedMotion()
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setProfile({ ...profile, [k]: v })
  const a = academics(profile)
  const modes = testModes(profile)
  const ibcc = ibccBreakdown(profile)

  function fromCard(target: 'matric' | 'fsc' | 'olevel' | 'alevel', d: Extracted) {
    setProfile((prev) => {
    const next = { ...prev }
    if (d.name && !next.name) next.name = d.name
    if (target === 'matric' && d.obtained) { next.matricObtained = String(d.obtained); if (d.total) next.matricTotal = String(d.total) }
    if (target === 'fsc' && d.obtained) { next.fscObtained = String(d.obtained); if (d.total) next.fscTotal = String(d.total) }
    if (target === 'olevel' && d.grades) next.oGrades = [...d.grades, ...Array(8).fill('')].slice(0, 8)
    if (target === 'olevel' && d.subjects) next.oSubjects = d.subjects.map(({ subject, grade, year }) => ({ subject, grade, year }))
    if (target === 'alevel' && d.subjects) next.aSubjects = d.subjects.map(({ subject, grade, year }) => ({ subject, grade, year }))
    if (target === 'alevel' && d.grades) next.aGrades = [...d.grades, ...Array(3).fill('')].slice(0, 3)
    if (target === 'alevel' && d.subjects) next.aBiology = d.subjects.some((x) => /biolog/i.test(x.subject))
    return next
    })
  }

  const ready = a.ssc !== null && a.hssc !== null

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col gap-6">
        <Step n={1} title="Which system did you study in?">
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Education system">
            {tracks.map((t) => {
              const on = profile.track === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set('track', t.id)}
                  className={`relative flex items-start gap-4 rounded-xl border p-4 text-left transition-[border-color,background-color,box-shadow] ${on ? 'border-brand-600 bg-brand-50 shadow-[0_0_0_1px_var(--color-brand-600)]' : 'border-line bg-white hover:border-brand-200'}`}
                >
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${on ? 'bg-brand-700 text-white' : 'bg-canvas text-brand-700'}`}>
                    <t.icon size={22} />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-ink">{t.title}</span>
                    <span className="mt-0.5 block text-[14px] leading-snug text-body">{t.body}</span>
                  </span>
                  {on && <Check size={18} weight="bold" className="absolute right-4 top-4 text-brand-700" />}
                </button>
              )
            })}
          </div>
        </Step>

        <AnimatePresence initial={false}>
          {profile.track && (
            <motion.div
              key={profile.track}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-6"
            >
              <Step n={2} title="Upload your result cards">
                <p className="-mt-2 mb-5 max-w-[60ch] text-[15px] text-body">
                  Take a clear photo of each card. PakApp reads the marks and fills in the form, and you check them before anything is saved.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {profile.track === 'fsc' ? (
                    <>
                      <ResultUpload title="Matric result card" kind="matric" onFile={profile.cards?.matric} onExtract={(d) => fromCard('matric', d)} />
                      <ResultUpload title="FSc result card" kind="fsc" onFile={profile.cards?.fsc} onExtract={(d) => fromCard('fsc', d)} />
                    </>
                  ) : (
                    <>
                      <ResultUpload title="O Level statement of results" kind="olevel" onFile={profile.cards?.olevel} onExtract={(d) => fromCard('olevel', d)} />
                      <ResultUpload title="A Level statement of results" kind="alevel" onFile={profile.cards?.alevel} onExtract={(d) => fromCard('alevel', d)} />
                    </>
                  )}
                </div>
              </Step>

              <Step n={3} title="Your details and marks">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Full name" htmlFor="name">
                    <Input id="name" autoComplete="name" value={profile.name} onChange={(e) => set('name', e.target.value)} placeholder="As written on your result card" />
                  </Field>
                  <Field label="City" htmlFor="city">
                    <Input id="city" autoComplete="address-level2" value={profile.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Multan" />
                  </Field>
                  <Field label="FSc group" htmlFor="group">
                    <Select id="group" value={profile.group} onChange={(v) => set('group', v as Group)}>
                      {groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
                    </Select>
                  </Field>
                  <div className="hidden sm:block" />

                  {profile.track === 'fsc' ? (
                    <>
                      <Field label="Matric marks" hint="Obtained out of total">
                        <div className="flex items-center gap-2">
                          <Input aria-label="Matric marks obtained" type="number" inputMode="numeric" value={profile.matricObtained} onChange={(e) => set('matricObtained', e.target.value)} placeholder="1012" />
                          <span className="text-muted">/</span>
                          <Input aria-label="Matric total marks" type="number" inputMode="numeric" value={profile.matricTotal} onChange={(e) => set('matricTotal', e.target.value)} />
                        </div>
                      </Field>
                      <Field label="FSc marks" hint="Use Part 1 marks out of 550 if Part 2 is not out">
                        <div className="flex items-center gap-2">
                          <Input aria-label="FSc marks obtained" type="number" inputMode="numeric" value={profile.fscObtained} onChange={(e) => set('fscObtained', e.target.value)} placeholder="938" />
                          <span className="text-muted">/</span>
                          <Input aria-label="FSc total marks" type="number" inputMode="numeric" value={profile.fscTotal} onChange={(e) => set('fscTotal', e.target.value)} />
                        </div>
                      </Field>
                    </>
                  ) : (
                    <>
                      <div className="sm:col-span-2">
                        {profile.oSubjects?.length ? (
                          <CertSubjects title="O Level subjects" level="O" rows={ibcc.o} counted={8} onManual={() => setProfile((prev) => ({ ...prev, oSubjects: undefined, oYear: prev.oYear || String(Math.max(...(prev.oSubjects ?? []).map((s) => s.year ?? 0)) || '') }))} />
                        ) : (
                        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
                        <Field label="O Level grades" hint="Your best 8 subjects, as IBCC counts them">
                          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                            {profile.oGrades.map((g, i) => (
                              <Select key={i} ariaLabel={`O Level subject ${i + 1} grade`} value={g} onChange={(v) => set('oGrades', profile.oGrades.map((x, j) => (j === i ? v : x)))}>
                                <option value="">-</option>
                                {GRADES.map((gr) => <option key={gr} value={gr}>{gr}</option>)}
                              </Select>
                            ))}
                          </div>
                        </Field>
                        <Field label="Exam year" hint="IBCC's A* marks change by year" htmlFor="o-year">
                          <Select id="o-year" value={profile.oYear ?? ''} onChange={(v) => set('oYear', v)}>
                            <option value="">Not sure</option>
                            <option value="2020">2020 or earlier</option>
                            {IBCC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                          </Select>
                        </Field>
                        </div>
                        )}
                        <label className="mt-3 flex items-center gap-2.5 text-[15px] text-body">
                          <input type="checkbox" checked={!!profile.aBiology} onChange={(e) => set('aBiology', e.target.checked)} className="size-4 accent-brand-700" />
                          Biology is one of my A Levels (needed for MBBS)
                        </label>
                      </div>
                      <div className="sm:col-span-2">
                        {profile.aSubjects?.length ? (
                          <CertSubjects title="A Level subjects" level="A" rows={ibcc.a} counted={3} onManual={() => setProfile((prev) => ({ ...prev, aSubjects: undefined, aYear: prev.aYear || String(Math.max(...(prev.aSubjects ?? []).map((s) => s.year ?? 0)) || '') }))} />
                        ) : (
                        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
                        <Field label="A Level grades" hint="3 subjects. Predicted grades are fine for now">
                          <div className="grid max-w-[260px] grid-cols-3 gap-2">
                            {profile.aGrades.map((g, i) => (
                              <Select key={i} ariaLabel={`A Level subject ${i + 1} grade`} value={g} onChange={(v) => set('aGrades', profile.aGrades.map((x, j) => (j === i ? v : x)))}>
                                <option value="">-</option>
                                {GRADES.map((gr) => <option key={gr} value={gr}>{gr}</option>)}
                              </Select>
                            ))}
                          </div>
                        </Field>
                        <Field label="Exam year" hint="IBCC's A* marks change by year" htmlFor="a-year">
                          <Select id="a-year" value={profile.aYear ?? ''} onChange={(v) => set('aYear', v)}>
                            <option value="">Not sure</option>
                            <option value="2020">2020 or earlier</option>
                            {IBCC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                          </Select>
                        </Field>
                        </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </Step>

              <Step n={4} title="Entry tests">
                {profile.track === 'alevel' && (
                  <fieldset className="-mt-2 mb-5">
                    <legend className="mb-2 text-[15px] text-body">Which tests are you taking? Tick one or both.</legend>
                    <div className="flex flex-wrap gap-3">
                      {([['entry', 'University entry tests'], ['sat', 'SAT or ACT']] as const).map(([k, label]) => (
                        <label key={k} className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-4 py-2.5 text-[15px] transition-colors ${modes[k] ? 'border-brand-600 bg-brand-50 text-ink' : 'border-line text-body hover:border-brand-200'}`}>
                          <input type="checkbox" checked={modes[k]} onChange={(e) => set('testModes', { ...modes, [k]: e.target.checked })} className="size-4 accent-brand-700" />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                {modes.entry && (<>
                <p className="-mt-2 mb-5 max-w-[62ch] text-[15px] text-body">
                  Each university sets its own test. Enter the score you got, or the one you expect, as a percentage. Leave a test empty and PakApp shows the score you need on it instead. LUMS and IBA hold their own tests and decide by overall review, so they have no box here.
                </p>
                <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                  {TESTS.map((t) => (
                    <Field key={t.id} label={t.name} htmlFor={`test-${t.id}`}>
                      <div className="relative">
                        <Input id={`test-${t.id}`} type="number" inputMode="decimal" min={0} max={100} value={profile.tests?.[t.id] ?? ''} onChange={(e) => set('tests', { ...profile.tests, [t.id]: e.target.value })} placeholder="Not taken yet" className="pr-9" />
                        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted">%</span>
                      </div>
                    </Field>
                  ))}
                </div>
                </>)}
                {modes.sat && (
                  <div className={modes.entry ? 'mt-6 border-t border-line pt-5' : ''}>
                    <h3 className="text-[15px] font-semibold text-ink">SAT or ACT</h3>
                    <p className="mt-1 max-w-[62ch] text-[14px] text-body">NUST and FAST accept these in place of their own test. LUMS also asks for one for science and engineering.</p>
                    <div className="mt-4 grid gap-5 sm:grid-cols-2">
                      <Field label="SAT score" hint="Out of 1600" htmlFor="sat">
                        <Input id="sat" type="number" inputMode="numeric" min={400} max={1600} value={profile.satScore} onChange={(e) => set('satScore', e.target.value)} placeholder="1350" />
                      </Field>
                      <Field label="ACT score" hint="Out of 36" htmlFor="act">
                        <Input id="act" type="number" inputMode="numeric" min={1} max={36} value={profile.actScore} onChange={(e) => set('actScore', e.target.value)} placeholder="29" />
                      </Field>
                    </div>
                  </div>
                )}
                {!modes.entry && !modes.sat && <p className="text-[14px] text-muted">Tick a box to add scores. Without them PakApp shows the score you need for each programme.</p>}
              </Step>

              <Step n={5} title="Your interests">
                <div className="grid gap-5">
                  <Field label="Fields you're interested in">
                    <div className="flex flex-wrap gap-2">
                      {fieldOptions.map((f) => {
                        const on = profile.fields.includes(f.id)
                        return (
                          <button
                            key={f.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => set('fields', on ? profile.fields.filter((x) => x !== f.id) : [...profile.fields, f.id])}
                            className={`h-9 rounded-full border px-3.5 text-sm font-medium transition-colors ${on ? 'border-brand-600 bg-brand-700 text-white' : 'border-line bg-white text-body hover:border-brand-200'}`}
                          >
                            {f.label}
                          </button>
                        )
                      })}
                    </div>
                  </Field>
                  <label className="flex items-center gap-2.5 text-[15px] text-body sm:col-span-2">
                    <input type="checkbox" checked={profile.hafiz} onChange={(e) => set('hafiz', e.target.checked)} className="size-4 accent-brand-700" />
                    I am a Hafiz-e-Quran (Punjab University adds 20 marks)
                  </label>
                </div>
              </Step>

              <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
                {!ready && <p className="text-[14px] text-muted">Add your marks in step 3 to save.</p>}
                <Button disabled={!ready} onClick={onSave}>
                  <FloppyDisk size={18} /> Save and see my dashboard
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card className="p-5">
          <h3 className="text-[15px] font-semibold text-ink">Your academic record</h3>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-[13px] text-muted">{profile.track === 'alevel' ? 'Matric equivalent (IBCC)' : 'Matric'}</dt>
              <dd className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight">{a.ssc !== null ? <CountUp value={a.ssc} suffix="%" /> : '-'}</dd>
              {profile.track === 'alevel' && a.ssc !== null && <dd className="text-[13px] tabular-nums text-muted">{Math.round(a.ssc * 11)} of 1100</dd>}
            </div>
            <div>
              <dt className="text-[13px] text-muted">{profile.track === 'alevel' ? 'FSc equivalent (IBCC)' : 'FSc'}</dt>
              <dd className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight">{a.hssc !== null ? <CountUp value={a.hssc} suffix="%" /> : '-'}</dd>
              {profile.track === 'alevel' && a.hssc !== null && <dd className="text-[13px] tabular-nums text-muted">{Math.round(a.hssc * 11)} of 1100</dd>}
            </div>
          </dl>
          {profile.track === 'alevel' && <p className="mt-3 text-[13px] leading-relaxed text-body">IBCC converts grades to marks: A 85, B 75, C 65, D 55, E 45. A* is set by IBCC for each subject and exam year, from 93 to 96 since 2021. Matric equivalent is your best 8 O Levels; FSc equivalent adds your best 3 A Levels.</p>}
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            Saved on this device only. Nothing is sent anywhere except the photo you choose to upload.
          </p>
          <Button className="mt-5 w-full" disabled={!ready} onClick={onDone}>
            See my programmes <ArrowRight size={16} weight="bold" />
          </Button>
        </Card>
      </aside>
    </div>
  )
}
