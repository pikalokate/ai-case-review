import type { ReactNode } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Layers, ShieldQuestion, Smartphone, Sparkles, User } from 'lucide-react'
import { AiBackdrop } from './AiBackdrop'
import { AiSparkle } from './AiSparkle'
import { cx } from './ui'

// The story blocks around the design decisions: task, approach, research, flow, deliverables and the closing.
const media = (file: string) => `${import.meta.env.BASE_URL}notes/${file}`
const FIGMA_URL = 'https://www.figma.com/design/OSXZkDhzPTQun23LmgC1qc/AI-Case-Review-Platform?node-id=50-2'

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
      <div className="mt-8 grid max-w-180 grid-cols-1 gap-8">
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
  { file: 'research-people.webp', name: 'Reviewers and customers', text: 'How reviewers work, and what a wrong decision costs the customer: job listings, fraud teams, consumer reports and stories from real customers.' },
  { file: 'research-aiwrong.webp', name: 'When the AI is wrong', text: 'How to show what the AI doesn\'t know, both sides of the evidence and easy corrections: Apple, OpenAI, Atlassian, Microsoft, Nielsen Norman Group and research papers.' },
  { file: 'research-aiinsp.webp', name: 'AI in other products', text: 'How Linear, Attio, Perplexity, Superhuman and fraud tool concepts show the reasons behind a score, timelines, drafts and quick corrections.' },
]
const INSIGHTS = [
  ['Show the reason next to the score.', 'Every signal has points and one line on what it means, so the score is never a bare number.'],
  ['Put the AI summary first and the details under it.', 'The case page opens with the suggestion and the summary, then the findings. The details sit in tabs.'],
  ['Let the AI say how sure it is.', 'Every case shows how sure the AI is, and reviewers can filter cases by AI confidence.'],
  ['Let people correct the AI where it is wrong.', 'Correct buttons on every signal and line of the summary, and a thumbs rating on each answer.'],
  ['Let every decision teach the AI.', 'Corrections can go to the AI team as lessons, and everything is saved in the Case log.'],
]

// What I learned about reviewers and customers, and the decision it led to in the tool, with a crop of that part.
const PEOPLE: { stat?: string; finding: string; line: string; did: string; file: string; alt: string; wide?: boolean; second?: { file: string; alt: string }; visual?: ReactNode }[] = [
  {
    stat: '90–99% of fraud alerts are false alarms',
    finding: 'Most cases turn out fine.',
    line: 'Real fraud is rare, so even a good AI flags many good customers. Clearing a safe case has to be fast.',
    did: 'When a case looks fine, the AI suggests Mark as safe and says why, and the findings show what lowers the risk, not only what raises it.',
    file: 'rd-safe.webp',
    alt: 'A 47% case: "AI suggests: Mark as safe", the AI summary "a busy day out, not fraud", and findings that lower the risk in green.',
  },
  {
    finding: 'The work is a queue with a deadline.',
    line: 'Reviewers check cases within set times. Customers wait too: some say they were only told to wait, for months.',
    did: 'Time left is on every row and on the case, and turns red under 2 hours. When we ask the customer, the message says when to answer by.',
    file: 'rd-time.webp',
    alt: 'The cases table with At risk and Time left columns; short times are red.',
    wide: true,
    // The customer's side of the deadline: the reviewer picks how long they have, and the message says it.
    second: { file: 'rd-answer.webp', alt: 'Ask the customer: "Answer within" 24 hours, 48 hours or 7 days.' },
  },
  {
    finding: 'Hard cases go to specialists.',
    line: 'Reviewers send repeat patterns, high risk and unusual cases to senior teams.',
    did: 'Send to specialist is its own decision. Risk AI picks the team that fits and writes the message; the reviewer can change both. The case keeps its history when it moves.',
    file: 'rd-escalate.webp',
    alt: 'Send to specialist: three teams to choose from, the one Risk AI picked, and its message.',
    visual: <EscalateVisual />,
  },
  {
    finding: 'Reviewers trust scores they can explain.',
    line: 'Fraud tools show how much each signal adds to the score, so people can follow the logic.',
    did: 'The risk score is on top, and every finding shows its points. Together they add up to the score.',
    file: 'rd-score.webp',
    alt: 'What the AI found, with points next to each finding: +36, +30, +18.',
  },
  {
    finding: 'Customers wait weeks for their money.',
    line: 'Some waited weeks to get their money back.',
    did: 'At risk shows how much money is held, in the queue and on the case.',
    file: 'rd-money.webp',
    alt: 'Case tiles: risk score 91%, AI confidence high, €14,400 at risk, 38 minutes left.',
    wide: true,
  },
  {
    finding: 'Customers are asked for the same documents again and again.',
    line: 'One customer was asked over 16 days of chat for documents they had already sent.',
    did: 'A Documents tab lists everything the customer sent. Ask the customer shows them as Already collected, so we only ask again for a newer or clearer copy.',
    file: 'rd-docs.webp',
    alt: 'Ask the customer: questions to pick, and an Already collected list with dates.',
  },
]

// A simple drawing of an escalation (not a copy of the screen): the case, the team Risk AI picked, and its message.
function EscalateVisual() {
  const teams = ['Fraud specialists', 'Account security', 'Financial crime']
  return (
    <div className="flex w-full items-center gap-3 text-12" role="img" aria-label="Case C001 is sent to the Account security team, with a message written by Risk AI.">
      <div className="w-36 shrink-0 rounded-8 border border-line bg-white p-3 shadow-sm">
        <p className="text-muted">Case C001</p>
        <p className="mt-1 text-14 font-medium">John D.</p>
        <p className="mt-1 text-ink-2">Card used 9,000 km away</p>
        <p className="tnum mt-2 font-medium text-risk-high">82% · High</p>
      </div>
      <ArrowRight className="size-5 shrink-0 text-muted" />
      <div className="min-w-0 flex-1 space-y-2">
        {teams.map((t, i) => (
          <div key={t} className={cx('flex items-center gap-2 rounded-8 border px-3 py-2', i === 1 ? 'border-ink bg-white text-ink shadow-sm' : 'border-line bg-white/60 text-muted')}>
            <span className={cx('flex size-4 shrink-0 items-center justify-center rounded-full border', i === 1 ? 'border-ink' : 'border-line-strong')}>
              {i === 1 && <span className="size-2 rounded-full bg-ink" />}
            </span>
            <span className={cx('text-14', i === 1 && 'font-medium')}>{t}</span>
          </div>
        ))}
        <div className="rounded-8 bg-white px-3 py-2 text-ink-2 shadow-sm">
          <span className="text-muted">Message · </span>Card used 9,000 km away, phone still in Lisbon. It needs a closer look.
        </div>
      </div>
    </div>
  )
}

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

      <h3 className="mt-14 text-20 font-medium">People and AI</h3>
      <div className="mt-5 grid grid-cols-4 gap-5 max-lg:grid-cols-2 max-lg:gap-4">
        {AI_TOPICS.map((p) => <Board key={p.name} {...p} />)}
      </div>

      <h3 className="mt-14 text-20 font-medium">What I took from the people research</h3>
      <p className="mt-2 max-w-180 text-14 text-ink-2">Every case affects two people: the reviewer who decides, and the customer whose money depends on it. Here are some of the findings that added features to the tool, not all of them.</p>
      {/* One row per finding: what I learned and what I did on the left, the part of the tool on the right. */}
      <ol className="mt-6 space-y-6">
        {PEOPLE.map((d, i) => (
          <li key={d.file} className="grid grid-cols-[2fr_3fr] overflow-hidden rounded-[16px] border border-line max-lg:grid-cols-1">
            <div className="flex flex-col p-6 max-lg:p-4">
              <p className="tnum text-13 text-muted">{String(i + 1).padStart(2, '0')}{d.stat && <span> · {d.stat}</span>}</p>
              <h4 className="mt-1 text-16 font-medium">{d.finding}</h4>
              <p className="mt-1 text-14 text-ink-2">{d.line}</p>
              <p className="mt-4 flex gap-2 text-14">
                <ArrowRight className="mt-0.5 size-4 shrink-0 text-faint" />
                <span>{d.did}</span>
              </p>
            </div>
            <div className={cx('flex overflow-hidden border-l border-line bg-subtle px-6 max-lg:border-t max-lg:border-l-0 max-lg:px-4', d.wide || d.visual ? 'items-center py-6 max-lg:py-4' : 'h-72 pt-6 max-lg:h-56 max-lg:pt-4')}>
              {d.visual ? (
                d.visual
              ) : d.second ? (
                // Two views, one under the other: the reviewer's queue, then the time the customer gets to answer.
                <div className="flex w-full flex-col items-start gap-4">
                  <img src={media(d.file)} alt={d.alt} loading="lazy" className="block w-full rounded-8 border border-line bg-white" />
                  <img src={media(d.second.file)} alt={d.second.alt} loading="lazy" className="block w-1/2 rounded-8 border border-line bg-white" />
                </div>
              ) : (
                <img src={media(d.file)} alt={d.alt} loading="lazy" className={cx('block w-full rounded-8 border border-line bg-white', !d.wide && 'object-cover object-top')} />
              )}
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mt-14 text-20 font-medium">What I took from the AI research</h3>
      <div className="mt-5 grid grid-cols-[1fr_32px_1fr] gap-x-3 px-4 text-12 text-muted max-lg:hidden">
        <span>What I learned</span><span /><span>What I did in the design</span>
      </div>
      <ol className="mt-2 space-y-2">
        {INSIGHTS.map(([insight, used]) => (
          <li key={insight} className="grid grid-cols-[1fr_32px_1fr] items-stretch gap-x-3 text-14 max-lg:grid-cols-1 max-lg:gap-y-1">
            {/* Both sides stretch to the taller one, so each pair reads as one row; the text sits in the middle. */}
            <span className="flex items-center rounded-[12px] bg-panel px-4 py-3 font-medium">{insight}</span>
            <ArrowRight className="mx-auto size-4 self-center text-faint max-lg:rotate-90" />
            <span className="flex items-center rounded-[12px] border border-line px-4 py-3 text-ink-2">{used}</span>
          </li>
        ))}
      </ol>

      {/* The main lesson of the research, with a jump to the part of the page that answers it. */}
      <div className="mt-10 rounded-[16px] bg-panel p-8 max-lg:p-5">
        <p className="flex items-center gap-2 text-13 text-muted"><AiSparkle className="size-4" />The main lesson</p>
        <h4 className="mt-2 text-20 font-medium max-lg:text-16">The AI can be wrong, and people need to see it.</h4>
        <p className="mt-2 max-w-180 text-14 text-ink-2">
          The research showed me how important it is to be open about AI mistakes. Reviewers need to see where the AI could be wrong, fix it right there, and tell the AI team, so the AI gets better with every case. I built four ways to do this.
        </p>
        <button
          onClick={() => document.getElementById('ai-feedback')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="group mt-4 inline-flex items-center gap-1 text-14 font-medium text-ink hover:text-ink-2"
        >
          See the four ways
          <ArrowDown className="size-4 transition-transform group-hover:translate-y-0.5" />
        </button>
      </div>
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
            <span className="tnum absolute -top-2.5 -left-2.5 flex size-5 items-center justify-center rounded-full bg-info text-12 text-canvas max-lg:-top-1.5 max-lg:-left-1 max-lg:size-3.5 max-lg:text-[9px]">{n}</span>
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
      {/* A short walk through the prototype: the Cases page, case C003, a correction, then the Risk AI page. */}
      <figure className="mt-10 overflow-hidden rounded-8 border border-line">
        <video src={media('prototype-tour.mp4')} aria-label="A walk through the prototype: open case C003 from the Cases page, correct the AI on a finding, then open the Risk AI page." autoPlay muted loop playsInline className="block w-full" />
      </figure>

      <div className="mt-20 max-lg:mt-14">
        <div>
          <h3 className="text-20 font-medium">Figma</h3>
          <p className="mt-2 max-w-180 text-14 text-ink-2">All the screens and states in one file, with the colours and text styles as variables, and every screen linked into a clickable prototype.</p>
        </div>
        <FigmaButton className="mt-5 w-fit max-lg:w-full" />
      </div>
      {/* Images exported from the Figma file: the main screens, then the components, the variables and the prototype links. */}
      <figure className="mt-6 overflow-hidden rounded-8 border border-line">
        <img src={media('figma-screens.webp')} alt="Main screens in the Figma file: the Cases table, case C003, Ask the customer, the Risk AI page, and the same screens on a phone." className="block w-full" loading="lazy" />
      </figure>
      {/* Three smaller pictures in one row under the screens: components, variables (colour and typography together), prototype links. */}
      <div className="mt-5 grid grid-cols-3 gap-5 max-lg:grid-cols-1 max-lg:gap-3">
        {FIGMA_PARTS.map((f) => (
          <figure key={f.file}>
            {/* Variables and the prototype map fill their tile as a close-up of the top-left, like zooming in on the Figma canvas. */}
            <div className={cx('flex aspect-[4/3] items-start justify-center overflow-hidden rounded-8 border border-line bg-subtle', !f.cover && 'p-4')}>
              <img src={media(f.file)} alt={f.alt} className={cx(f.cover ? 'size-full object-cover object-left-top' : 'max-h-full max-w-full rounded-4 object-contain')} loading="lazy" />
            </div>
            <figcaption className="mt-2 text-13 text-ink-2">{f.name}</figcaption>
          </figure>
        ))}
      </div>
    </Block>
  )
}

const FIGMA_PARTS: { file: string; name: string; alt: string; cover?: boolean }[] = [
  { file: 'figma-components.webp', name: 'Components with every state', alt: 'Part of the Components page in Figma: buttons, popovers, toasts, menus, stat tiles, case cards, labels, chips, tabs and avatars, each with its states.' },
  { file: 'figma-variables.webp', cover: true, name: 'Colour and typography variables', alt: 'The variables in Figma: colour steps with their values, and the typography sizes and text tokens like heading-32 that point to them.' },
  { file: 'figma-prototype.webp', cover: true, name: 'Screens linked into a prototype', alt: 'The whole Screens page in Figma, desktop and phone, with the prototype links between the screens.' },
]

// Phones: two rules that shaped every screen, then the decisions screen by screen.
const PHONE_RULES = [
  {
    title: 'Fit more on a small screen',
    text: 'A phone has far less space, so I made everything a step smaller: text, buttons, avatars, tiles and the gaps between them. More of a case fits on one screen, and you scroll less to find what matters.',
  },
  {
    title: 'Show what decides, open for the rest',
    text: 'Lists show only what you need to choose: for a case its risk, amount, reason, time left and status; for a payment its time, merchant, status and amount. Everything else is one tap away when you open it. Nothing is phone-only or desk-only: it is the same information in a different order.',
  },
]

const PHONE_SCREENS: { file: string; files?: string[]; name: string; points: string[] }[] = [
  {
    file: 'phone-cases.webp',
    name: 'Cases',
    points: [
      'Two lines per case instead of a wide table, so you scan the queue from top to bottom.',
      'Status stays: each tab mixes two statuses (Open has Pending and In review), and only the status tells you if you can take the case.',
      'The risk level word goes. The percentage and the bars already say it.',
      'The owner is an avatar, not a name. You know your own avatar at a glance.',
    ],
  },
  {
    file: 'phone-tabs.mp4',
    name: 'A case',
    points: [
      'In one column, the side panel falls to the bottom of a long page. So what you check first when you open a case, the status, “Urgent” and who owns it, moved to the top line.',
      'The AI suggestion and the four actions stay right under the name, like on desktop, not in a bar stuck to the bottom. You read the suggestion and the buttons together.',
      'The tabs scroll sideways only, and each payment fits on one line, so the page never scrolls in two directions.',
    ],
  },
  {
    file: 'phone-correct.mp4',
    name: 'Correcting the AI',
    points: [
      'Phones have no hover, so the Correct buttons are always visible, kept small so they don’t compete with the findings.',
      'The hint says “Tap a line to correct it”. A shorter “Click to correct” didn’t say what to tap: the line, the thumbs or the icon.',
      'Every AI window opens near the top, over a darker background, so the keyboard never covers what you type.',
    ],
  },
  {
    file: 'phone-bar-safe.webp',
    files: ['phone-bar-safe.webp', 'phone-bar-fraud.webp', 'phone-bar-specialist.webp', 'phone-bar-ask.webp'],
    name: 'Making the decision',
    points: [
      'On desktop each action opens in a side panel next to the case. On a phone the panel would cover the whole screen anyway, so it is a full page with a clear Back.',
      'The same questions as on desktop, in the same order. Only the text and gaps get smaller, so the main choices fit before you scroll.',
      'The main button stays at the bottom and turns on only when the required answer is picked.',
    ],
  },
  {
    file: 'phone-ai.mp4',
    name: 'Risk AI',
    points: [
      'The studio settles into a short band, so “What it does” starts on the first screen.',
      '“Give feedback” comes right under the short text, so people first read what Risk AI does.',
      'Each setting stacks: the switch on the left, the text, then its control below, so nothing gets squeezed.',
    ],
  },
]

// An iPhone around a phone screen: the status bar with the time and the island on top, so the screens look like they do
// on a real phone and nothing sits in the rounded top corners. The bar is an SVG in screen points (390 wide), so it scales with the phone.
function Phone({ children, className, small }: { children: ReactNode; className?: string; small?: boolean }) {
  return (
    <div className={cx('overflow-hidden border-ink bg-white shadow-md', small ? 'rounded-[28px] border-[5px] max-lg:rounded-[20px] max-lg:border-4' : 'rounded-[44px] border-[6px]', className)}>
      {/* Drawn like Apple's iOS status bar: the time in Apple's own system font (SF Pro on Apple devices), signal, Wi-Fi and battery. */}
      <svg viewBox="0 0 390 54" className="block w-full" aria-hidden>
        <text x="66" y="35" textAnchor="middle" fontSize="17" fontWeight="600" letterSpacing="-0.4" fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif" className="fill-ink">9:41</text>
        <rect x="132" y="11" width="126" height="37" rx="18.5" className="fill-ink" />
        <g className="fill-ink">
          <rect x="292" y="31.3" width="3" height="4" rx="1" />
          <rect x="296.7" y="29" width="3" height="6.3" rx="1" />
          <rect x="301.4" y="26.6" width="3" height="8.7" rx="1" />
          <rect x="306.1" y="24.3" width="3" height="11" rx="1" />
          <path transform="translate(314 24.3)" d="M7.6 2.3c2.2 0 4.3.9 5.9 2.4.1.1.3.1.4 0l1.1-1.2c.1-.1.1-.2 0-.3C13 1.2 10.4.1 7.6.1S2.3 1.2.4 3.2c-.1.1-.1.2 0 .3l1.1 1.2c.1.1.3.1.4 0 1.6-1.5 3.7-2.4 5.7-2.4zm0 3.6c1.2 0 2.4.5 3.3 1.3.1.1.3.1.4 0l1.1-1.2c.1-.1.1-.2 0-.3-1.3-1.2-3-1.9-4.8-1.9S4.1 4.5 2.8 5.7c-.1.1-.1.2 0 .3l1.1 1.2c.1.1.3.1.4 0 .9-.8 2.1-1.3 3.3-1.3zm2.2 2.6c.1-.1.1-.2 0-.3-.6-.6-1.4-.9-2.2-.9s-1.6.3-2.2.9c-.1.1-.1.2 0 .3l2 2.1c.1.1.3.1.4 0l2-2.1z" />
          <rect x="335.5" y="24.2" width="24.3" height="11.3" rx="3.8" fill="none" strokeWidth="1" className="stroke-ink" strokeOpacity="0.35" />
          <rect x="337.5" y="26.2" width="20.3" height="7.3" rx="2.2" />
          <path d="M361.3 28v3.8a2 2 0 0 0 1.3-1.9 2 2 0 0 0-1.3-1.9z" fillOpacity="0.4" />
        </g>
      </svg>
      {/* The page between the status bar and Chrome's toolbar keeps a real iPhone's height (844 points in all), so longer recordings are cut at the bottom. */}
      <div className="aspect-[390/724] overflow-hidden [&>*]:size-full [&>*]:object-cover [&>*]:object-top">{children}</div>
      {/* Chrome's bottom toolbar on an iPhone: back, forward, new tab, tabs and the menu, with less space under it than the real one. */}
      <svg viewBox="0 0 390 66" className="block w-full" aria-hidden>
        <rect width="390" height="66" className="fill-sidebar" />
        <path d="M0 0.5h390" strokeWidth="1" className="stroke-line" />
        <g fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="stroke-ink">
          <path d="M43 19l-9 9 9 9" />
          <path d="M113 19l9 9-9 9" className="stroke-faint" />
          <path d="M195 19v18M186 28h18" />
          <rect x="264" y="19" width="18" height="18" rx="4.5" />
        </g>
        <text x="273" y="32.2" textAnchor="middle" fontSize="11" fontWeight="600" fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif" className="fill-ink">3</text>
        <g className="fill-ink">
          <circle cx="343" cy="28" r="2" />
          <circle cx="351" cy="28" r="2" />
          <circle cx="359" cy="28" r="2" />
        </g>
      </svg>
    </div>
  )
}

export function Adaptive() {
  return (
    <Block
      label="Adaptive"
      tag="Bonus"
      title="Made for phones too"
      intro={
        <>
          <p>Reviewers investigate cases at a desk. On a phone the job is different: a team lead checks what is urgent, makes a quick call or hands a case to someone else.</p>
          <p>So I didn’t just shrink the desktop. Two rules shaped every screen, and each screen got its own changes.</p>
        </>
      }
    >
      <p className="mt-10 text-13 text-muted">Two rules for every screen</p>
      <div className="mt-3 grid grid-cols-2 gap-8 max-lg:grid-cols-1 max-lg:gap-5">
        {PHONE_RULES.map((r, i) => (
          <div key={r.title}>
            <p className="text-16 font-medium"><span className="tnum mr-2 text-muted">0{i + 1}</span>{r.title}</p>
            <p className="mt-1 text-14 text-ink-2">{r.text}</p>
          </div>
        ))}
      </div>

      <p className="mt-14 text-13 text-muted">Screen by screen</p>
      {/* One screen per row: what changed on the left, the phone big enough to read on the right. */}
      <div className="mt-4 divide-y divide-line border-t border-line">
        {PHONE_SCREENS.map((p, i) => (
          // A row with several screens puts the text on top and the phones side by side under it.
          <div key={p.file} className={cx('flex items-center gap-16 py-12 max-lg:flex-col max-lg:items-stretch max-lg:gap-8 max-lg:py-10', p.files && 'flex-col items-stretch gap-10')}>
            <div className="min-w-0 flex-1">
              <p className="text-24 font-medium max-lg:text-20"><span className="tnum mr-3 text-muted">0{i + 1}</span>{p.name}</p>
              <ul className={cx('mt-4 text-16 text-ink-2 max-lg:text-14', p.files ? 'grid grid-cols-3 gap-8 max-lg:grid-cols-1 max-lg:gap-3' : 'max-w-120 space-y-3')}>
                {p.points.map((t) => (
                  <li key={t} className="flex items-start gap-3"><span className="mt-2 size-2 shrink-0 rounded-full bg-faint max-lg:size-1" />{t}</li>
                ))}
              </ul>
            </div>
            {p.files ? (
              <div className="grid grid-cols-4 gap-6 max-lg:grid-cols-2 max-lg:gap-4">
                {p.files.map((f) => (
                  <Phone key={f} small><img src={media(f)} alt={`${p.name} on a phone`} loading="lazy" className="block w-full" /></Phone>
                ))}
              </div>
            ) : (
            <Phone className="w-80 shrink-0 max-lg:mx-auto max-lg:w-72">
              {p.file.endsWith('.mp4') ? (
                <video src={media(p.file)} aria-label={`${p.name} on a phone`} autoPlay muted loop playsInline className="block w-full" />
              ) : (
                <img src={media(p.file)} alt={`${p.name} on a phone`} className="block w-full" loading="lazy" />
              )}
            </Phone>
            )}
          </div>
        ))}
      </div>
      {/* A wink at the end: this page is adapted too. A card in the AI studio tint with a phone that buzzes now and then; the text changes when it is read on a phone. */}
      <div className="notes-card notes-corner-line mt-10 flex items-center gap-5 rounded-[16px] border border-line px-6 py-5 max-lg:gap-4 max-lg:px-5">
        {/* A white circle inside a turning ring in Risk AI's colours; only the phone buzzes. */}
        <span className="notes-ai-ring size-12 shrink-0 max-lg:size-10">
          <span className="absolute inset-[4.5px] flex items-center justify-center rounded-full bg-canvas">
            <Smartphone className="notes-buzz size-5 text-ink max-lg:size-4.5" strokeWidth={1.75} />
          </span>
        </span>
        <div>
          <p className="text-16 font-medium max-lg:text-14">
            <span className="max-lg:hidden">P.S. This case study fits in your pocket too</span>
            <span className="lg:hidden">P.S. Look, you’re reading it on a phone</span>
          </p>
          <p className="mt-0.5 text-14 text-ink-2 max-lg:text-13">
            <span className="max-lg:hidden">Open it on your phone on the way home. Risk score 0%, safe to open.</span>
            <span className="lg:hidden">I adapted it for phones too, like the tool. Risk score 0%, marked as safe.</span>
          </p>
        </div>
      </div>
    </Block>
  )
}

function PrototypeButton({ className }: { className?: string }) {
  return (
    // Opens in a new tab, like the Figma button, so the case study stays open.
    <a href={`${import.meta.env.BASE_URL}#/queue?view=open`} target="_blank" rel="noreferrer" className={cx('flex items-center justify-center gap-2 rounded-8 bg-ink px-4 py-2 text-14 text-canvas hover:bg-ink-2', className)}>
      Open prototype <ArrowUpRight className="size-4" />
    </a>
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
    <footer className="relative mt-32 pt-24 pb-20 text-center max-lg:mt-6 max-lg:pt-6">
      {/* the hero's studio once more, now in the bottom-right corner, so the page ends the way it started */}
      {/* strong enough that the very end of the page clearly glows */}
      <div className="notes-hero-glow pointer-events-none absolute right-[calc(50%-50vw)] -bottom-24 -z-10 h-[70vh] w-[60vw] rotate-180 opacity-80">
        <AiBackdrop className="size-full" pace={0.15} />
      </div>
      <p className="text-32 font-medium max-lg:hidden">
        Kate Pikalo <span className="text-ink-2">· Lead Product Designer</span>
      </p>
      <p className="mt-2 text-16 text-ink-2 max-lg:hidden">Explore the prototype and the Figma file.</p>
      {/* phones: the call to explore leads, the name sits small above it */}
      <div className="lg:hidden">
        <p className="text-14 font-medium">Kate Pikalo</p>
        <p className="text-12 text-muted">Lead Product Designer</p>
        <p className="mx-auto mt-4 max-w-72 text-24 font-medium">Explore the prototype and the Figma file</p>
      </div>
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
