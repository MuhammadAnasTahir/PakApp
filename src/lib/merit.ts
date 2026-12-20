import raw from '../data/universities.json'

export type Track = 'fsc' | 'alevel'
export type Group = 'pre-engineering' | 'pre-medical' | 'ics' | 'commerce' | 'humanities'
export type Field = 'computing' | 'engineering' | 'business' | 'sciences' | 'other'
export type Badge = 'safe' | 'target' | 'reach' | 'ineligible' | 'none'
export type Confidence = 'official' | 'third-party' | 'inferred'

export interface Profile {
  track: Track | null
  name: string
  city: string
  group: Group
  matricObtained: string
  matricTotal: string
  fscObtained: string
  fscTotal: string
  fscPart1Only: boolean
  oGrades: string[]
  aGrades: string[]
  testPercent: string
  tests: Partial<Record<TestId, string>>
  satScore: string
  actScore: string
  mdcatScore: string
  mdcatTotal: string
  fields: Field[]
  hafiz: boolean
  /** Result cards already on file, shown as uploaded (the sample student has mock ones). */
  cards?: Partial<Record<CardKind, string>>
  /** O and A Level students choose which tests they took. Missing means both. */
  testModes?: { entry: boolean; sat: boolean }
  /** A Level students: Biology is one of their A Levels (needed for MBBS). */
  aBiology?: boolean
  /** Subjects read from certificates, with the exam session year. Preferred over the plain grade lists. */
  oSubjects?: GradedSubject[]
  aSubjects?: GradedSubject[]
  /** Exam session year for grades typed by hand. */
  oYear?: string
  aYear?: string
}

export interface GradedSubject { subject: string; grade: string; year?: number | null }

/** MBBS is open to FSc Pre-Medical, or to A Level students with Biology. */
export function medicalEligible(p: Profile) {
  return p.track === 'alevel' ? !!p.aBiology : p.group === 'pre-medical'
}

export type CardKind = 'matric' | 'fsc' | 'olevel' | 'alevel'

export const emptyProfile: Profile = {
  track: null,
  name: '',
  city: '',
  group: 'pre-engineering',
  matricObtained: '',
  matricTotal: '1100',
  fscObtained: '',
  fscTotal: '1100',
  fscPart1Only: false,
  oGrades: Array(8).fill(''),
  aGrades: Array(3).fill(''),
  testPercent: '',
  tests: {},
  satScore: '',
  actScore: '',
  mdcatScore: '',
  mdcatTotal: '200',
  fields: ['computing', 'engineering'],
  hafiz: false,
}

export const sampleProfile: Profile = {
  ...emptyProfile,
  track: 'fsc',
  name: 'Ali',
  city: 'Rawalpindi',
  cards: { matric: '/samples/ali-matric.png', fsc: '/samples/ali-fsc.png' },
  group: 'pre-engineering',
  matricObtained: '1012',
  fscObtained: '935',
  tests: { net: '72', giki: '72', nu: '72', pieas: '72', nat: '72', ned: '72', pu: '72', au: '72' },
  fields: ['computing', 'engineering'],
}

export type TestId = 'net' | 'giki' | 'nu' | 'pieas' | 'nat' | 'ned' | 'pu' | 'au'

/** The entry test each university uses. Scores are entered as a percentage. */
export const TESTS: { id: TestId; name: string; short: string; uni: string }[] = [
  { id: 'giki', name: 'GIKI Admission Test', short: 'GIKI test', uni: 'giki' },
  { id: 'net', name: 'NUST Entry Test (NET)', short: 'NET', uni: 'nust' },
  { id: 'nu', name: 'FAST NU Admission Test', short: 'NU test', uni: 'fast' },
  { id: 'pieas', name: 'PIEAS Written Test', short: 'PIEAS test', uni: 'pieas' },
  { id: 'nat', name: 'NTS NAT (for COMSATS)', short: 'NAT', uni: 'comsats' },
  { id: 'ned', name: 'NED Entry Test', short: 'NED test', uni: 'ned' },
  { id: 'pu', name: 'Punjab University Entry Test', short: 'PU test', uni: 'pu' },
  { id: 'au', name: 'Air University Computer-Based Test', short: 'AU test', uni: 'air' },
]

/** Universities that accept SAT or ACT in place of their own test. */
const SAT_UNIS = ['nust', 'fast']

export function testFor(u: University) {
  return TESTS.find((t) => t.uni === u.id) ?? null
}

/** Whether this student's university entry tests and SAT/ACT scores are in use. */
export function testModes(p: Profile) {
  if (p.track !== 'alevel') return { entry: true, sat: false }
  return { entry: p.testModes?.entry ?? true, sat: p.testModes?.sat ?? true }
}

/** The test percentage to use for a university, and where it came from. */
export function testScore(u: University, p: Profile): { value: number | null; via: string | null } {
  const t = testFor(u)
  const m = testModes(p)
  const own = t && m.entry ? num(p.tests?.[t.id] ?? '') : null
  if (own !== null) return { value: own, via: t!.short }
  if (m.sat && SAT_UNIS.includes(u.id)) {
    const sat = num(p.satScore), act = num(p.actScore)
    if (sat !== null) return { value: (sat / 1600) * 100, via: 'SAT' }
    if (act !== null) return { value: (act / 36) * 100, via: 'ACT' }
  }
  return { value: null, via: t?.short ?? null }
}

interface Weights { ssc: number; hssc: number; test: number; minSsc?: number | null; minHssc?: number | null }

export interface Program {
  name: string
  field: Field
  lastClosingMerit: number | null
  meritYear: number | null
  confidence: Confidence
  source?: string
  campus?: string
  range?: number[]
}

export interface Deadline {
  label: string
  date: string | null
  endDate?: string
  time?: string
  approx?: boolean
  note?: string
  confidence: Confidence
}

export interface University {
  id: string
  name: string
  fullName: string
  city: string
  sector: string
  admissionType: 'formula' | 'holistic' | 'pu-basic'
  formula?: Partial<Weights> & { testName?: string; testTotal?: number | null; confidence?: Confidence; notes?: string; minTestPercent?: number }
  formulaByGroup?: Record<string, Weights>
  eligibility?: { minSsc?: number | null; minHssc?: number | null; confidence?: Confidence; groups?: string }
  holistic?: { criteria: string[]; minimums: string | null; tests: string; confidence: Confidence }
  deadlines: Deadline[]
  fees: Record<string, number | string | null | undefined>
  howToApply: string[]
  documents: string[]
  portal: string
  programs: Program[]
  closingMeritNote?: string
}

export interface MedicalCollege {
  college: string
  city: string
  lastClosingMerit: number
  meritYear: number
  session: string
  confidence: Confidence
  source: string
}

export const universities = raw.universities as unknown as University[]
export const mdcat = raw.mdcat as unknown as {
  formula: Weights & { testTotal: number; notes: string }
  eligibility: { minHssc: number }
  closingMerits: MedicalCollege[]
  closingMeritNote: string
}
const gradeToMarks = raw.ibcc.gradeToMarks as Record<string, number>
export const GRADES = Object.keys(gradeToMarks)
const aStarTable = raw.ibcc.aStar as unknown as Record<'O' | 'A', Record<string, Record<string, number>>>
export const IBCC_YEARS = Object.keys(aStarTable.O)

function subjectKey(s: string) {
  const x = s.toLowerCase()
  if (/math/.test(x)) return 'mathematics'
  if (/pak/.test(x)) return 'pakistan'
  if (/islam/.test(x)) return 'islamiyat'
  if (/english/.test(x)) return 'english'
  if (/urdu/.test(x)) return 'urdu'
  if (/physics/.test(x)) return 'physics'
  if (/chem/.test(x)) return 'chemistry'
  if (/biol/.test(x)) return 'biology'
  if (/computer (science|studies)|^computer$|^computing$/.test(x)) return 'computer'
  return 'other'
}

/**
 * IBCC marks for one grade. A* is "above 90" from the 2021 session: IBCC sets it per subject each year (93 to 96).
 * Before 2021 it is 90. With no year known, 94 is used, the most common A* value since 2021.
 */
export function ibccMarks(level: 'O' | 'A', grade: string, subject = '', year?: number | null): number {
  if (grade !== 'A*') return gradeToMarks[grade] ?? 0
  if (year && year < 2021) return 90
  const t = year ? aStarTable[level][String(year)] : undefined
  if (!t) return 94
  return t[subjectKey(subject)] ?? t.other
}

/** Each counted subject with its IBCC marks, best first: 8 O Levels and 3 A Levels. */
export function ibccBreakdown(p: Profile) {
  const rows = (level: 'O' | 'A', subs: GradedSubject[] | undefined, grades: string[], year: string | undefined) =>
    (subs?.length ? subs : grades.filter(Boolean).map((g) => ({ subject: '', grade: g, year: num(year ?? '') })))
      .map((s) => ({ ...s, marks: ibccMarks(level, s.grade, s.subject, s.year) }))
      .sort((a, b) => b.marks - a.marks)
  const o = rows('O', p.oSubjects, p.oGrades, p.oYear)
  const a = rows('A', p.aSubjects, p.aGrades, p.aYear)
  return { o, a, oCounted: o.slice(0, 8), aCounted: a.slice(0, 3) }
}

const num = (v: string) => {
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : null
}

/** Matric (SSC) and FSc (HSSC) as percentages, using IBCC equivalence for O and A levels. */
export function academics(p: Profile): { ssc: number | null; hssc: number | null; matricRaw?: [number, number]; fscRaw?: [number, number] } {
  if (p.track === 'alevel') {
    // IBCC: best 8 O Levels out of 800, scaled to 1100 for matric; plus 3 A Levels, out of 1100, for FSc.
    const b = ibccBreakdown(p)
    const o = b.oCounted.map((x) => x.marks), a = b.aCounted.map((x) => x.marks)
    const ssc = o.length === 8 ? o.reduce((s, x) => s + x, 0) / 8 : null
    const hssc = o.length === 8 && a.length === 3 ? (o.reduce((s, x) => s + x, 0) + a.reduce((s, x) => s + x, 0)) / 11 : null
    return { ssc, hssc }
  }
  const mo = num(p.matricObtained), mt = num(p.matricTotal), fo = num(p.fscObtained), ft = num(p.fscTotal)
  const ssc = mo !== null && mt ? (mo / mt) * 100 : null
  const hssc = fo !== null && ft ? (fo / ft) * 100 : null
  return {
    ssc: ssc !== null && ssc <= 100 ? ssc : null,
    hssc: hssc !== null && hssc <= 100 ? hssc : null,
    matricRaw: mo !== null && mt ? [mo, mt] : undefined,
    fscRaw: fo !== null && ft ? [fo, ft] : undefined,
  }
}

export function weightsFor(u: University, field: Field): Weights | null {
  if (u.admissionType === 'holistic') return null
  if (u.formulaByGroup) {
    const key = field === 'engineering' ? 'engineering' : field === 'business' ? 'business' : 'computing'
    return u.formulaByGroup[key] ?? null
  }
  if (u.admissionType === 'pu-basic') {
    const testBased = field === 'engineering' || field === 'computing'
    return testBased ? { ssc: 0, hssc: 0.7, test: 0.3 } : { ssc: 0, hssc: 1, test: 0 }
  }
  const f = u.formula
  if (!f || f.ssc === undefined || f.hssc === undefined || f.test === undefined) return null
  return { ssc: f.ssc, hssc: f.hssc, test: f.test }
}

/** PU's academic share: (matric/4 + fsc + hafiz) / (matricTotal/4 + fscTotal). */
function puAcademic(p: Profile): number | null {
  const a = academics(p)
  if (p.track === 'alevel') {
    if (a.ssc === null || a.hssc === null) return null
    return (a.ssc / 4 + a.hssc) / 1.25
  }
  if (!a.matricRaw || !a.fscRaw) return null
  const [mo, mt] = a.matricRaw
  const [fo, ft] = a.fscRaw
  return ((mo / 4 + fo + (p.hafiz ? 20 : 0)) / (mt / 4 + ft)) * 100
}

export interface Result {
  aggregate: number | null
  badge: Badge
  needOnTest: number | null
  reason?: string
}

function badgeFor(agg: number, closing: number): Badge {
  if (agg >= closing + 2) return 'safe'
  if (agg <= closing - 2) return 'reach'
  return 'target'
}

function groupAllows(group: Group, field: Field): boolean {
  if (field === 'engineering') return group === 'pre-engineering' || group === 'ics'
  if (field === 'computing') return group !== 'humanities'
  return true
}

export function evaluate(u: University, prog: Program, p: Profile): Result {
  const a = academics(p)
  const w = weightsFor(u, prog.field)
  if (!w || a.hssc === null || (w.ssc > 0 && a.ssc === null)) return { aggregate: null, badge: 'none', needOnTest: null }

  const minSsc = w.minSsc ?? u.eligibility?.minSsc ?? null
  const minHssc = w.minHssc ?? u.eligibility?.minHssc ?? null
  if (!groupAllows(p.group, prog.field)) return { aggregate: null, badge: 'ineligible', needOnTest: null, reason: 'Your FSc group does not qualify for this programme.' }
  if (minSsc !== null && a.ssc !== null && a.ssc < minSsc) return { aggregate: null, badge: 'ineligible', needOnTest: null, reason: `Needs at least ${minSsc}% in matric.` }
  if (minHssc !== null && a.hssc < minHssc) return { aggregate: null, badge: 'ineligible', needOnTest: null, reason: `Needs at least ${minHssc}% in FSc.` }

  const academicPart = u.admissionType === 'pu-basic'
    ? (puAcademic(p) ?? 0) * w.hssc
    : (a.ssc ?? 0) * w.ssc + a.hssc * w.hssc
  const test = testScore(u, p).value
  const closing = prog.lastClosingMerit

  let needOnTest: number | null = null
  if (closing !== null && w.test > 0) needOnTest = (closing - academicPart) / w.test

  if (w.test > 0 && test === null) return { aggregate: null, badge: 'none', needOnTest }
  const aggregate = academicPart + (test ?? 0) * w.test
  const minTest = u.formula?.minTestPercent
  if (minTest && test !== null && test < minTest) return { aggregate, badge: 'ineligible', needOnTest, reason: `Needs at least ${minTest}% on the entry test.` }
  return { aggregate, badge: closing === null ? 'none' : badgeFor(aggregate, closing), needOnTest }
}

/** Aggregate for universities that publish no closing merit (PIEAS, NED). */
export function evaluateGeneric(u: University, field: Field, p: Profile): number | null {
  const a = academics(p)
  const w = weightsFor(u, field)
  const t = testScore(u, p).value
  if (!w || a.hssc === null || t === null || (w.ssc > 0 && a.ssc === null)) return null
  return (a.ssc ?? 0) * w.ssc + a.hssc * w.hssc + t * w.test
}

export function evaluateMdcat(p: Profile): { aggregate: number | null; academicPart: number | null } {
  const a = academics(p)
  const s = num(p.mdcatScore), t = num(p.mdcatTotal)
  if (a.ssc === null || a.hssc === null) return { aggregate: null, academicPart: null }
  const academicPart = a.ssc * 0.1 + a.hssc * 0.4
  if (s === null || !t) return { aggregate: null, academicPart }
  return { aggregate: Math.round((academicPart + (s / t) * 100 * 0.5) * 10000) / 10000, academicPart }
}

/**
 * Estimated chance of admission from how far the aggregate sits above or below last year's closing merit.
 * Cutoffs move by a point or two between years, so a logistic curve maps the margin to a probability:
 * level with the cutoff is 50%, 2 points above is about 73%. Capped at 3% and 97%: nothing is certain.
 * spread is 2 points for universities and 1 for MBBS, where closing merits move less.
 */
export function chancePercent(agg: number, closing: number, spread = 2) {
  const p = 100 / (1 + Math.exp(-(agg - closing) / spread))
  return Math.min(97, Math.max(3, Math.round(p)))
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)

/**
 * Whether the student meets a holistic university's published minimum marks. null when marks are missing.
 * LUMS: Matric and FSc 75%, or a B average (75) in 8 O Levels and 3 A Levels.
 * IBA (admissions.iba.edu.pk): HSC 60% for BS CS and 65% for BBA, or an average of C across 3 A Levels.
 */
export function holisticEligibility(id: string, p: Profile): { ok: boolean; rule: string } | null {
  const a = academics(p)
  if (a.ssc === null || a.hssc === null) return null
  if (id === 'lums') {
    if (p.track === 'alevel') {
      const o = avg(p.oGrades.filter(Boolean).map((g) => gradeToMarks[g] ?? 0)), al = avg(p.aGrades.filter(Boolean).map((g) => gradeToMarks[g] ?? 0))
      return { ok: (o ?? 0) >= 75 && (al ?? 0) >= 75, rule: 'LUMS asks for a B average in 8 O Levels and 3 A Levels.' }
    }
    return { ok: a.ssc >= 75 && a.hssc >= 75, rule: 'LUMS asks for 75% in matric and in FSc.' }
  }
  if (id === 'iba') {
    if (p.track === 'alevel') {
      const pts: Record<string, number> = { 'A*': 4, A: 4, B: 3, C: 2, D: 1, E: 0, U: 0 }
      const best = p.aGrades.filter(Boolean).map((g) => pts[g] ?? 0).sort((x, y) => y - x).slice(0, 3)
      return { ok: best.length === 3 && best.reduce((s, x) => s + x, 0) >= 6, rule: 'IBA asks for an average of C across 3 A Levels.' }
    }
    return { ok: a.hssc >= 60, rule: a.hssc >= 65 ? 'IBA asks for 60% in FSc for computer science and 65% for BBA.' : 'Meets IBA\'s 60% for computer science; BBA needs 65% in FSc.' }
  }
  return null
}

export function mdcatBadge(agg: number, closing: number): Badge {
  if (agg >= closing + 1) return 'safe'
  if (agg <= closing - 1) return 'reach'
  return 'target'
}

export const fmt = (n: number | null | undefined, d = 1) => (n === null || n === undefined ? 'Not published' : `${n.toFixed(d)}%`)

export function profileComplete(p: Profile) {
  const a = academics(p)
  return a.ssc !== null && a.hssc !== null
}
