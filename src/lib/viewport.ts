import { useEffect, useState } from 'react'

// Phones: where a modal should sit. Near the top of the part of the screen you can see,
// so an open keyboard (which shrinks that part from the bottom) never covers it. Null on desktop.
export function usePhoneModalSpot(active = true) {
  const [spot, setSpot] = useState<{ top: number; maxHeight: number } | null>(null)
  useEffect(() => {
    if (!active) return
    const place = () => {
      const vv = window.visualViewport
      const h = vv?.height ?? window.innerHeight
      setSpot(window.innerWidth < 1024 ? { top: (vv?.offsetTop ?? 0) + 16, maxHeight: h - 32 } : null)
    }
    place()
    window.visualViewport?.addEventListener('resize', place)
    window.visualViewport?.addEventListener('scroll', place)
    window.addEventListener('resize', place)
    return () => {
      window.visualViewport?.removeEventListener('resize', place)
      window.visualViewport?.removeEventListener('scroll', place)
      window.removeEventListener('resize', place)
    }
  }, [active])
  return spot
}
