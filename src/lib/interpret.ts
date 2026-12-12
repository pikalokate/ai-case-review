import type { Signal } from '../data/cases'

// "Correct the AI" without a prepared answer: a small rule-based reading of the reviewer's note.
// No real AI in the prototype: a few keyword families decide whether a signal is not true, explained or stronger.
const NOT_TRUE = /\b(no|not|isn'?t|wasn'?t|aren'?t|never|didn'?t|doesn'?t|without|false|wrong|fake|failed|missing)\b/i
const EXPLAINED = /\b(usual|normal|known|expected|legit|legitimate|trusted|salary|family|travel|own|explained|receipt|fine|ok|okay|verified)\b/i
const STRONGER = /\b(also|more|worse|higher|suspicious|stolen|mule|scam|fraud|confirmed)\b/i

// A plain negation of a signal title, for the tracked change.
function negate(title: string) {
  if (/\bnot\b/i.test(title)) return title.replace(/\s*\bnot\b/i, '')
  if (/\bverified\b/i.test(title)) return title.replace(/\bverified\b/i, 'not verified')
  if (/\bon$/i.test(title)) return title.replace(/\bon$/i, 'off')
  if (/^Matches /.test(title)) return title.replace(/^Matches /, "Doesn't match ")
  if (/^New /.test(title)) return title.replace(/^New /, 'Not a new ').replace('Not a new account', 'Not a new account')
  return `Not true: ${title.charAt(0).toLowerCase()}${title.slice(1)}`
}

export type Reading = { signal: Signal; reply: string; why: string; kyc?: string }

export function interpret(s: Signal, text: string): Reading | null {
  const size = Math.abs(s.points)
  const notTrue = NOT_TRUE.test(text)
  if (s.direction === 'safe' && (notTrue || STRONGER.test(text))) {
    // A safe signal that isn't true now adds risk instead of lowering it.
    const points = Math.max(8, size * 2)
    const title = negate(s.title)
    return {
      signal: { ...s, title, direction: 'risk', points, meaning: 'Marked as not true by the reviewer, so it now adds risk instead of lowering it.' },
      reply: `Updated. “${s.title}” is now “${title}”, so it adds ${points} points instead of taking ${size} away.`,
      why: `${title}, as the reviewer noted`,
      kyc: /identity|\bid\b/i.test(s.title) ? 'ID not verified' : undefined,
    }
  }
  if (s.direction === 'risk' && notTrue) {
    const title = negate(s.title)
    return {
      signal: { ...s, title, points: 0, meaning: 'Marked as not true by the reviewer, so it no longer adds risk.' },
      reply: `Updated. “${s.title}” is now “${title}”, so it no longer adds risk (−${size} points).`,
      why: `${s.title} is not true`,
    }
  }
  if (s.direction === 'risk' && EXPLAINED.test(text)) {
    const points = Math.round(size / 2)
    return {
      signal: { ...s, points, meaning: 'Partly explained by the reviewer, so it adds less risk.' },
      reply: `Updated. Your note explains part of “${s.title}”, so it now adds ${points} points instead of ${size}.`,
      why: `${s.title} is partly explained`,
    }
  }
  if (s.direction === 'risk' && STRONGER.test(text)) {
    const points = size + Math.min(10, Math.round(size / 2))
    return {
      signal: { ...s, points, meaning: 'The reviewer added more evidence, so it adds more risk.' },
      reply: `Updated. Your note makes “${s.title}” stronger, so it now adds ${points} points instead of ${size}.`,
      why: `More evidence for ${s.title.charAt(0).toLowerCase()}${s.title.slice(1)}`,
    }
  }
  return null
}

// Where each suggestion starts on the 0–100 score. The team lead picks how careful Risk AI is on the AI page.
export type AiMode = 'very-low' | 'low' | 'medium' | 'high' | 'very-high'
export const BANDS: Record<AiMode, { request: number; escalate: number; reject: number }> = {
  'very-low': { request: 55, escalate: 75, reject: 92 },
  low: { request: 50, escalate: 70, reject: 90 },
  medium: { request: 40, escalate: 60, reject: 85 },
  high: { request: 30, escalate: 50, reject: 75 },
  'very-high': { request: 20, escalate: 40, reject: 65 },
}

// The suggestion follows the score only when a correction moves it into another band.
export const bandOf = (risk: number, mode: AiMode = 'medium'): 'reject' | 'escalate' | 'request' | 'approve' => {
  const b = BANDS[mode]
  return risk >= b.reject ? 'reject' : risk >= b.escalate ? 'escalate' : risk >= b.request ? 'request' : 'approve'
}
export const bandWhy = {
  reject: 'With your corrections the risk is high again, and the strongest signals still point to fraud.',
  escalate: 'Some signals are now explained by your corrections. A specialist should check the rest.',
  request: 'Your corrections explain most of the risk. Ask the customer about what is left.',
  approve: 'Your corrections explain the risk. Nothing strong is left.',
}
