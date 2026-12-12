import type { ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Layers, ShieldQuestion, Sparkles, User } from 'lucide-react'
import { AiBackdrop } from './AiBackdrop'
import { AiSparkle } from './AiSparkle'
import { cx } from './ui'
import { go } from '../lib/store'

// The story blocks around the design decisions: task, approach, research, flow, deliverables and the closing.
const media = (file: string) => `${import.meta.env.BASE_URL}notes/${file}`
// Swap for the real Figma link when the file is ready.
const FIGMA_URL = 'https://www.figma.com/'

/** Violet tag for work beyond the brief: "Bonus" (my own addition) or "Bonus task" (the brief's optional task). */
export function Tag({ children = 'Bonus' }: { children?: ReactNode }) {
  return (
    <span className="inline-flex h-[21px] items-center gap-1 rounded-full bg-[#efe9fc] px-2 align-middle text-12 text-[#7a5fd0] ring-1 ring-[#e2d9f8]">
      <Sparkles className="size-3" />
      {children}
    </span>
  )
}

export function Block({ label, title, intro, children, className, tag }: { label: string; title: string; intro?: ReactNode; children?: ReactNode; className?: string; tag?: ReactNode }) {
  return (
    <section className={cx('scroll-mt-20', className)}>
      <p className="flex items-center gap-2 text-13 text-muted">{label}{tag && <Tag>{tag}</Tag>}</p>
      <h2 className="mt-1 text-32 font-medium max-lg:text-24">{title}</h2>
      {intro && <div className="mt-3 max-w-180 space-y-3 text-16 text-ink-2 max-lg:text-14">{intro}</div>}
      {children}
    </section>
  )
}

const PROBLEMS = [
  {
    icon: Layers,
    title: 'Decide fast with a lot of data',
    text: 'Every case has a customer, payments, logins, devices and older cases. The reviewer needs to see the most important things first, in clear blocks, and decide in a few minutes.',
  },
  {
    icon: ShieldQuestion,
    title: 'AI helps, but it can be wrong',
    text: 'The AI gives a risk score and suggests a decision, but it can miss something. The platform has to show why the AI thinks so, so the reviewer can decide if they trust it.',
  },
  {
    icon: Sparkles,
    title: 'The system should get better',
    text: 'Every answer from a reviewer can teach the AI. I added ways to correct it, rate it and send feedback, so its suggestions get better with every case.',
  },
]

export function Task() {
  return (
    <Block
      label="The task"
      title="An AI case review platform"
      intro={<p>Design a platform where fraud reviewers check cases that the AI has flagged, see the risk and make the final decision. It is for reviewers who check cases every day, and for team leads who give the cases out.</p>}
    >
      <div className="mt-10 grid grid-cols-3 gap-6 max-lg:grid-cols-1 max-lg:gap-4">
        {PROBLEMS.map((p, i) => (
          <div key={p.title} className="notes-card relative overflow-hidden rounded-[16px] border border-line p-6">
            <span className="tnum absolute top-3 right-5 text-[56px] leading-none font-medium text-line-strong/70">{String(i + 1).padStart(2, '0')}</span>
            <span className="flex size-10 items-center justify-center rounded-full bg-canvas shadow-sm"><p.icon className="size-4.5 text-ink-2" /></span>
            <h3 className="mt-6 text-16 font-medium">{p.title}</h3>
            <p className="mt-2 text-14 text-ink-2">{p.text}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-2 text-14 text-ink-2"><Tag /> marks what I added beyond the brief.</p>
    </Block>
  )
}

export function Approach() {
  return (
    <Block label="Approach" title="Calm and familiar, creative where it matters">
      <div className="mt-8 grid grid-cols-2 gap-6 max-lg:grid-cols-1">
        <div>
          <h3 className="text-16 font-medium">A standard look for everyday work</h3>
          <p className="mt-2 text-14 text-ink-2">I kept the look that people know from other platforms: a sidebar and a table. New reviewers who join the team can find their way on the first day, even if they have never seen the tool. The style is calm, so it is easy on the eyes when you work in it all day.</p>
        </div>
        <div>
          <h3 className="text-16 font-medium">More creativity for the AI</h3>
          <p className="mt-2 text-14 text-ink-2">On the Risk AI page I wanted to be more creative. The AI has its own look, a moving circle on a soft background, so it feels like a helper with its own place, not one more table. It is also where reviewers send feedback to the AI team.</p>
        </div>
      </div>
    </Block>
  )
}

const PLATFORMS = [
  { file: 'research-radar.webp', name: 'Stripe Radar', text: 'Risk score with a plain label and the reasons behind it.' },
  { file: 'research-sift.webp', name: 'Sift', text: 'Review queues, and how work is shared between reviewers.' },
  { file: 'research-seon.webp', name: 'SEON', text: 'Transaction lists, filters and a case page with tabs.' },
  { file: 'research-ballerine.webp', name: 'Ballerine', text: 'AI summary first, the details under it.' },
]
const AI_TOPICS = [
  { file: 'research-aiwrong.webp', name: 'When the AI is wrong', text: 'Guides and studies on AI mistakes, how sure the AI is, and why people trust it too much: Apple, Anthropic, OpenAI, Nielsen Norman Group and research papers.' },
  { file: 'research-aiinsp.webp', name: 'AI in other products', text: 'How Linear, Attio, Intercom, Notion and Sardine show what the AI did, its sources and how sure it is.' },
]
const INSIGHTS = [
  ['Show the reason next to the score.', 'Every signal has points and one line on what it means, so the score is never a bare number.'],
  ['Put the AI summary first and the details under it.', 'The case page opens with the summary and the suggestion, then signals and activity.'],
  ['Let the AI say how sure it is.', 'Every case shows how sure the AI is, and reviewers can filter cases by AI confidence.'],
  ['Let people correct the AI where it is wrong.', 'Correct buttons on every signal and line of the summary, and a thumbs rating on each answer.'],
  ['Let every decision teach the AI.', 'Corrections can go to the AI team as lessons, and everything is saved in the Case log.'],
]

function Board({ file, name, text }: { file: string; name: string; text: string }) {
  return (
    <div>
      <div className="aspect-[4/5] overflow-hidden rounded-8 border border-line bg-subtle">
        <img src={media(file)} alt={`Research board: ${name}`} className="block w-full" loading="lazy" />
      </div>
      <p className="mt-3 text-14 font-medium">{name}</p>
      <p className="mt-1 text-13 text-ink-2">{text}</p>
    </div>
  )
}

export function Research() {
  return (
    <Block
      label="Research"
      title="What I explored before designing"
      intro={<p>I collected the research in Figma, one board per topic: what the product shows, and what I can take for this tool.</p>}
    >
      <h3 className="mt-10 text-20 font-medium">Platforms that do similar work</h3>
      <div className="mt-5 grid grid-cols-4 gap-5 max-lg:grid-cols-2 max-lg:gap-4">
        {PLATFORMS.map((p) => <Board key={p.name} {...p} />)}
      </div>

      <h3 className="mt-14 text-20 font-medium">How AI should work with people</h3>
      <div className="mt-5 grid grid-cols-4 gap-5 max-lg:grid-cols-2 max-lg:gap-4">
        {AI_TOPICS.map((p) => <Board key={p.name} {...p} />)}
      </div>

      <h3 className="mt-14 text-20 font-medium">What I took from it</h3>
      <div className="mt-5 grid grid-cols-[1fr_32px_1fr] gap-x-3 px-4 text-12 text-muted max-lg:hidden">
        <span>What I learned</span><span /><span>What I did in the design</span>
      </div>
      <ol className="mt-2 space-y-2">
        {INSIGHTS.map(([insight, used]) => (
          <li key={insight} className="grid grid-cols-[1fr_32px_1fr] items-center gap-x-3 text-14 max-lg:grid-cols-1 max-lg:gap-y-1">
            <span className="rounded-[12px] bg-panel px-4 py-3 font-medium">{insight}</span>
            <ArrowRight className="mx-auto size-4 text-faint max-lg:rotate-90" />
            <span className="rounded-[12px] border border-line px-4 py-3 text-ink-2">{used}</span>
          </li>
        ))}
      </ol>
    </Block>
  )
}

// The flow in two lanes: what Risk AI does, and what the reviewer does. Drawn on a fixed 896 × 302 canvas.
const COL = 146
const CARD_W = 130
const AI_Y = 44
const PERSON_Y = 206
const CARD_H = 76
const x0 = (col: number) => 16 + col * COL
const mid = (col: number) => x0(col) + CARD_W / 2

type Step = { col: number; lane: 'ai' | 'person'; title: string; text: string; optional?: boolean; decide?: boolean }
const STEPS: Step[] = [
  { col: 0, lane: 'ai', title: 'Flags a case', text: 'Risk score and summary' },
  { col: 1, lane: 'ai', title: 'Sorts the queue', text: 'By priority and time left' },
  { col: 2, lane: 'person', title: 'Assign', text: 'Take a case or give it out' },
  { col: 3, lane: 'person', title: 'Review', text: 'Summary, signals, activity' },
  { col: 4, lane: 'person', title: 'Correct the AI', text: 'Only if something is wrong', optional: true },
  { col: 4, lane: 'ai', title: 'Updates case', text: 'New score at once' },
  { col: 5, lane: 'person', title: 'Decide', text: 'The final decision is yours', decide: true },
  { col: 5, lane: 'ai', title: 'Learns', text: 'Lessons checked by the AI team' },
]
const aiMid = AI_Y + CARD_H / 2
const personMid = PERSON_Y + CARD_H / 2
// The main path a case takes; a small dot travels along it.
const PATH = [
  `M ${x0(0) + CARD_W} ${aiMid} H ${x0(1)}`,
  `M ${x0(1) + CARD_W} ${aiMid} H ${mid(2)} V ${PERSON_Y}`,
  `M ${x0(2) + CARD_W} ${personMid} H ${x0(3)}`,
  `M ${x0(3) + CARD_W} ${personMid} H ${x0(4)}`,
  `M ${x0(4) + CARD_W} ${personMid} H ${x0(5)}`,
  `M ${mid(5)} ${PERSON_Y} V ${AI_Y + CARD_H}`,
]
const TRIP = `M ${mid(0)} ${aiMid} H ${mid(2)} V ${personMid} H ${mid(5)} V ${aiMid} V ${AI_Y - 22} H ${mid(0)} V ${aiMid}`

export function UserFlow() {
  return (
    <Block
      label="User flow"
      title="From a flagged case to a decision"
      intro={<p>The main path of a reviewer. The AI looks at the case first, then the person checks, corrects and decides. What the person does goes back to the AI, so the next suggestion is better.</p>}
    >
      <div className="relative mt-10 h-[302px] w-[896px] overflow-hidden rounded-8 border border-line max-lg:hidden">
        {/* two lanes: the AI on a soft studio colour, the reviewer on white */}
        <div className="notes-lane-ai absolute inset-x-0 top-0 h-[164px]" />
        <p className="absolute top-3 left-4 flex items-center gap-1.5 text-12 text-ink-2"><AiSparkle className="size-3.5" />Risk AI</p>
        <p className="absolute top-[175px] left-4 flex items-center gap-1.5 text-12 text-ink-2"><User className="size-3.5" />Reviewer</p>

        <svg className="absolute inset-0" width={896} height={302} aria-hidden="true">
          <defs>
            <marker id="flow-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 8 4 0 8z" fill="var(--color-faint)" />
            </marker>
          </defs>
          {PATH.map((d) => <path key={d} d={d} fill="none" stroke="var(--color-faint)" strokeWidth={1.2} markerEnd="url(#flow-arrow)" />)}
          {/* a correction goes up to the AI and comes back as an update */}
          <path d={`M ${mid(4) - 10} ${PERSON_Y} V ${AI_Y + CARD_H}`} fill="none" stroke="var(--color-violet)" strokeWidth={1.2} strokeDasharray="3 3" markerEnd="url(#flow-arrow)" />
          <path d={`M ${mid(4) + 10} ${AI_Y + CARD_H} V ${PERSON_Y}`} fill="none" stroke="var(--color-violet)" strokeWidth={1.2} strokeDasharray="3 3" markerEnd="url(#flow-arrow)" />
          {/* the loop: what the AI learns helps with the next case */}
          <path d={`M ${mid(5)} ${AI_Y} V ${AI_Y - 22} H ${mid(0)} V ${AI_Y}`} fill="none" stroke="var(--color-violet)" strokeWidth={1.2} strokeDasharray="4 4" markerEnd="url(#flow-arrow)" />
          <circle r={4} fill="var(--color-violet)">
            <animateMotion dur="9s" repeatCount="indefinite" path={TRIP} />
          </circle>
        </svg>
        <p className="absolute top-[11px] left-1/2 -translate-x-1/2 rounded-full bg-canvas/80 px-2 text-12 text-violet">Next case is better</p>

        {STEPS.map((s) => (
          <div
            key={s.title}
            className={cx(
              'absolute rounded-[12px] border px-3 py-2.5 shadow-sm',
              s.decide ? 'border-ink bg-ink text-canvas' : s.optional ? 'border-dashed border-line-strong bg-canvas' : 'border-line bg-canvas',
            )}
            style={{ left: x0(s.col), top: s.lane === 'ai' ? AI_Y : PERSON_Y, width: CARD_W, height: CARD_H }}
          >
            <p className="text-13 font-medium">{s.title}</p>
            <p className={cx('mt-0.5 text-12 leading-[15px]', s.decide ? 'text-faint' : 'text-muted')}>{s.text}</p>
          </div>
        ))}
      </div>

      {/* on phones: the same flow as a simple list, each step marked AI or Reviewer */}
      <ol className="mt-8 space-y-2 lg:hidden">
        {[...STEPS].sort((a, b) => a.col - b.col || (a.lane === 'person' ? -1 : 1)).map((s) => (
          <li
            key={s.title}
            className={cx(
              'flex items-center gap-3 rounded-[12px] border px-4 py-3',
              s.decide ? 'border-ink bg-ink text-canvas' : s.lane === 'ai' ? 'notes-lane-ai border-line' : s.optional ? 'border-dashed border-line-strong' : 'border-line',
            )}
          >
            {s.lane === 'ai' ? <AiSparkle className="size-4 shrink-0" /> : <User className={cx('size-4 shrink-0', s.decide ? 'text-faint' : 'text-muted')} />}
            <div>
              <p className="text-14 font-medium">{s.title}</p>
              <p className={cx('text-12', s.decide ? 'text-faint' : 'text-muted')}>{s.text}</p>
            </div>
          </li>
        ))}
        <li className="pt-1 text-center text-13 text-violet">↺ Next case is better</li>
      </ol>
    </Block>
  )
}

// Clickable areas of the prototype, placed in % of the Cases screenshot (1440 × 900).
const HOTSPOTS = [
  { n: 1, name: 'Cases', text: 'All cases for the team: open a case, assign it, filter and decide.', box: [0.8, 14.3, 14.4, 3.4] },
  { n: 2, name: 'Assigned to me', text: 'Only my own cases, the ones I need to decide.', box: [0.8, 17.9, 14.4, 3.4] },
  { n: 3, name: 'Case C003: start here', text: 'The main case. Open it to see what the AI found and make the decision.', box: [18.3, 26.2, 79.4, 5.3] },
  { n: 4, name: 'Risk AI', text: 'The AI page, where reviewers give feedback.', box: [0.8, 87.8, 14.4, 6.6] },
]

export function Deliverables() {
  return (
    <Block label="Deliverables" title="What I'm handing over">
      <div className="mt-10">
        <div>
          <h3 className="flex items-center gap-2 text-20 font-medium">Prototype <Tag /></h3>
          <p className="mt-2 max-w-180 text-14 text-ink-2">A clickable prototype of the platform. I built it in code, in Visual Studio Code with Claude Code, and the repo lives in my GitHub. These pages can be clicked through, and everything on them works. The rest shows a small "Not part of this prototype" message.</p>
        </div>
        <PrototypeButton className="mt-5 w-fit max-lg:w-full" />
      </div>
      <figure className="relative mt-6 overflow-hidden rounded-8 border border-line">
        <img src={media('cases.webp')} alt="The Cases page with the clickable areas marked." className="block w-full" loading="lazy" />
        {HOTSPOTS.map(({ n, box: [x, y, w, h] }) => (
          <div key={n} className="absolute rounded-8 border-2 border-info bg-info/5" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}>
            <span className="tnum absolute -top-2.5 -left-2.5 flex size-5 items-center justify-center rounded-full bg-info text-12 text-canvas">{n}</span>
          </div>
        ))}
      </figure>
      <ol className="mt-6 grid grid-cols-4 gap-5 max-lg:grid-cols-1 max-lg:gap-4">
        {HOTSPOTS.map((h) => (
          <li key={h.n} className="text-13">
            <span className="tnum flex size-5 items-center justify-center rounded-full bg-info text-12 text-canvas">{h.n}</span>
            <p className="mt-2 font-medium">{h.name}</p>
            <p className="mt-1 text-ink-2">{h.text}</p>
          </li>
        ))}
      </ol>

      <div className="mt-20 max-lg:mt-14">
        <div>
          <h3 className="text-20 font-medium">Figma</h3>
          <p className="mt-2 max-w-180 text-14 text-ink-2">All the screens and states in one file, with the colours and text styles as variables.</p>
        </div>
        <FigmaButton className="mt-5 w-fit max-lg:w-full" />
      </div>
      {/* Placeholders until the Figma file is ready: swap them for screenshots of the file. */}
      <div className="mt-6 grid grid-cols-3 gap-5 max-lg:grid-cols-1 max-lg:gap-3">
        <Placeholder label="All screens" className="col-span-3 aspect-[16/7] max-lg:col-span-1" />
        <Placeholder label="Colours" className="aspect-[4/3]" />
        <Placeholder label="Text styles" className="aspect-[4/3]" />
        <Placeholder label="Components" className="aspect-[4/3]" />
      </div>
    </Block>
  )
}

function Placeholder({ label, className }: { label: string; className?: string }) {
  return (
    <div className={cx('flex items-center justify-center rounded-8 border border-dashed border-line-strong bg-subtle text-13 text-muted', className)}>{label}</div>
  )
}

const PHONES = [
  { file: 'mobile-cases.webp', name: 'Cases', text: 'The table turns into simple cards, with the risk and time left on each.' },
  { file: 'mobile-ai.mp4', name: 'Risk AI', text: 'The same calm studio and the orb, made for a small screen.' },
  { file: 'mobile-case.webp', name: 'A case', text: 'One column: the AI summary first, then the details, and the decision always at hand.' },
]

export function Adaptive() {
  return (
    <Block
      label="Adaptive"
      tag="Bonus"
      title="Made for phones too"
      intro={<p>Reviewers mostly work on a computer, but a team lead may need to check a case or give it to someone when away from the desk. So I adapted the main pages for mobile.</p>}
    >
      <div className="mt-10 grid grid-cols-3 gap-8 px-10 max-lg:mx-auto max-lg:max-w-72 max-lg:grid-cols-1 max-lg:gap-12 max-lg:px-0">
        {PHONES.map((p) => (
          <div key={p.file}>
            <div className="overflow-hidden rounded-[32px] border-[6px] border-ink bg-canvas shadow-md">
              {p.file.endsWith('.mp4') ? (
                <video src={media(p.file)} aria-label={`${p.name} on a phone`} autoPlay muted loop playsInline className="block w-full" />
              ) : (
                <img src={media(p.file)} alt={`${p.name} on a phone`} className="block w-full" loading="lazy" />
              )}
            </div>
            <p className="mt-5 text-14 font-medium">{p.name}</p>
            <p className="mt-1 text-13 text-ink-2">{p.text}</p>
          </div>
        ))}
      </div>
    </Block>
  )
}

function PrototypeButton({ className }: { className?: string }) {
  return (
    <button onClick={() => go('/queue?view=open')} className={cx('flex items-center justify-center gap-2 rounded-8 bg-ink px-4 py-2 text-14 text-canvas hover:bg-ink-2', className)}>
      Open prototype <ArrowUpRight className="size-4" />
    </button>
  )
}

function FigmaButton({ className }: { className?: string }) {
  return (
    <a href={FIGMA_URL} target="_blank" rel="noreferrer" className={cx('flex items-center justify-center gap-2 rounded-8 border border-line-strong bg-canvas px-4 py-2 text-14 hover:bg-hover', className)}>
      Open Figma <ArrowUpRight className="size-4" />
    </a>
  )
}

export function Closing() {
  return (
    <footer className="relative mt-32 pt-24 pb-20 text-center">
      {/* the hero's studio once more, now in the bottom-right corner, so the page ends the way it started */}
      <div className="notes-hero-glow pointer-events-none absolute right-[calc(50%-50vw)] -bottom-24 -z-10 h-screen w-[85vw] rotate-180">
        <AiBackdrop className="size-full" pace={0.15} />
      </div>
      <p className="text-32 font-medium max-lg:text-24">Kate Pikalo</p>
      <p className="mt-1 text-16 text-ink-2">Lead Product Designer</p>
      <div className="mt-10 flex justify-center gap-3 max-lg:mx-auto max-lg:max-w-72 max-lg:flex-col">
        <div className="relative">
          <PrototypeButton className="notes-pressed w-full" />
          {/* a violet cursor that keeps flying around and clicking the prototype button */}
          <span className="notes-fly pointer-events-none absolute top-1/2 left-1/2" aria-hidden="true">
            <svg viewBox="0 0 16 16" className="size-5 drop-shadow-[0_2px_4px_rgb(139_111_214/0.4)]">
              <path d="M2 1.5v12l3.4-3.1 2.2 4.6 2-1-2.2-4.5H12z" fill="var(--color-violet)" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
            <span className="absolute top-4 left-4 rounded-full bg-violet px-2 py-0.5 text-12 whitespace-nowrap text-canvas">Try it</span>
          </span>
        </div>
        <FigmaButton />
      </div>
    </footer>
  )
}
