import { useId } from 'react'

/** Risk AI's mark: one big and one small sharp four-point star, in a cool graphite gradient. */
/** `light`: a pale version for dark backgrounds, like the black suggested button. */
export function AiSparkle({ className = 'size-5', light }: { className?: string; light?: boolean }) {
  const id = useId()
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="1" y1="19" x2="19" y2="1" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={light ? 'var(--color-ai-mark-2)' : 'var(--color-ai-mark-1)'} />
          <stop offset="1" stopColor={light ? 'var(--color-ai-chip-light)' : 'var(--color-ai-mark-2)'} />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d="M8 3Q8.7 10.3 16 11Q8.7 11.7 8 19Q7.3 11.7 0 11Q7.3 10.3 8 3Z" />
      <path fill={`url(#${id})`} d="M16 1Q16.3 4.2 19.5 4.5Q16.3 4.8 16 8Q15.7 4.8 12.5 4.5Q15.7 4.2 16 1Z" />
    </svg>
  )
}
