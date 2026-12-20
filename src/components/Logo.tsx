/** Crescent and star from the national flag, on a green tile. */
export function LogoMark({ size = 32, plain }: { size?: number; plain?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {!plain && <rect width="64" height="64" rx="14" className="fill-brand-700" />}
      <mask id="pakapp-crescent">
        <rect width="64" height="64" fill="#fff" />
        <circle cx="37" cy="27" r="15" fill="#000" />
      </mask>
      <circle cx="30" cy="33" r="18" fill="#fff" mask="url(#pakapp-crescent)" />
      <polygon
        fill="#fff"
        points="44,17 45.9,22.4 51.6,22.5 47.1,26 48.7,31.5 44,28.2 39.3,31.5 40.9,26 36.4,22.5 42.1,22.4"
        transform="rotate(-20 44 25)"
      />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[19px] font-bold tracking-tight text-ink">PakApp</span>
    </span>
  )
}
