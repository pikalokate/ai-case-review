import { cx } from './ui'

const sizes = { sm: 'size-6', md: 'size-8', lg: 'size-12' }

/**
 * Risk AI's face: a soft sphere. While the AI works, its colours slowly swirl, it breathes a little
 * and a soft halo glows around it; when it stops, it rests where it is (no jump back).
 */
export function AiAvatar({ size = 'md', thinking }: { size?: keyof typeof sizes; thinking?: boolean }) {
  return (
    <span className={cx('relative shrink-0 rounded-full transition-[transform,box-shadow] duration-500 ease-out', sizes[size], thinking ? 'scale-110 shadow-ai-halo' : 'scale-100')} aria-hidden="true">
      <span className="ai-avatar-rim block size-full overflow-hidden rounded-full">
        <span className="ai-avatar block size-full scale-125 animate-ai-swirl" style={{ animationPlayState: thinking ? 'running' : 'paused' }} />
        <span className="ai-avatar-shade" />
        <span className="ai-avatar-glint" />
      </span>
    </span>
  )
}
