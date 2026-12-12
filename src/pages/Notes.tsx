import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, CircleCheck, MessageCircle, PenLine, ThumbsUp, type LucideIcon } from 'lucide-react'
import { NotesHero } from '../components/NotesHero'
import { AiCameo } from '../components/AiCameo'
import { AiBackdrop } from '../components/AiBackdrop'
import { Adaptive, Approach, Closing, Deliverables, Research, Tag, Task, UserFlow } from '../components/NotesBlocks'
import { cx } from '../components/ui'

// Design decisions page for reviewers: each part of the tool, what it does, and why.
const media = (file: string) => `${import.meta.env.BASE_URL}notes/${file}`

type Note = {
  /** Starts a group of notes with a short intro. */
  group?: { title: string; text: ReactNode; tag?: string; ways?: { title: string; text: string; icon: LucideIcon }[] }
  /** Work beyond the brief gets a violet tag. */
  tag?: string
  title: string
  /** A video or screenshot, or a small coded visual instead. */
  media?: { type: 'video' | 'image'; file: string; alt: string }
  visual?: ReactNode
  what: ReactNode
  why: ReactNode
}

const notes: Note[] = [
  {
    title: 'Assigning cases',
    tag: 'Bonus',
    media: { type: 'video', file: 'assign.mp4', alt: 'Clicking "Unassigned" opens a list of reviewers; picking one puts the case in review.' },
    what: (
      <>
        <p>Every case shows who is working on it. Click the name, or "Unassigned", to pick someone from the team. The case moves to "In review", and the Case log saves who assigned it and when.</p>
        <p>The sidebar has two views of the same table. <strong className="font-medium text-ink">Cases</strong> shows every case on the platform, so a team lead can see all the work and share it out. <strong className="font-medium text-ink">Assigned to me</strong> shows only my own cases, the ones I need to decide, so a reviewer can start the day from their own list.</p>
      </>
    ),
    why: (
      <>
        <p>Many reviewers work in the same queue at the same time. Without a clear owner, two people can open the same case, or an urgent case can wait because everyone thinks someone else has it.</p>
        <p>Reviewers can take a case for themselves. A team lead with admin rights can also give a case to a teammate, for example when someone has too many cases or a case needs more experience.</p>
      </>
    ),
  },
  {
    title: 'Status cards above the table',
    media: { type: 'video', file: 'status-cards.mp4', alt: 'Clicking the Waiting, Closed, All and Open cards above the table; the table follows.' },
    what: <p>Four cards (Open, Waiting, Closed and All) with a count each. Clicking a card filters the same table, so there are no separate pages to jump between.</p>,
    why: (
      <>
        <p>The numbers show how much work there is. Open comes first and is selected by default, because it is the work to do now.</p>
        <p>Waiting groups the cases where we wait for someone else: the customer (Waiting for data) or a specialist team (Escalated).</p>
      </>
    ),
  },
  {
    title: 'Filters',
    media: { type: 'video', file: 'filters.mp4', alt: 'The Filters panel with sections and checkboxes; chosen filters appear as tags under the search.' },
    what: (
      <>
        <p>One Filters button opens a panel with sections: Status, Priority, Risk level, Reason, Assigned to and AI confidence. Each section has checkboxes, so several values can be picked at once.</p>
        <p>Sections start closed to keep the panel short. Chosen filters show as small tags under the search: remove one with ×, or all with "Clear all".</p>
      </>
    ),
    why: (
      <>
        <p>A reviewer or a lead needs to make a long list shorter, fast, for example "Pending + High risk" to find urgent work nobody has taken.</p>
        <p>The tags keep the chosen filters on screen, so nobody wonders why some rows are missing. The panel is built once, so any new list (like Customers) can use the same filters.</p>
      </>
    ),
  },
  {
    title: 'Clear names for the four actions',
    visual: <ActionNames />,
    what: (
      <>
        <p>The brief lists four actions: Approve, Reject, Escalate to specialist and Request more data. I kept the same four actions, in a fixed order, but gave each button a name that says what it will do.</p>
      </>
    ),
    why: (
      <>
        <p>Approve and Reject were not clear to me. Approve what? It could read as approving that it is fraud. And Reject was the button that confirmed fraud. So I named them by their result: Mark as safe and Confirm fraud.</p>
        <p>Escalate to specialist became the simpler Send to specialist. Request more data became Ask the customer, so it is clear who the request goes to.</p>
      </>
    ),
  },
  {
    group: {
      title: 'Four ways reviewers help the AI get better',
      tag: 'Bonus task',
      text: <p>The brief asks how reviewers can give feedback to improve the AI. I gave them four ways, from the quickest to the deepest. Together they show if reviewers trust the AI, where it is wrong, and what to fix next, so the AI keeps learning from real cases.</p>,
      ways: [
        { title: 'Thumbs up or down', text: 'On every AI answer. One click to say if the reviewer is happy with it.', icon: ThumbsUp },
        { title: 'Correct the AI', text: 'On any line or signal. Fix the AI right where it is wrong and see the case update.', icon: PenLine },
        { title: 'Was the AI right?', text: 'When confirming a decision: Right, Partly or Wrong, with quick reasons like "Travel" or "Known merchant".', icon: CircleCheck },
        { title: 'Give feedback', text: 'On the Risk AI page. One open question for bigger ideas.', icon: MessageCircle },
      ],
    },
    title: 'Thumbs up or down on every AI answer',
    media: { type: 'video', file: 'ai-rating.mp4', alt: 'Small thumbs next to "AI suggests" and "Why the AI flagged this"; a thumbs down opens "What was the issue?" with quick answers and a note.' },
    what: (
      <>
        <p>Every AI answer has small thumbs up and down: the AI suggestion and the "Why the AI flagged this" summary. One click is enough.</p>
        <p>A thumbs down opens a small window, "What was the issue?", with four quick answers (Wrong facts or numbers, Risk is too high, Wrong suggested action, Hard to understand) plus Other, and an optional field for more detail. The reviewer can also just close it: the thumbs down still counts. Every rating is saved in the Case log.</p>
      </>
    ),
    why: (
      <>
        <p>It is the fastest way to know if reviewers are happy with the AI or not. Reviewers are busy, so the feedback has to take a second, not a minute.</p>
        <p>With quick answers, a thumbs down is useful without typing. The note is there for reviewers who have time to say more.</p>
      </>
    ),
  },
  {
    title: 'Correcting the AI',
    media: { type: 'video', file: 'correct-ai.mp4', alt: 'The Risk AI chat next to the "3 different IP addresses" signal: the reviewer\'s note, the AI\'s answer, and chips showing the signal, summary and risk score that changed.' },
    what: (
      <>
        <p>Next to every signal there is a Correct button, and every line of the AI summary can be clicked. It opens a small Risk AI chat right there. The reviewer writes what the AI got wrong, for example "Berlin is the customer's usual IP", and sends it.</p>
        <p>Risk AI works on it for a moment and then updates the case straight away: the wrong line is crossed out with the new text next to it, the signal's points and the risk score change, and if the change is big enough, the main AI suggestion changes too (for example from Confirm fraud to Escalate). Everything that changed glows for a moment, the chat lists the changes, and Undo puts the case back.</p>
        <p>The reviewer chooses where the correction goes: only this case, or also to the AI team as a lesson. Every correction is saved in the Case log.</p>
      </>
    ),
    why: (
      <>
        <p>AI can be wrong, and the reviewer often knows something the AI doesn't. Without a place to say it, the reviewer either follows the AI or ignores it, and the AI never learns.</p>
        <p>Correcting right where the AI is wrong makes feedback fast and clear, and when the case updates at once, the reviewer sees the AI listened. The decision always stays with the reviewer. Lessons are checked by people first, so one comment never changes the AI for everyone at once.</p>
      </>
    ),
  },
  {
    title: 'Give feedback on Risk AI',
    media: { type: 'video', file: 'give-feedback.mp4', alt: 'The Risk AI page with a small window: "How can we improve Risk AI?", a text field and a Submit button.' },
    what: (
      <>
        <p>The Risk AI page has a Give feedback button. It opens a small window with one open question, "How can we improve Risk AI?", a text field and Submit. After Submit, a short animation and a thank-you show the note was sent to the AI team.</p>
      </>
    ),
    why: (
      <>
        <p>Thumbs and corrections are about one answer in one case. Some ideas are bigger, for example "show where each signal comes from". One open question keeps them in one place for the AI team.</p>
      </>
    ),
  },
]

// The brief's four action names next to the names used in the tool, on the same two columns as "What it does" and "Why".
// When the block scrolls into view, each old name gets crossed out, the arrow slides in and the new button appears, row by row.
const renames: [string, string][] = [
  ['Approve', 'Mark as safe'],
  ['Reject', 'Confirm fraud'],
  ['Escalate to specialist', 'Send to specialist'],
  ['Request more data', 'Ask the customer'],
]

function ActionNames() {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const btn = 'flex h-10 w-72 items-center justify-center rounded-8 border px-4 text-14 font-medium whitespace-nowrap max-lg:w-full'
  const move = 'transition duration-500 ease-out motion-reduce:transition-none'
  return (
    <div ref={ref} className="grid grid-cols-2 gap-x-8 gap-y-3">
      <p className="text-13 text-muted">In the brief</p>
      <p className="text-13 text-muted">In the tool</p>
      {renames.map(([from, to], k) => {
        const at = (ms: number) => ({ transitionDelay: `${k * 300 + ms}ms` })
        return (
          <Fragment key={from}>
            <div className="flex items-center gap-3">
              <span className={cx(btn, move, 'border-line-strong', on ? 'text-faint' : 'text-ink')} style={at(0)}>
                <span className="relative">
                  {from}
                  {/* the line that crosses the old name out */}
                  <span className={cx('absolute inset-x-0 top-1/2 h-px origin-left bg-muted', move, on ? 'scale-x-100' : 'scale-x-0')} style={at(0)} />
                </span>
              </span>
              <span className="flex flex-1 justify-center">
                <ArrowRight className={cx('size-5 text-muted', move, on ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0')} style={at(350)} aria-hidden="true" />
              </span>
            </div>
            <span className={cx(btn, move, 'border-line-strong bg-white text-ink shadow-sm', on ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-1 scale-95 opacity-0')} style={at(550)}>
              {to}
            </span>
          </Fragment>
        )
      })}
    </div>
  )
}

export function Notes() {
  return (
    <div className="min-h-screen overflow-x-clip">

      <NotesHero />

      <main className="mx-auto max-w-240 px-8 pt-24 pb-24 max-lg:px-5 max-lg:pt-16">
        <div className="space-y-32 max-lg:space-y-20">
          <Task />
          <Approach />
          <Research />
          <UserFlow />
        </div>

        <div className="relative mt-32 flex items-start justify-between gap-8 max-lg:mt-20 max-lg:flex-col">
          {/* the hero's studio at the hero's size (so its white light looks the same), mirrored to come in from the right edge */}
          <div className="notes-cameo-glow pointer-events-none absolute top-1/2 right-[calc(50%-50vw)] -z-10 h-screen w-[85vw]" style={{ transform: 'translateY(-50%) scaleX(-1)' }}>
            <AiBackdrop className="size-full" pace={0.15} />
          </div>
          <div>
            <p className="text-13 text-muted">UX decisions</p>
            <h2 className="mt-1 text-32 font-medium max-lg:text-24">Design decisions</h2>
            <p className="mt-3 max-w-120 text-16 text-ink-2 max-lg:text-14">The main parts of the case review tool: what each part does and why I designed it this way.</p>
          </div>
          <AiCameo />
        </div>

        <div className="mt-16 space-y-24 max-lg:mt-10 max-lg:space-y-16">
          {notes.map((n, i) => (
            <section key={n.title}>
              {n.group && (
                <div className="mb-24 max-lg:mb-16">
                  {n.group.tag && <Tag>{n.group.tag}</Tag>}
                  <h2 className={cx('text-32 font-medium max-lg:text-24', n.group.tag && 'mt-3')}>{n.group.title}</h2>
                  <div className="mt-3 max-w-180 space-y-3 text-16 text-ink-2 max-lg:text-14">{n.group.text}</div>
                  {n.group.ways && (
                    <ol className="mt-10 grid grid-cols-2 gap-6 max-lg:mt-8 max-lg:grid-cols-1 max-lg:gap-4">
                      {n.group.ways.map((w, k) => (
                        <li key={w.title} className="notes-card relative overflow-hidden rounded-[16px] border border-line p-6">
                          <span className="tnum absolute top-3 right-5 text-[56px] leading-none font-medium text-line-strong/70">{String(k + 1).padStart(2, '0')}</span>
                          <span className="flex size-10 items-center justify-center rounded-full bg-canvas shadow-sm"><w.icon className="size-4.5 text-ink-2" /></span>
                          <h3 className="mt-6 text-16 font-medium">{w.title}</h3>
                          <p className="mt-2 max-w-90 text-14 text-ink-2">{w.text}</p>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
              <p className="tnum flex items-center gap-2 text-13 text-muted">{String(i + 1).padStart(2, '0')}{n.tag && <Tag>{n.tag}</Tag>}</p>
              <h2 className="mt-1 text-24 font-medium max-lg:text-20">{n.title}</h2>
              {n.media && (
                <figure className="mt-6 overflow-hidden rounded-8 border border-line">
                  {n.media.type === 'video' ? (
                    <video src={media(n.media.file)} aria-label={n.media.alt} autoPlay muted loop playsInline className="block w-full" />
                  ) : (
                    <img src={media(n.media.file)} alt={n.media.alt} className="block w-full" />
                  )}
                </figure>
              )}
              {n.visual && <div className="mt-6">{n.visual}</div>}
              <dl className="mt-8 grid grid-cols-2 gap-8 text-14 max-lg:mt-6 max-lg:grid-cols-1 max-lg:gap-6">
                {([['What it does', n.what], ['Why', n.why]] as [string, ReactNode][]).map(([label, body]) => (
                  <div key={label as string}>
                    <dt className="text-13 font-medium">{label}</dt>
                    <dd className="mt-2 space-y-3 text-ink-2">{body}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <div className="mt-32 max-lg:mt-20"><Adaptive /></div>
        <div className="mt-32 max-lg:mt-20"><Deliverables /></div>
        <Closing />
      </main>
    </div>
  )
}
