import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { House, UserCircle, Buildings, CalendarBlank, FirstAidKit } from '@phosphor-icons/react'
import { Logo } from './components/Logo'
import { OverviewTab } from './components/OverviewTab'
import { ProfileTab } from './components/ProfileTab'
import { UniversitiesTab } from './components/UniversitiesTab'
import { DeadlinesTab } from './components/DeadlinesTab'
import { MedicalTab } from './components/MedicalTab'
import { WelcomeDialog, DetailsDialog } from './components/Dialogs'
import { emptyProfile, sampleProfile, TESTS, type Profile } from './lib/merit'

export type Tab = 'overview' | 'profile' | 'universities' | 'deadlines' | 'medical'

const tabs: { id: Tab; label: string; icon: typeof House }[] = [
  { id: 'overview', label: 'Overview', icon: House },
  { id: 'profile', label: 'My profile', icon: UserCircle },
  { id: 'universities', label: 'Universities', icon: Buildings },
  { id: 'deadlines', label: 'Deadlines', icon: CalendarBlank },
  { id: 'medical', label: 'Medical colleges', icon: FirstAidKit },
]

const STORE = 'pakapp.profile.v1'
/** A copy made by Save my profile. Starting a new profile or trying Ali never touches it. */
const SAVED = 'pakapp.saved.v1'

function loadProfile(key = STORE): Profile {
  try {
    const s = localStorage.getItem(key)
    if (!s) return emptyProfile
    const p = { ...emptyProfile, ...JSON.parse(s) } as Profile
    // Older saves had one shared test score: copy it to every test.
    if (p.testPercent && !Object.keys(p.tests ?? {}).length) p.tests = Object.fromEntries(TESTS.map((t) => [t.id, p.testPercent]))
    return p
  } catch {
    return emptyProfile
  }
}

function tabFromHash(): Tab {
  const h = window.location.hash.replace('#', '') as Tab
  return tabs.some((t) => t.id === h) ? h : 'overview'
}

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [profile, setProfileState] = useState<Profile>(loadProfile)
  const reduce = useReducedMotion()
  const [welcome, setWelcome] = useState(true)
  // Slide direction follows the order of the tabs, so moving right slides content in from the right.
  const prevIdx = useRef(tabs.findIndex((t) => t.id === tab))
  const idx = tabs.findIndex((t) => t.id === tab)
  const dir = idx === prevIdx.current ? 0 : idx > prevIdx.current ? 1 : -1
  useEffect(() => { prevIdx.current = idx }, [idx])
  const [details, setDetails] = useState(false)
  const [savedName, setSavedName] = useState(() => (localStorage.getItem(SAVED) ? loadProfile(SAVED).name || 'My profile' : ''))

  useEffect(() => {
    const onHash = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // Keep the active tab visible when the tab bar scrolls on small screens.
  useEffect(() => {
    document.querySelector('[role=tab][aria-selected=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }, [tab])

  // Accepts a function too, so two card uploads finishing together both land.
  const setProfile = (p: Profile | ((prev: Profile) => Profile)) => {
    setProfileState((prev) => {
      const next = typeof p === 'function' ? p(prev) : p
      localStorage.setItem(STORE, JSON.stringify(next))
      return next
    })
  }

  const go = (t: Tab) => {
    window.location.hash = t
    setTab(t)
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6">
          <button type="button" onClick={() => go('overview')} aria-label="PakApp home"><Logo /></button>
          {profile.name ? (
            <span className="flex items-center gap-2 text-[14px] text-body">
              <span className="hidden sm:inline">{profile.name}</span>
              <span className="flex size-8 items-center justify-center rounded-full bg-brand-50 text-[13px] font-bold text-brand-700">
                {profile.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
              </span>
            </span>
          ) : (
            <button type="button" onClick={() => go('profile')} className="text-[14px] font-semibold text-brand-700 hover:underline">Start my profile</button>
          )}
        </div>
        <nav aria-label="Sections" className="mx-auto max-w-[1200px] overflow-x-auto px-2 sm:px-4 [scrollbar-width:none]">
          <ul role="tablist" className="flex min-w-max">
            {tabs.map((t) => {
              const on = tab === t.id
              return (
                <li key={t.id} role="presentation">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={on}
                    aria-controls="panel"
                    onClick={() => go(t.id)}
                    className={`relative flex h-12 items-center gap-2 px-3 text-[15px] font-medium transition-colors sm:px-4 ${on ? 'text-brand-700' : 'text-muted hover:text-ink'}`}
                  >
                    <t.icon size={18} weight={on ? 'fill' : 'regular'} />
                    {t.label}
                    {on && <motion.span layoutId="tab-line" className="absolute inset-x-2 -bottom-px h-[2.5px] rounded-full bg-brand-700" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </header>

      <main id="panel" role="tabpanel" className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={tab}
            custom={dir}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: d * 28, y: d === 0 ? 8 : 0 }),
              center: { opacity: 1, x: 0, y: 0 },
              exit: (d: number) => ({ opacity: 0, x: d * -20 }),
            }}
            initial={reduce ? false : 'enter'}
            animate="center"
            exit={reduce ? undefined : 'exit'}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {tab === 'overview' && <OverviewTab profile={profile} go={go} useSample={() => { setProfile(sampleProfile); go('overview') }} />}
            {tab === 'profile' && <ProfileTab profile={profile} setProfile={setProfile} onDone={() => { go('overview'); setTimeout(() => document.getElementById('programmes')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 450) }} onSave={() => { setProfile(profile); localStorage.setItem(SAVED, JSON.stringify(profile)); setSavedName(profile.name || 'My profile'); go('overview') }} />}
            {tab === 'universities' && <UniversitiesTab profile={profile} />}
            {tab === 'deadlines' && <DeadlinesTab />}
            {tab === 'medical' && <MedicalTab profile={profile} setProfile={setProfile} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-6 text-center text-[13px] text-muted sm:px-6">
          <p>Formulas and dates are taken from each university's admission pages</p>
          <span aria-hidden className="text-[#c9d1cd]">|</span>
          <button type="button" onClick={() => setDetails(true)} className="font-semibold text-brand-700 hover:underline">Click here for more details</button>
        </div>
      </footer>

      <WelcomeDialog
        open={welcome}
        onClose={() => setWelcome(false)}
        onStart={() => { setWelcome(false); setProfile(emptyProfile); go('profile') }}
        onSample={() => { setWelcome(false); setProfile(sampleProfile); go('overview') }}
        savedName={savedName}
        onOpenSaved={() => { setWelcome(false); setProfile(loadProfile(SAVED)); go('overview') }}
      />
      <DetailsDialog open={details} onClose={() => setDetails(false)} />
    </div>
  )
}
