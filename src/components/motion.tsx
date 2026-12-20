import { useEffect, type ReactNode } from 'react'
import { motion, animate, useMotionValue, useTransform, useReducedMotion, type Variants } from 'motion/react'

export const EASE = [0.16, 1, 0.3, 1] as const

const listV: Variants = { show: { transition: { staggerChildren: 0.045, delayChildren: 0.05 } } }
const itemV: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
}

/** A list whose children enter one after another. Static under reduced motion. */
export function Stagger({ as = 'div', className, children, inView }: { as?: 'div' | 'ul'; className?: string; children: ReactNode; inView?: boolean }) {
  const reduce = useReducedMotion()
  const Comp = as === 'ul' ? motion.ul : motion.div
  if (reduce) return <Comp className={className}>{children}</Comp>
  return (
    <Comp
      className={className}
      variants={listV}
      initial="hidden"
      {...(inView ? { whileInView: 'show', viewport: { once: true, amount: 0.15 } } : { animate: 'show' })}
    >
      {children}
    </Comp>
  )
}

export function StaggerItem({ as = 'div', className, children }: { as?: 'div' | 'li'; className?: string; children: ReactNode }) {
  const Comp = as === 'li' ? motion.li : motion.div
  return <Comp className={className} variants={itemV}>{children}</Comp>
}

/** A number that counts to its new value, so a change in marks is visible. */
export function CountUp({ value, decimals = 1, suffix = '' }: { value: number; decimals?: number; suffix?: string }) {
  const reduce = useReducedMotion()
  const mv = useMotionValue(reduce ? value : 0)
  const text = useTransform(mv, (v) => `${v.toFixed(decimals)}${suffix}`)
  useEffect(() => {
    if (reduce) { mv.set(value); return }
    const c = animate(mv, value, { duration: 0.8, ease: EASE })
    return () => c.stop()
  }, [value, reduce, mv])
  return <motion.span>{text}</motion.span>
}
