import type { ReactNode } from 'react'
import { go } from '../lib/store'

// Design decisions page for reviewers: each part of the tool, what it does, and why.
const media = (file: string) => `${import.meta.env.BASE_URL}notes/${file}`

type Note = {
  title: string
  media: { type: 'video' | 'image'; file: string; alt: string }
  what: ReactNode
  why: ReactNode
  idea: ReactNode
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
    media: { type: 'image', file: 'status-cards.png', alt: 'Four cards above the table: Open, Waiting, Closed and All, each with a count.' },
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
    title: 'Correcting the AI with comments',
    media: { type: 'video', file: 'correct-ai.mp4', alt: 'A reviewer comments on the "3 different IP addresses" signal; the AI re-checks, crosses out the old text and the risk score moves from 91 to 87.' },
    what: (
      <>
        <p>The reviewer can comment on any line of the AI summary or on any signal, the way you comment on a document. They write what is wrong and press Send. The AI checks the case again and updates its explanation: the old text is crossed out, the new text appears next to it, and the risk score moves to the new value with one line on why it changed.</p>
        <p>The reviewer still makes the decision. The AI only updates its suggestion. The reviewer also chooses where the correction goes: only this case, or also to the AI team as a lesson. Every correction is saved in the Case log.</p>
      </>
    ),
    why: (
      <>
        <p>AI can be wrong. It can give a wrong explanation or a wrong suggestion. A reviewer often knows something the AI doesn't, for example that one of the "new" IP addresses is the customer's usual one. Without a place to say that, the reviewer either follows the AI or ignores it, and the AI never learns.</p>
        <p>Commenting right where the AI is wrong makes feedback fast and specific, and it keeps the person in charge of the decision. Corrections sent to the AI team are checked by people first, so one comment never changes the AI for everyone at once.</p>
      </>
    ),
    idea: <p>How I work with AI every day. I build with Claude Code, and when it creates a document for me, I can leave a comment right inside it, press send, and Claude updates the document straight away. I wanted the same feeling here: correct the AI where it's wrong and see the result immediately.</p>,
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
              <p className="tnum text-13 text-muted">{String(i + 1).padStart(2, '0')}</p>
              <h2 className="mt-1 text-24 font-medium">{n.title}</h2>
              <figure className="mt-6 overflow-hidden rounded-8 border border-line">
                {n.media.type === 'video' ? (
                  <video src={media(n.media.file)} aria-label={n.media.alt} autoPlay muted loop playsInline className="block w-full" />
                ) : (
                  <img src={media(n.media.file)} alt={n.media.alt} className="block w-full" />
                )}
              </figure>
              <dl className="mt-8 grid grid-cols-3 gap-8 text-14">
                {[['What it does', n.what], ['Why', n.why], ['Idea from', n.idea]].map(([label, body]) => (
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
