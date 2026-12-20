/**
 * Reads marks from a result card photo with a vision model on OpenRouter.
 * Runs as a Vercel function in production and as Vite middleware in development.
 * The API key stays on the server: it is read from the environment, never sent to the browser.
 */

type Kind = 'matric' | 'fsc' | 'olevel' | 'alevel'

interface Page {
  mediaType: string
  data: string
}

/** One card, or several pages of it (a PDF certificate is sent as one image per page). */
export interface ExtractBody {
  kind: Kind
  pages: Page[]
}

export interface Extracted {
  name?: string
  obtained?: number
  total?: number
  grades?: string[]
  /** Every subject found, best first; counted marks the ones IBCC uses. */
  subjects?: { subject: string; grade: string; year: number | null; counted: boolean }[]
}

interface Env {
  OPENROUTER_API_KEY?: string
  OPENROUTER_MODEL?: string
  OPENROUTER_FALLBACK_MODEL?: string
}

const GRADES = ['A*', 'A', 'B', 'C', 'D', 'E', 'U']
const KINDS: Kind[] = ['matric', 'fsc', 'olevel', 'alevel']
const MEDIA = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_BASE64 = 6_000_000 // about 4.5 MB of file

const PROMPTS: Record<Kind, string> = {
  matric:
    'This is a Pakistani matric (SSC, class 9 and 10) result card from a board of intermediate and secondary education. ' +
    'Read the student name and the grand total. Reply with JSON only: {"name": string or null, "obtained": number or null, "total": number or null}. ' +
    '"obtained" is the total marks obtained. "total" is the maximum marks, usually 1100 or 1200.',
  fsc:
    'This is a Pakistani intermediate (FSc or HSSC) result card from a board of intermediate and secondary education. ' +
    'Read the student name and the grand total. Reply with JSON only: {"name": string or null, "obtained": number or null, "total": number or null}. ' +
    '"obtained" is the total marks obtained. "total" is the maximum marks, usually 1100, or 550 if only Part 1 is shown.',
  olevel:
    'These are Cambridge O Level (and possibly IGCSE) result certificates or statements of results, one or more pages. ' +
    'Read the candidate name and every subject with its grade, across all pages, and the year of the examination series each subject was taken in (a page saying "November 2021 examination series" means 2021). ' +
    'Reply with JSON only: {"name": string or null, "subjects": [{"subject": string, "grade": string, "year": number or null}]}. ' +
    'Write each grade as one of "A*", "A", "B", "C", "D", "E", "U": a grade printed as "A*(a*)" is "A*".',
  alevel:
    'These are Cambridge A Level result certificates or statements of results, one or more pages. ' +
    'Read the candidate name and every full Advanced Level subject with its grade. Leave out AS Level results. ' +
    'Also give the year of the examination series each subject was taken in (a page saying "June 2024 examination series" means 2024). ' +
    'Reply with JSON only: {"name": string or null, "subjects": [{"subject": string, "grade": string, "year": number or null}]}. ' +
    'Write each grade as one of "A*", "A", "B", "C", "D", "E", "U": a grade printed as "A(a)" is "A".',
}

/** Pull the first JSON object out of a model reply, even if it is wrapped in prose or a code fence. */
function parseJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}

/** Result cards print names in capitals: "MUHAMMAD ALI" becomes "Muhammad Ali". */
const titleCase = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase()) : s)

/** "A*(a*)", "a*", "A star" -> "A*"; "B(b)" -> "B". */
function normGrade(g: unknown): string | null {
  const s = String(g ?? '').trim().toUpperCase().replace(/\(.*\)/, '').replace(/\s*STAR/, '*').replace(/\s+/g, '')
  return GRADES.includes(s) ? s : null
}

function clean(kind: Kind, raw: Record<string, unknown>): Extracted | null {
  const out: Extracted = {}
  if (typeof raw.name === 'string' && raw.name.trim()) out.name = titleCase(raw.name.trim().replace(/\s+/g, ' ').slice(0, 80))
  if (kind === 'matric' || kind === 'fsc') {
    const o = Number(raw.obtained), t = Number(raw.total)
    if (Number.isFinite(o) && Number.isFinite(t) && o > 0 && t > 0 && o <= t && t <= 2000) {
      out.obtained = Math.round(o)
      out.total = Math.round(t)
    }
    return out.obtained ? out : null
  }
  // Accept {subjects:[{subject, grade}]} or a plain {grades:[...]} list.
  const list = Array.isArray(raw.subjects)
    ? raw.subjects.map((x) => x as { subject?: unknown; grade?: unknown; year?: unknown })
    : Array.isArray(raw.grades) ? raw.grades.map((g) => ({ subject: '', grade: g })) : []
  const subjects = list
    .map((x) => {
      const y = Number((x as { year?: unknown })?.year)
      return { subject: typeof x?.subject === 'string' ? x.subject.trim().slice(0, 60) : '', grade: normGrade(x?.grade), year: Number.isInteger(y) && y >= 2000 && y <= 2035 ? y : null }
    })
    .filter((x): x is { subject: string; grade: string; year: number | null } => x.grade !== null)
    .sort((a, b) => GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade))
  if (!subjects.length) return null
  // Every subject is returned; IBCC counts only the best 8 O Level and best 3 A Level grades.
  const n = kind === 'olevel' ? 8 : 3
  out.subjects = subjects.map((x, i) => ({ ...x, counted: i < n }))
  out.grades = subjects.slice(0, n).map((x) => x.grade)
  return out
}

async function ask(model: string, key: string, body: ExtractBody): Promise<Extracted | null> {
  const files = body.pages.map((pg) => {
    const url = `data:${pg.mediaType};base64,${pg.data}`
    return pg.mediaType === 'application/pdf'
      ? { type: 'file', file: { filename: 'result-card.pdf', file_data: url } }
      : { type: 'image_url', image_url: { url } }
  })

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 45_000)
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'X-Title': 'PakApp',
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 1200,
        messages: [{ role: 'user', content: [{ type: 'text', text: PROMPTS[body.kind] }, ...files] }],
      }),
    })
    if (!res.ok) {
      console.warn(`[extract] ${model} returned ${res.status}: ${(await res.text()).slice(0, 200)}`)
      return null
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] }
    const text = json.choices?.[0]?.message?.content ?? ''
    const parsed = parseJson(text)
    const result = parsed ? clean(body.kind, parsed) : null
    if (!result) console.warn(`[extract] ${model} gave no usable answer: ${text.slice(0, 200)}`)
    return result
  } catch (e) {
    console.warn(`[extract] ${model} failed: ${(e as Error).message}`)
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** Validates the request, tries the free model, then the paid fallback. */
export async function extractCard(input: unknown, env: Env): Promise<{ status: number; json: unknown }> {
  const key = env.OPENROUTER_API_KEY
  if (!key) return { status: 500, json: { error: 'The server has no OpenRouter key.' } }

  const b = input as (Partial<ExtractBody> & Partial<Page>) | null
  if (!b || !KINDS.includes(b.kind as Kind)) return { status: 400, json: { error: 'Send kind and pages.' } }
  // Older clients send a single mediaType and data.
  const pages: Page[] = Array.isArray(b.pages) ? b.pages.slice(0, 4) : b.data ? [{ mediaType: String(b.mediaType), data: b.data }] : []
  if (!pages.length || pages.some((pg) => !MEDIA.includes(String(pg?.mediaType)) || typeof pg.data !== 'string' || !pg.data))
    return { status: 400, json: { error: 'Each page needs a mediaType and base64 data.' } }
  if (pages.reduce((n, pg) => n + pg.data.length, 0) > MAX_BASE64) return { status: 413, json: { error: 'That file is too large.' } }

  const body: ExtractBody = { kind: b.kind as Kind, pages }
  const models = [env.OPENROUTER_MODEL || 'nvidia/nemotron-3.5-super-vl:free', env.OPENROUTER_FALLBACK_MODEL || 'deepseek/deepseek-v4.1-flash-1214']
  for (const m of models) {
    const result = await ask(m, key, body)
    if (result) return { status: 200, json: { ...result, model: m } }
  }
  return { status: 422, json: { error: "We couldn't read this card." } }
}

/** Vercel entry point. */
export default async function handler(req: { method?: string; body?: unknown }, res: { status: (n: number) => { json: (v: unknown) => void } }) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' })
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  const r = await extractCard(body, process.env as Env)
  return res.status(r.status).json(r.json)
}
