import type { ReactNode } from 'react'
import { cx } from '../components/ui'
import { go } from '../lib/store'

// Design decisions page for reviewers: each part of the tool, what it does, and why.
const media = (file: string) => `${import.meta.env.BASE_URL}notes/${file}`

type Note = {
  /** Starts a group of notes with a short intro. */
  group?: { title: string; text: ReactNode }
  title: string
  media: { type: 'video' | 'image'; file: string; alt: string }
  what: ReactNode
  why: ReactNode
  /** Only when the idea really came from somewhere worth naming. */
  idea?: ReactNode
}

const notes: Note[] = [
  {
    title: 'Assigning cases',
    media: { type: 'video', file: 'assign.mp4', alt: 'Clicking "Unassigned" opens a list of reviewers; picking one puts the case in review.' },
    what: (
      <>
        <p>Every case shows who is working on it. Click the name, or "Unassigned", to pick someone from the team. The case moves to "In review", and the Case log records who assigned it and when.</p>
        <p>The sidebar has two views of the same table. <strong className="font-medium text-ink">Cases</strong> shows every case on the platform, so a team lead can see all the work and share it out. <strong className="font-medium text-ink">Assigned to me</strong> shows only my own cases, the ones I need to decide, so a reviewer can start the day from their own list.</p>
      </>
    ),
    why: (
      <>
        <p>Many reviewers work in the same queue at the same time. Without a clear owner, two people can open the same case, or an urgent case can wait because everyone thinks someone else has it.</p>
        <p>Reviewers can take a case for themselves. A team lead with admin rights can also give a case to a teammate, for example when someone has too many cases or a case needs more experience.</p>
      </>
    ),
    idea: <p>Linear: an assignee on every issue, and "My issues" in the sidebar.</p>,
  },
  {
    title: 'Status cards above the table',
    media: { type: 'video', file: 'status-cards.mp4', alt: 'Clicking the Waiting, Closed, All and Open cards above the table; the table follows.' },
    what: <p>Four cards (Open, Waiting, Closed and All) with a count each. Clicking a card filters the same table, so there are no separate pages to jump between.</p>,
    why: (
      <>
        <p>The counts show the workload at a glance. Open comes first and is selected by default, because it is the work to do now.</p>
        <p>Waiting groups the cases where we wait for someone else: the customer (Waiting for data) or a specialist team (Escalated).</p>
      </>
    ),
    idea: <p>Stripe: quick-filter cards with counts above its lists, for example in Payments and Radar reviews. I liked how fast it is to switch.</p>,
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
        <p>A reviewer or a lead needs to cut a long queue fast, for example "Pending + High risk" to find urgent work nobody has taken.</p>
        <p>The tags keep active filters visible, so nobody wonders why rows are missing. The panel and tags are one component, so any new list (like Customers) gets the same filters by adding a section.</p>
      </>
    ),
    idea: <p>A filter pattern I designed before for a payments product: one button, sections with checkboxes, tags under the toolbar.</p>,
  },
  {
    group: {
      title: 'Three ways reviewers help the AI get better',
      text: (
        <>
          <p>The brief asks how reviewers can give feedback to improve the AI. I gave them three ways, from the quickest to the deepest:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong className="font-medium text-ink">Thumbs up or down</strong> on every AI answer: a one-click check if the reviewer is happy with it.</li>
            <li><strong className="font-medium text-ink">Correct</strong> on any line or signal: fix the AI right where it is wrong and see the case update.</li>
            <li><strong className="font-medium text-ink">Give feedback</strong> on the Risk AI page: an open question for bigger ideas.</li>
          </ul>
          <p>Together they show if reviewers trust the AI, where exactly it is wrong, and what to improve next. Corrections can also go to the AI team as lessons, so the AI keeps learning from real cases.</p>
        </>
      ),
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
        <p>Quick answers make a thumbs down useful without typing. The note is there for reviewers who have time to say more.</p>
      </>
    ),
    idea: <p>AI chat tools like ChatGPT and Claude: thumbs under every answer, and a short "what went wrong" form after a thumbs down.</p>,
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
        <p>Correcting right where the AI is wrong makes feedback fast and specific, and seeing the case update at once shows the AI listened. The decision always stays with the reviewer. Lessons are checked by people first, so one comment never changes the AI for everyone at once.</p>
      </>
    ),
    idea: <p>How I work with AI every day. I build with Claude Code, and when it writes a document for me, I can comment right inside it and Claude updates the document straight away. I wanted the same feeling here: correct the AI where it is wrong and see the result immediately.</p>,
  },
  {
    title: 'Give feedback on Risk AI',
    media: { type: 'video', file: 'give-feedback.mp4', alt: 'The Risk AI page with a small window: "How can we improve Risk AI?", a text field and a Submit button.' },
    what: (
      <>
        <p>The Risk AI page has a Give feedback button. It opens a small window with one open question, "How can we improve Risk AI?", a text field and Submit. After Submit, a short animation and a thank-you confirm the note was sent to the AI team.</p>
      </>
    ),
    why: (
      <>
        <p>Thumbs and corrections are about one answer in one case. Some ideas are bigger, for example "show where each signal comes from". An open question collects them in one place for the AI team.</p>
      </>
    ),
  },
]

export function Notes() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-header px-8 backdrop-blur">
        <span className="text-14 font-medium">Case Review · Design decisions</span>
        <button onClick={() => go('/queue?view=open')} className="text-muted hover:text-ink">Open the prototype →</button>
      </header>

      <main className="mx-auto max-w-240 px-8 pt-16 pb-24">
        <h1 className="text-32 font-medium">Design decisions</h1>
        <p className="mt-3 max-w-180 text-16 text-ink-2">The main parts of the case review tool: what each part does, why I designed it this way, and where the idea came from.</p>

        <div className="mt-16 space-y-24">
          {notes.map((n, i) => (
            <section key={n.title}>
              {n.group && (
                <div className="mb-16 rounded-8 bg-panel p-8">
                  <h2 className="text-24 font-medium">{n.group.title}</h2>
                  <div className="mt-3 max-w-180 space-y-3 text-16 text-ink-2">{n.group.text}</div>
                </div>
              )}
              <p className="tnum text-13 text-muted">{String(i + 1).padStart(2, '0')}</p>
              <h2 className="mt-1 text-24 font-medium">{n.title}</h2>
              <figure className="mt-6 overflow-hidden rounded-8 border border-line">
                {n.media.type === 'video' ? (
                  <video src={media(n.media.file)} aria-label={n.media.alt} autoPlay muted loop playsInline className="block w-full" />
                ) : (
                  <img src={media(n.media.file)} alt={n.media.alt} className="block w-full" />
                )}
              </figure>
              <dl className={cx('mt-8 grid gap-8 text-14', n.idea ? 'grid-cols-3' : 'grid-cols-2')}>
                {([['What it does', n.what], ['Why', n.why], ['Idea from', n.idea]] as [string, ReactNode][]).filter(([, body]) => body).map(([label, body]) => (
                  <div key={label as string}>
                    <dt className="text-13 font-medium">{label}</dt>
                    <dd className="mt-2 space-y-3 text-ink-2">{body}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}
