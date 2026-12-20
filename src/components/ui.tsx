import { useState, type ReactNode, type InputHTMLAttributes } from 'react'
import { CaretDown } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import type { Badge, Confidence } from '../lib/merit'

export function Card({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return <div id={id} className={`rounded-xl border border-line bg-white ${className}`}>{children}</div>
}

export function Button({
  children, onClick, variant = 'primary', type = 'button', className = '', disabled,
}: {
  children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost'; type?: 'button' | 'submit'; className?: string; disabled?: boolean
}) {
  const styles = {
    primary: 'bg-brand-700 text-white hover:bg-brand-800 shadow-[0_1px_2px_rgba(9,74,41,0.25)]',
    secondary: 'bg-white text-ink border border-line hover:border-brand-200 hover:bg-brand-50',
    ghost: 'text-brand-700 hover:bg-brand-50',
  }[variant]
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 text-[15px] font-semibold transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  )
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">{label}</label>
      {children}
      {hint && <p className="text-[13px] text-muted">{hint}</p>}
    </div>
  )
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`h-11 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-[#8a948f] transition-colors hover:border-[#c9d1cd] focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-100 ${props.className ?? ''}`}
    />
  )
}

export function Select({ value, onChange, children, id, ariaLabel }: { value: string; onChange: (v: string) => void; children: ReactNode; id?: string; ariaLabel?: string }) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-lg border border-line bg-white pl-3.5 pr-8 text-[15px] text-ink transition-colors hover:border-[#c9d1cd] focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-100"
      >
        {children}
      </select>
      <CaretDown size={14} weight="bold" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
    </div>
  )
}

const badgeStyles: Record<Badge, { label: string; cls: string }> = {
  safe: { label: 'Safe', cls: 'bg-safe-bg text-safe' },
  target: { label: 'Target', cls: 'bg-target-bg text-target' },
  reach: { label: 'Reach', cls: 'bg-reach-bg text-reach' },
  ineligible: { label: 'Not eligible', cls: 'bg-[#eef0ef] text-muted' },
  none: { label: 'No cutoff yet', cls: 'bg-[#eef0ef] text-muted' },
}

/** Re-keyed on change, so a badge that flips (Target to Safe) pops in. */
export function ChanceBadge({ badge, percent }: { badge: Badge; percent?: number | null }) {
  const b = badgeStyles[badge]
  const reduce = useReducedMotion()
  return (
    <motion.span
      key={badge}
      initial={reduce ? false : { opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      className={`inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold ${b.cls}`}
    >
      {b.label}
      {percent != null && <span className="ml-1.5 border-l border-current/25 pl-1.5 tabular-nums">{percent}%</span>}
    </motion.span>
  )
}

/** Where a closing merit comes from: the university's own list, or a prep site when the university publishes none. */
export function SourceTag({ confidence, year, source }: { confidence?: Confidence; year?: number | null; source?: string }) {
  const label = `${confidence === 'official' ? 'Official' : 'Prep site'}${year ? `, ${year}` : ''}`
  return source ? (
    <a href={source} target="_blank" rel="noreferrer" className="block text-[13px] text-muted underline decoration-line underline-offset-2 hover:text-brand-700">{label}</a>
  ) : <span className="block text-[13px] text-muted">{label}</span>
}

/** An institution's logo on a white tile, with a text monogram if the image is missing. */
export function LogoTile({ src, short, size = 44 }: { src?: string; short: string; size?: number }) {
  const [broken, setBroken] = useState(!src)
  return (
    <span style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center">
      {broken ? (
        <span className="flex size-full items-center justify-center rounded-lg bg-brand-50 text-[12px] font-bold text-brand-700">{short}</span>
      ) : (
        <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setBroken(true)} className="size-full object-contain" />
      )}
    </span>
  )
}

export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-xl font-bold tracking-tight text-ink">{title}</h2>
      {sub && <p className="mt-1 max-w-[65ch] text-[15px] text-body">{sub}</p>}
    </div>
  )
}
