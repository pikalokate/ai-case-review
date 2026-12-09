import type { OrbColors } from '../components/MorphOrb'
import type { Case } from '../data/cases'

// The platform's AI: one name and one orb look, shared by the sidebar block and the AI page.
export const AI_NAME = 'Risk AI'
// The shader needs hex values, so the orb's ramp (glow, body, hot, core) lives here.
export const AI_ORB_COLORS: OrbColors = ['#7d8db8', '#9a8cc6', '#eaa890', '#fff1e6']

// A correction glows on the page for a moment right after the AI makes it.
const FRESH_MS = 4000
export const freshCorrection = (c: Case) => {
  const x = c.corrections?.[c.corrections.length - 1]
  return x?.at && Date.now() - x.at < FRESH_MS ? x : undefined
}
