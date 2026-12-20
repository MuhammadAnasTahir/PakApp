import { useEffect, useRef, type ReactNode } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { X, ArrowRight, UserCircle, Student, ArrowSquareOut } from '@phosphor-icons/react'
import { universities } from '../lib/merit'
import { UNI_LOGO, UNI_SHORT, UNI_WEBSITE, sectorLabel } from '../lib/brand'
import { LogoMark } from './Logo'
import { LogoTile } from './ui'

function Modal({ open, onClose, labelledBy, children, wide }: { open: boolean; onClose: () => void; labelledBy: string; children: ReactNode; wide?: boolean }) {
  const reduce = useReducedMotion()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    requestAnimationFrame(() => (panel.current?.querySelector<HTMLElement>('[data-autofocus]') ?? panel.current?.querySelector<HTMLElement>('button'))?.focus())
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#07391f]/40 p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
        >
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={`relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-2xl bg-white shadow-[0_32px_64px_-24px_rgba(7,57,31,0.45)] sm:rounded-2xl ${wide ? 'sm:max-w-[760px]' : 'sm:max-w-[480px]'}`}
          >
            <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink">
              <X size={18} weight="bold" />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function WelcomeDialog({ open, onClose, name, onStart, onSample, onContinue }: {
  open: boolean; onClose: () => void; name: string; onStart: () => void; onSample: () => void; onContinue: () => void
}) {
  const choice = 'flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-[border-color,background-color,transform] active:scale-[0.99]'
  return (
    <Modal open={open} onClose={onClose} labelledBy="welcome-title">
      <div className="p-6 sm:p-8">
        <LogoMark size={44} />
        <h2 id="welcome-title" className="mt-5 text-[24px] font-bold leading-tight tracking-tight text-ink">Welcome to PakApp</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-body">See your chances at 10 universities and 13 Punjab medical colleges from one profile.</p>

        <div className="mt-6 flex flex-col gap-3">
          {name && (
            <button type="button" data-autofocus onClick={onContinue} className={`${choice} border-brand-600 bg-brand-50 hover:bg-brand-100`}>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-white"><UserCircle size={22} /></span>
              <span className="flex-1">
                <span className="block text-[15px] font-semibold text-ink">Continue as {name}</span>
                <span className="block text-[14px] text-body">Pick up where you left off.</span>
              </span>
              <ArrowRight size={18} className="text-brand-700" />
            </button>
          )}
          <button type="button" data-autofocus={name ? undefined : true} onClick={onStart} className={`${choice} ${name ? 'border-line hover:border-brand-200' : 'border-brand-600 bg-brand-50 hover:bg-brand-100'}`}>
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${name ? 'bg-canvas text-brand-700' : 'bg-brand-700 text-white'}`}><UserCircle size={22} /></span>
            <span className="flex-1">
              <span className="block text-[15px] font-semibold text-ink">{name ? 'Start a new profile' : 'Start my profile'}</span>
              <span className="block text-[14px] text-body">Upload your result cards or type your marks.</span>
            </span>
            <ArrowRight size={18} className="text-brand-700" />
          </button>
          <button type="button" onClick={onSample} className={`${choice} border-line hover:border-brand-200`}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-canvas text-brand-700"><Student size={22} /></span>
            <span className="flex-1">
              <span className="block text-[15px] font-semibold text-ink">Try a sample student</span>
              <span className="block text-[14px] text-body">Ali: Matric 92%, FSc 85%, entry tests 72%.</span>
            </span>
            <ArrowRight size={18} className="text-brand-700" />
          </button>
        </div>
      </div>
    </Modal>
  )
}

export function DetailsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="details-title" wide>
      <div className="p-6 sm:p-8">
        <h2 id="details-title" className="pr-10 text-[24px] font-bold leading-tight tracking-tight text-ink">Ten universities, one form</h2>
        <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-body">
          Each university weighs matric, FSc and its entry test differently. PakApp applies each one's published formula, taken from its admissions page, so you see your real standing instead of a guess. Medical colleges use the UHS formula for Punjab.
        </p>
        <ul className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {universities.map((u) => (
            <li key={u.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
              <LogoTile src={UNI_LOGO[u.id]} short={UNI_SHORT[u.id]} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold leading-snug text-ink">{u.fullName}</span>
                <span className="block text-[13px] text-muted">{u.city.split(',')[0]} <span aria-hidden className="px-0.5">|</span> {sectorLabel(u.sector)}</span>
              </span>
              <a href={UNI_WEBSITE[u.id]} target="_blank" rel="noreferrer" aria-label={`${u.name} website`} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-brand-700">
                <ArrowSquareOut size={17} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}
