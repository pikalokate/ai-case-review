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
  /** A video or screenshot, or a small coded visual instead. half: a small panel shown one column wide. */
  media?: { type: 'video' | 'image'; file: string; alt: string; half?: boolean }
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
    group: {
      title: 'The AI can be wrong: four ways to catch it and teach it',
      tag: 'Bonus task',
      text: <p>The brief asks how reviewers can give feedback to improve the AI. The AI can make mistakes, so reviewers need easy ways to see them, fix them and tell the AI team. I gave them four, starting with the one that helps the AI most. Each one is shown below, in the same order.</p>,
      ways: [
        { title: 'Correct the AI', text: 'On any line or signal. Fix the AI right where it is wrong and see the case update.', icon: PenLine },
        { title: 'Was the AI right?', text: 'When making a decision: Right, Partly or Wrong, with quick reasons like "Score too high" or "Missed a safe signal".', icon: CircleCheck },
        { title: 'Thumbs up or down', text: 'On every AI answer. One click to say if the reviewer is happy with it.', icon: ThumbsUp },
        { title: 'Give feedback', text: 'On the Risk AI page. One open question for bigger ideas.', icon: MessageCircle },
      ],
    },
    title: 'Correcting the AI',
    media: { type: 'video', file: 'correct-ai.mp4', alt: 'The Risk AI chat next to the "3 different IP addresses" signal: the reviewer\'s note, the AI\'s answer, and chips showing the signal, summary and risk score that changed.' },
    what: (
      <>
        <p>Next to every signal there is a Correct button, and every line of the AI summary can be clicked. It opens a small Risk AI chat right there. The reviewer writes what the AI got wrong, for example "Berlin is the customer's usual IP", and sends it.</p>
        <p>Risk AI works on it for a moment and then updates the case straight away: the wrong line is crossed out with the new text next to it, the signal's points and the risk score change, and if the change is big enough, the main AI suggestion changes too (for example from Confirm fraud to Send to specialist). Everything that changed glows for a moment, the chat lists the changes, and Undo puts the case back.</p>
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
    title: 'Was the AI right?',
    media: { type: 'image', file: 'was-ai-right.webp', half: true, alt: 'At the end of a decision: "Was the AI right?" with Right, Partly and Wrong, and quick reasons like "Score too high".' },
    what: (
      <>
        <p>Every decision panel ends with one optional question: "Was the AI right?" The reviewer picks Right, Partly or Wrong, then quick reasons appear, for example "Score too high", "Missed a safe signal" or "Right risk, wrong reason".</p>
        <p>The answer is saved with the decision in the Case log, and goes to the AI team.</p>
      </>
    ),
    why: (
      <>
        <p>At the moment of the decision the reviewer knows the whole case, so this is the best time to say if the AI got it right. It takes one or two clicks and never blocks the decision.</p>
        <p>Over many cases, the answers show how often reviewers overturn the AI and why, so the AI team knows what to fix first.</p>
      </>
    ),
  },
  {
    title: 'Thumbs up or down on every AI answer',
    media: { type: 'video', file: 'ai-rating.mp4', alt: 'Small thumbs next to "AI suggests" and "Why the AI flagged this"; a thumbs down opens "What was the issue?" with quick answers and a note.' },
    what: (
      <>
        <p>Every AI answer has small thumbs up and down: the AI suggestion and the "Why the AI flagged this" summary. One click is enough.</p>
        <p>A thumbs down opens a small window, "What was the issue?", with three quick answers (Wrong facts or numbers, Wrong suggested action, Hard to understand) plus Other, and an optional field for more detail. The reviewer can also just close it: the thumbs down still counts. Every rating is saved in the Case log.</p>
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
    title: 'Give feedback on Risk AI',
    media: { type: 'video', file: 'give-feedback.mp4', alt: 'The Risk AI page with a small window: "How can we improve Risk AI?", a text field and a Submit button.' },
    what: (
      <>
        <p>The Risk AI page has a Give feedback button. It opens a small window with one open question, "How can we improve Risk AI?", a text field, Attach file for a screenshot, and Submit. After Submit, a short animation and a thank-you show the note was sent to the AI team.</p>
      </>
    ),
    why: (
      <>
        <p>Thumbs and corrections are about one answer in one case. Some ideas are bigger, for example "show where each signal comes from". One open question keeps them in one place for the AI team.</p>
      </>
    ),
  },
  {
    title: 'The Risk AI page',
    tag: 'Bonus',
    media: { type: 'video', file: 'risk-ai-page.mp4', alt: 'The Risk AI page with its moving AI band: what it does, your preferences, Risk AI settings, and the model in use.' },
    what: (
      <>
        <p>One page for the AI itself. It says what Risk AI does, in plain words.</p>
        <p>It holds the settings: thumbs for each reviewer, and for the team, how careful suggestions are and closing very low-risk cases by itself. It shows how Risk AI learns and which version is in use, and it has the Give feedback button.</p>
      </>
    ),
    why: <p>Reviewers trust the AI more when they can see what it does, how it learns and what they can control.</p>,
  },
]

// What the brief asked, and how the tool answers each point. Videos and screenshots come from the prototype.
type BriefMedia = { type: 'video' | 'image'; file: string; alt: string; narrow?: boolean; width?: string }
// pairs: each picture with the text about it, one after another (picture, text, picture, text).
type BriefItem = { ask: string; tag?: string; stack?: boolean; after?: boolean; media?: BriefMedia[]; pairs?: { media: BriefMedia; text: ReactNode }[]; visual?: ReactNode; how?: ReactNode; why?: ReactNode; }

const BRIEF: BriefItem[] = [
  {
    ask: 'View and manage a queue of AI-generated cases',
    pairs: [
      {
        media: { type: 'video', file: 'status-cards.mp4', alt: 'Clicking the Waiting, Closed, All and Open cards above the table; the table follows. Urgent rows have a red dot.' },
        text: (
          <>
            <p>The Cases table puts the most urgent cases on top. Urgency comes from the risk score and the time left: urgent rows get a red dot, and high scores and short times are red.</p>
            <p>Four cards above the table, Open, Waiting, Closed and All, show how many cases there are and filter the table in one click. Open is selected first, because it is the work to do now.</p>
          </>
        ),
      },
      {
        media: { type: 'video', file: 'filters.mp4', alt: 'The Filters panel with sections and checkboxes; chosen filters appear as tags under the search.' },
        text: <p>One Filters button opens sections for Status, Priority, Risk level, Reason, Assigned to and AI confidence. Chosen filters show as small tags under the search, so nobody wonders why rows are missing.</p>,
      },
      {
        media: { type: 'image', file: 'case-nav.webp', alt: 'The top of a case: "Cases / C007" on the left, "2 of 9" with previous and next arrows on the right.' },
        text: (
          <>
            <p>Inside a case, arrows at the top go to the previous or next case, from the most urgent to the least, so the reviewer doesn't need to go back to the table. Opened from Assigned to me, they move only through the reviewer's own cases.</p>
            <p>After a decision, the next most urgent case opens by itself. A short message says what was done and which case opened, with Undo in case of a mistake.</p>
          </>
        ),
      },
    ],
    why: (
      <>
        <p>Every working day starts here. A reviewer needs to see at once what is urgent and how much work there is, and make a long list shorter, fast.</p>
        <p>Waiting groups the cases where we wait for someone else: the customer or a specialist team.</p>
      </>
    ),
  },
  {
    ask: 'Open and review a case in detail',
    media: [{ type: 'image', file: 'brief-case.webp', alt: 'Case C003 on the Overview tab: big tiles for the risk score, AI confidence, money at risk and time left, the AI summary, the findings, and the details panel on the right.' }],
    how: (
      <>
        <p>A case opens on the Overview tab. It keeps only what helps choose an action: big tiles for the risk score, how sure the AI is, the money at risk and the time left, then the AI summary and the main findings, with the points behind the score.</p>
        <p>The other tabs hold the details, in the order a reviewer needs them:</p>
        <ul className="space-y-1">
          {[
            ['Transactions', 'every payment in the case.'],
            ['Customer activity', 'logins, new devices and changes to contact details.'],
            ['Documents', 'everything the customer already sent, with dates. It sits right before the decision, so the reviewer sees what was already asked and never asks for it twice.'],
            ['Fraud cluster', 'other accounts with the same pattern, when the AI found a match.'],
            ['Case log', 'every action, AI correction and change on the case: who did it and when.'],
          ].map(([k, v]) => (
            <li key={k} className="flex gap-2"><span className="mt-2.5 size-1 shrink-0 rounded-full bg-muted" /><span><strong className="font-medium text-ink">{k}:</strong> {v}</span></li>
          ))}
        </ul>
        <p>A panel on the right stays on every tab: the status, if the case is urgent, who has it, and the customer's main details.</p>
      </>
    ),
    why: <p>Everything for one decision is on one page, in the order a reviewer reads it: the answer first, then the proof. Most cases can be decided from the Overview alone.</p>,
  },
  {
    ask: 'Take a decision: approve, reject, escalate or request more data',
    visual: <ActionNames still />,
    after: true,
    media: [{ type: 'image', file: 'brief-suggest.webp', alt: '"AI suggests: Confirm fraud" with the reason, and the four action buttons with the suggested one marked by the AI star.', width: 'max-w-188' }],
    how: (
      <>
        <p>The four actions are always in the same place and order. I named each button by what it does: Mark as safe, Confirm fraud, Send to specialist and Ask the customer.</p>
        <p>Risk AI suggests one action, marked with the AI star, and says why. What happens inside each action is in the next section.</p>
      </>
    ),
    why: (
      <>
        <p>Approve and Reject were not clear to me. Approve what: that the case is fraud, or that it is safe? Reject could also mean rejecting the AI's flag, which is the opposite.</p>
        <p>In fraud work a wrong click can block a real customer or let a fraudster go. Names that say the result leave no room for that mistake.</p>
      </>
    ),
  },
]

function Brief() {
  return (
    <section>
      <p className="text-13 text-muted">The brief</p>
      <h2 className="mt-1 text-32 font-medium max-lg:text-24">What the brief asked, and how I did it</h2>
      <p className="mt-3 max-w-180 text-16 text-ink-2 max-lg:text-14">The brief listed what reviewers must be able to do. Here is each point and how the tool answers it.</p>
      <div className="mt-16 space-y-24 max-lg:mt-10 max-lg:space-y-16">
        {BRIEF.map((b, i) => (
          <section key={b.ask}>
            <p className="tnum flex items-center gap-2 text-13 text-muted">{String(i + 1).padStart(2, '0')} · From the brief{b.tag && <Tag>{b.tag}</Tag>}</p>
            <h3 className="mt-1 text-24 font-medium max-lg:text-20">“{b.ask}”</h3>
            {b.visual && <div className="mt-6">{b.visual}</div>}
            {b.pairs && (
              <div className="mt-6 space-y-12 max-lg:space-y-10">
                {b.pairs.map((pair) => (
                  <div key={pair.media.file}>
                    <figure className="overflow-hidden rounded-8 border border-line">
                      {pair.media.type === 'video' ? (
                        <video src={media(pair.media.file)} aria-label={pair.media.alt} autoPlay muted loop playsInline className="block w-full" />
                      ) : (
                        <img src={media(pair.media.file)} alt={pair.media.alt} className="block w-full" loading="lazy" />
                      )}
                    </figure>
                    <div className="mt-6 max-w-180 space-y-3 text-14 text-ink-2">{pair.text}</div>
                  </div>
                ))}
              </div>
            )}
            {b.media && !b.after && (
              <div className={cx('mt-6 grid gap-4', b.media.length > 1 && !b.stack && 'grid-cols-2 max-lg:grid-cols-1')}>
                {b.media.map((m) => (
                  <figure key={m.file} className="self-start overflow-hidden rounded-8 border border-line">
                    {m.type === 'video' ? (
                      <video src={media(m.file)} aria-label={m.alt} autoPlay muted loop playsInline className="block w-full" />
                    ) : (
                      <img src={media(m.file)} alt={m.alt} className="block w-full" loading="lazy" />
                    )}
                  </figure>
                ))}
              </div>
            )}
            <dl className={cx('mt-8 grid gap-8 text-14 max-lg:mt-6 max-lg:grid-cols-1 max-lg:gap-6', !!b.why && !!b.how && 'grid-cols-2', b.pairs && 'mt-12 max-lg:mt-10')}>
              {([...(b.how ? [['How I did it', b.how]] : []), ...(b.why ? [['Why', b.why]] : [])] as [string, ReactNode][]).map(([label, body]) => (
                <div key={label}>
                  <dt className="text-13 font-medium">{label}</dt>
                  <dd className="mt-2 max-w-180 space-y-3 text-ink-2">{body}</dd>
                </div>
              ))}
            </dl>
            {b.media && b.after && (
              <div className={cx('mt-8 grid gap-6', b.media.length > 1 && !b.stack && 'grid-cols-2 max-lg:grid-cols-1')}>
                {b.media.map((m) => (
                  // a narrow panel keeps its real size instead of stretching to the full width
                  <figure key={m.file} className={cx('self-start overflow-hidden rounded-8 border border-line', m.narrow && 'w-full max-w-110', m.width && cx('w-full', m.width))}>
                    {m.type === 'video' ? (
                      <video src={media(m.file)} aria-label={m.alt} autoPlay muted loop playsInline className="block w-full" />
                    ) : (
                      <img src={media(m.file)} alt={m.alt} className="block w-full" loading="lazy" />
                    )}
                  </figure>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </section>
  )
}

// The four decision panels, one after another: when each one is used, how it works and why.
type ActionNote = { name: string; file: string; alt: string; when: ReactNode; how: ReactNode; why: ReactNode; extra?: ReactNode }

const ACTIONS: ActionNote[] = [
  {
    name: 'Mark as safe',
    file: 'action-safe.webp',
    alt: 'Mark as safe on a 91% case: an orange warning that the score is high, and three reasons to choose from, plus Other.',
    when: <p>The reviewer is sure the case is not fraud. The held payment is released and the customer is not told about the review.</p>,
    how: (
      <>
        <p>When the risk score is high (60% or more), an orange warning says the case may not be safe, and the reviewer has to pick a reason: the customer confirmed it, the customer is travelling or moved, or an expected large payment. Other opens a line for their own words, and typing there is optional.</p>
        <p>When the score is low, no reason is needed.</p>
      </>
    ),
    why: <p>Going against a high score is the riskiest mistake, so it should take a moment of thought and leave a reason in the Case log. Easy cases stay fast.</p>,
  },
  {
    name: 'Confirm fraud',
    file: 'action-fraud.webp',
    alt: 'Confirm fraud on case C003: the choice between Block the account and Keep the account open, and "Are you sure?" at the bottom.',
    when: <p>The reviewer is sure it is fraud. The case closes as fraud, pending payments are cancelled and the customer gets a message to contact support.</p>,
    how: (
      <>
        <p>The reviewer chooses what happens to the account: Block the account, or Keep the account open and only cancel the payments. Nothing is chosen at first, and the button waits until they pick one.</p>
        <p>When the risk score is low (under 40%), a red warning shows at the top: "The risk score is low. Only confirm fraud if you found clear signs of it." With a high score, like here, there is no warning.</p>
        <p>This is the only action that asks twice: "Are you sure?"</p>
      </>
    ),
    why: (
      <>
        <p>Blocking an account is a big step for a real customer: they lose access to their money. My research showed that many flagged cases turn out not to be fraud, so the person decides if the account is blocked, not the AI. That is why nothing is chosen in advance.</p>
      </>
    ),
  },
  {
    name: 'Send to specialist',
    file: 'action-specialist.webp',
    alt: 'Send to specialist: Fraud specialists picked by Risk AI with the AI star, and the message Risk AI wrote from the strongest signals.',
    when: <p>The case needs a deeper check than the queue allows, for example a fraud cluster or money laundering. It moves to that team and leaves the reviewer's list.</p>,
    how: (
      <>
        <p>When it is clear which team fits, Risk AI picks it and marks it with the AI star. For Alex K., who matches a known fraud cluster, that is Fraud specialists.</p>
        <p>Risk AI also writes the message from the strongest signals. It is only about the case, with no greeting or signature: the case, the sender and the history travel with it. The reviewer can pick another team and change the text.</p>
      </>
    ),
    why: <p>Choosing the team and writing a summary are slow, repeated work. The AI does them in a second, and the reviewer only checks.</p>,
  },
  {
    name: 'Ask the customer',
    file: 'action-ask.webp',
    alt: 'Ask the customer: the questions Risk AI ticked, Already collected documents, Answer within 48 hours, and the message Risk AI wrote with an explanation for each question.',
    when: <p>The case can't be decided without the customer, for example to confirm a trip or where money came from.</p>,
    how: (
      <>
        <p>Risk AI ticks the questions it needs, marked with the AI star, and the reviewer can add or remove any. Documents the customer already sent are listed under Already collected, so they are not asked for twice (see research point 06).</p>
        <p>The message explains each question in plain words, with examples of what to send: "a plane or train ticket, a boarding pass or a hotel booking". The reviewer picks how long the customer has: 24 hours, 48 hours or 7 days. With no answer by then, the case comes back to the queue by itself.</p>
      </>
    ),
    why: <p>Customers send the right thing the first time when they know exactly what is needed, and the case doesn't stay stuck when they don't answer.</p>,
    // How the AI learns from its own messages (for the customer and the specialist): a small card under this action.
    extra: (
      <div className="notes-card-light rounded-8 border border-line p-5">
        <h4 className="flex items-center gap-2 text-14 font-medium"><PenLine className="size-4 text-ink-2" />The AI learns from how its messages are used</h4>
        <div className="mt-2 space-y-3 text-14 text-ink-2">
          <p>The messages to the customer and to the specialist are written by Risk AI and follow the reviewer's choices: tick another question and the message changes. Once the reviewer edits the text, it stays theirs, and "Use the AI text again" brings the AI version back.</p>
          <p>The Case log saves whether the AI message was sent as written or edited. Over many cases, that shows the AI team how good the AI's writing is and where reviewers keep fixing it.</p>
        </div>
      </div>
    ),
  },
]

function Actions() {
  return (
    <section>
      <p className="text-13 text-muted">The decision</p>
      <h2 className="mt-1 text-32 font-medium max-lg:text-24">Inside the four actions</h2>
      <div className="mt-3 max-w-180 space-y-3 text-16 text-ink-2 max-lg:text-14">
        <p>Each action opens a panel next to the case. Inside, Risk AI does the slow parts: it picks the team, ticks the questions and writes the messages. The reviewer can change all of it and still makes the call.</p>
        <p>All four panels follow the same pattern:</p>
        <ul className="space-y-1">
          {[
            'The title, and one line on what will happen.',
            'A warning only when the reviewer goes against the AI.',
            'Big steps for the customer, like blocking an account, are never chosen in advance. The button waits until the reviewer decides.',
            'The same question at the end: "Was the AI right?"',
          ].map((t) => (
            <li key={t} className="flex gap-2"><span className="mt-2.5 size-1 shrink-0 rounded-full bg-muted" />{t}</li>
          ))}
        </ul>
      </div>
      <div className="mt-16 space-y-24 max-lg:mt-10 max-lg:space-y-16">
        {ACTIONS.map((a, i) => (
          <section key={a.name} className="grid grid-cols-[minmax(0,26rem)_1fr] items-start gap-10 max-lg:grid-cols-1 max-lg:gap-6">
            <figure className="overflow-hidden rounded-8 border border-line">
              <img src={media(a.file)} alt={a.alt} className="block w-full" loading="lazy" />
            </figure>
            <div className="text-14">
              <p className="tnum text-13 text-muted">{String(i + 1).padStart(2, '0')}</p>
              <h3 className="mt-1 text-24 font-medium max-lg:text-20">{a.name}</h3>
              <dl className="mt-6 space-y-6">
                {([['When', a.when], ['How it works', a.how], ['Why', a.why]] as [string, ReactNode][]).map(([label, body]) => (
                  <div key={label}>
                    <dt className="text-13 font-medium">{label}</dt>
                    <dd className="mt-2 space-y-3 text-ink-2">{body}</dd>
                  </div>
                ))}
              </dl>
              {a.extra && <div className="mt-8">{a.extra}</div>}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}

// The brief's four action names next to the names used in the tool, on the same two columns as "What it does" and "Why".
// When the block scrolls into view, each old name gets crossed out, the arrow slides in and the new button appears, row by row.
const renames: [string, string][] = [
  ['Approve', 'Mark as safe'],
  ['Reject', 'Confirm fraud'],
  ['Escalate to specialist', 'Send to specialist'],
  ['Request more data', 'Ask the customer'],
]

function ActionNames({ still = false }: { still?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(still)
  useEffect(() => {
    const el = ref.current
    if (!el || still) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [still])
  const btn = 'flex h-10 w-72 items-center justify-center rounded-8 border px-4 text-14 font-medium whitespace-nowrap max-lg:w-full max-lg:px-2'
  const move = still ? '' : 'transition duration-500 ease-out motion-reduce:transition-none'
  return (
    <div ref={ref} className="grid grid-cols-2 gap-x-8 gap-y-3 max-lg:grid-cols-[auto_1fr] max-lg:gap-x-3">
      <p className="text-13 text-muted">In the brief</p>
      <p className="text-13 text-muted">In the tool</p>
      {renames.map(([from, to], k) => {
        const at = (ms: number) => ({ transitionDelay: `${k * 300 + ms}ms` })
        return (
          <Fragment key={from}>
            <div className="flex items-center gap-3 max-lg:gap-2">
              <span className={cx(btn, move, 'border-line-strong max-lg:w-auto max-lg:flex-1', on ? 'text-faint' : 'text-ink')} style={at(0)}>
                <span className="relative">
                  {from}
                  {/* the line that crosses the old name out */}
                  <span className={cx('absolute inset-x-0 top-1/2 h-px origin-left bg-muted', move, on ? 'scale-x-100' : 'scale-x-0')} style={at(0)} />
                </span>
              </span>
              <span className="flex flex-1 justify-center max-lg:flex-none">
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

// Notes outside the AI group are numbered 01, 02…; notes in the group match its cards: "Way 1 of 4" and on.
const groupAt = notes.findIndex((n) => n.group?.ways)
const ways = notes[groupAt]?.group?.ways?.length ?? 0
const label = (i: number) => (groupAt >= 0 && i >= groupAt && i < groupAt + ways ? `Way ${i - groupAt + 1} of ${ways}` : String(groupAt >= 0 && i >= groupAt + ways ? i + 1 - ways : i + 1).padStart(2, '0'))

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
          <Brief />
          <Actions />
        </div>

        <div className="relative mt-32 flex items-start justify-between gap-8 max-lg:mt-20 max-lg:flex-col">
          {/* the hero's studio at the hero's size (so its white light looks the same), mirrored to come in from the right edge */}
          <div className="notes-cameo-glow pointer-events-none absolute top-1/2 right-[calc(50%-50vw)] -z-10 h-screen w-[85vw]" style={{ transform: 'translateY(-50%) scaleX(-1)' }}>
            <AiBackdrop className="size-full" pace={0.15} />
          </div>
          <div>
            <p className="text-13 text-muted">Beyond the brief</p>
            <h2 className="mt-1 text-32 font-medium max-lg:text-24">More I explored</h2>
            <p className="mt-3 max-w-120 text-16 text-ink-2 max-lg:text-14">More parts of the tool beyond the brief: what each one does and why I designed it this way.</p>
          </div>
          <AiCameo />
        </div>

        <div className="mt-16 space-y-24 max-lg:mt-10 max-lg:space-y-16">
          {notes.map((n, i) => (
            <section key={n.title}>
              {n.group && (
                <div id={n.group.ways ? 'ai-feedback' : undefined} className="mb-24 scroll-mt-20 max-lg:mb-16">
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
              <p className="tnum flex items-center gap-2 text-13 text-muted">{label(i)}{n.tag && <Tag>{n.tag}</Tag>}</p>
              <h2 className="mt-1 text-24 font-medium max-lg:text-20">{n.title}</h2>
              {n.media && (
                <figure className={cx('mt-6 overflow-hidden rounded-8 border border-line', n.media.half && 'w-[calc(50%-16px)] max-lg:w-full')}>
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
