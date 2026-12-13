// Mock data. All people, merchants, IPs and amounts are invented.
// Editing this file reloads the whole page, so the new data always shows.
import.meta.hot?.accept(() => window.location.reload())
// IPs use documentation ranges (192.0.2.x, 198.51.100.x, 203.0.113.x).

export type Status = 'pending' | 'in_review' | 'waiting' | 'escalated' | 'approved' | 'rejected'
export type Priority = 'urgent' | 'normal'
export type Confidence = 'high' | 'medium' | 'low'

export type Signal = {
  id: string
  title: string
  detail: string
  meaning: string
  points: number // how much this signal adds to the risk score
  direction: 'risk' | 'safe'
}

export type Txn = {
  id: string
  time: string
  merchant: string
  category: string
  amount: number
  ip: string
  location: string
  device: string
  status: 'Completed' | 'Pending' | 'Declined'
  flagged?: boolean
}

export type ActivityItem = {
  time: string
  kind: 'login' | 'payment' | 'ip' | 'device' | 'account' | 'ai'
  text: string
  meta?: string
  flagged?: boolean
}

export type HistoryItem = { time: string; who: string; text: string }

// "Correct the AI": a prepared AI answer for a comment on one signal or one summary line.
// target = a signal id ("s3") or a summary line ("summary:1"). No real AI in the prototype.
export type Fix = {
  target: string
  example: string
  reply: string
  why: string
  signal?: Signal
  summary?: { from: string; to: string }
}

export type Correction = {
  id: number
  target: string
  text: string
  scope: 'case' | 'lesson'
  reply: string
  why: string
  oldRisk: number
  newRisk: number
  oldSignal?: Signal
  newSignal?: Signal
  summary?: { from: string; to: string }
  before: Case
  /** When it was made (ms), so only a fresh change glows on the page. */
  at?: number
}

export type CaseDocument = { name: string; kind: 'id' | 'photo' | 'file'; sent: string; why: string; checked?: boolean; covers?: string }

export type Case = {
  id: string
  user: { name: string; initials: string; id: string; country: string; city: string; accountAge: string; opened: string; email: string; phone: string; kyc: string; plan: string; usualSpend: string }
  risk: number
  confidence: Confidence
  reason: string
  priority: Priority
  status: Status
  hero?: boolean
  createdMinAgo: number // minutes since the AI flagged it
  slaMin: number // target time to decision, in minutes
  assignee?: string
  amountAtRisk: number
  summary: string
  suggested: 'approve' | 'reject' | 'escalate' | 'request'
  suggestedWhy: string
  signals: Signal[]
  missing?: string[]
  team?: string // the specialist team Risk AI would send it to, when that is clear (pre-selected in Send to specialist)
  /** Documents the customer already sent. `covers` links one to a question in "Ask the customer", so it isn't asked again by mistake. */
  documents?: CaseDocument[]
  transactions: Txn[]
  activity: ActivityItem[]
  cluster?: { id: string; name: string; accounts: number; confirmed: number; firstSeen: string; shared: string[]; notShared: string[] }
  history: HistoryItem[]
  fixes?: Fix[]
  corrections?: Correction[]
  /** Thumbs up or down from the reviewer on an AI answer ('suggestion', 'summary'). */
  ratings?: Record<string, 'up' | 'down'>
}

export const ME = { name: 'Nina Ross', initials: 'NR', team: 'Team lead' }

// Reviewers who can be assigned a case (made-up names).
export const TEAM = ['Nina Ross', 'Omar Haddad', 'Lena Fischer', 'Sam Ortiz']

export const cases: Case[] = [
  {
    id: 'C003',
    hero: true,
    user: { name: 'Alex K.', initials: 'AK', id: 'U-48213', country: 'Germany', city: 'Berlin', accountAge: '2 months', opened: '9 Oct 2026', email: 'alex.k@example.com', phone: '+49 30 •••• 2207', kyc: 'ID verified', plan: 'Standard', usualSpend: '€420 / month' },
    risk: 91,
    confidence: 'high',
    reason: 'Suspicious pattern',
    priority: 'urgent',
    status: 'in_review',
    assignee: 'Nina Ross',
    createdMinAgo: 22,
    slaMin: 60,
    amountAtRisk: 14400,
    summary:
      'In the last 24 hours this 2-month-old account made 5 high-value payments from 3 different IP addresses. The pattern matches fraud cluster #F23, where most accounts were confirmed as fraud.',
    suggested: 'reject',
    suggestedWhy: 'Strong match with a known fraud cluster, and the spending is 34× higher than usual.',
    team: 'Fraud specialists',
    signals: [
      { id: 's1', title: 'Matches fraud cluster #F23', detail: '6 of 8 cluster traits match', meaning: 'Accounts in this cluster were confirmed as fraud 82% of the time.', points: 36, direction: 'risk' },
      { id: 's2', title: '5 high-value payments in 24\u00a0h', detail: '€14,400 in total', meaning: 'This is 34× the usual monthly spending for this account.', points: 30, direction: 'risk' },
      { id: 's3', title: '3 different IP addresses', detail: 'Berlin, Amsterdam (hosting), Bucharest', meaning: 'One IP belongs to a hosting provider, often used to hide location.', points: 18, direction: 'risk' },
      { id: 's4', title: 'New account', detail: 'Opened 2 months ago', meaning: 'New accounts have less history to compare with.', points: 14, direction: 'risk' },
      { id: 's5', title: 'Identity verified', detail: 'ID and selfie passed on 9 Oct', meaning: 'Lowers risk a little, but stolen IDs can pass checks.', points: -4, direction: 'safe' },
      { id: 's6', title: '2-step login on', detail: 'Same phone since sign-up', meaning: 'The phone has not changed, so account takeover is less likely.', points: -3, direction: 'safe' },
    ],
    documents: [
      { name: 'ID card', kind: 'id', sent: '9 Oct 2026', why: 'Sign-up check', checked: true },
      { name: 'Selfie', kind: 'photo', sent: '9 Oct 2026', why: 'Sign-up check', checked: true },
      { name: 'Payslip, October', kind: 'file', sent: '21 Nov 2026', why: 'Source of the funds, for an earlier review', checked: true, covers: 'Source of the funds' },
    ],
    transactions: [
      { id: 'T-90412', time: 'Today 09:58', merchant: 'Giftly Cards', category: 'Gift cards', amount: 4200, ip: '192.0.2.140', location: 'Bucharest, RO', device: 'Chrome · Windows', status: 'Pending', flagged: true },
      { id: 'T-90388', time: 'Today 08:41', merchant: 'New recipient', category: 'Bank transfer', amount: 2750, ip: '198.51.100.77', location: 'Amsterdam, NL · hosting', device: 'Chrome · Windows', status: 'Completed', flagged: true },
      { id: 'T-90301', time: 'Today 06:15', merchant: 'Luma Jewellers', category: 'Jewellery', amount: 3100, ip: '198.51.100.77', location: 'Amsterdam, NL · hosting', device: 'Chrome · Windows', status: 'Completed', flagged: true },
      { id: 'T-89977', time: 'Yesterday 23:02', merchant: 'Northcoin Exchange', category: 'Crypto', amount: 1950, ip: '203.0.113.24', location: 'Berlin, DE', device: 'iPhone app', status: 'Completed', flagged: true },
      { id: 'T-89940', time: 'Yesterday 21:37', merchant: 'Voltix Electronics', category: 'Electronics', amount: 2400, ip: '203.0.113.24', location: 'Berlin, DE', device: 'iPhone app', status: 'Completed', flagged: true },
      { id: 'T-88102', time: '3 Dec 18:20', merchant: 'Kiez Supermarkt', category: 'Groceries', amount: 64.3, ip: '203.0.113.24', location: 'Berlin, DE', device: 'iPhone app', status: 'Completed' },
    ],
    activity: [
      { time: 'Today 10:08', kind: 'ai', text: 'AI flagged the account', meta: 'Risk 91 · cluster #F23', flagged: true },
      { time: 'Today 09:58', kind: 'payment', text: '€4,200 at Giftly Cards', meta: 'Pending', flagged: true },
      { time: 'Today 09:55', kind: 'ip', text: 'New IP: 192.0.2.140', meta: 'Bucharest, RO', flagged: true },
      { time: 'Today 08:41', kind: 'payment', text: '€2,750 to a new payee', meta: 'Added 3 min earlier', flagged: true },
      { time: 'Today 06:12', kind: 'login', text: 'Login from a new browser', meta: 'Chrome · Windows', flagged: true },
      { time: 'Today 06:12', kind: 'ip', text: 'New IP: 198.51.100.77', meta: 'Amsterdam, NL · hosting provider', flagged: true },
      { time: 'Yesterday 23:02', kind: 'payment', text: '€1,950 at Northcoin Exchange', meta: 'Crypto' },
      { time: 'Yesterday 21:37', kind: 'payment', text: '€2,400 at Voltix Electronics' },
      { time: '9 Oct', kind: 'account', text: 'Account opened, ID verified', meta: 'iPhone app · Berlin' },
    ],
    cluster: {
      id: '#F23',
      name: 'New accounts, fast high-value spend',
      accounts: 148,
      confirmed: 121,
      firstSeen: 'Aug 2026',
      shared: ['Account younger than 90 days', 'Burst of 4+ high-value payments in 24 h', 'Gift cards or crypto in the first payments', 'Login from a hosting IP', 'New payee added minutes before a transfer', 'Desktop browser after mobile-only use'],
      notShared: ['Shared device with other cluster accounts', 'Email from a throwaway domain'],
    },
    fixes: [
      {
        target: 's3',
        example: "Berlin is the customer's usual IP. They have used it for months, for example for groceries.",
        reply: 'Updated. Berlin (203.0.113.24) is the usual IP, so it no longer adds risk. 2 new IPs remain: Amsterdam (hosting) and Bucharest.',
        why: "Berlin IP is the customer's usual one",
        signal: { id: 's3', title: '2 new IP addresses', detail: 'Amsterdam (hosting), Bucharest', meaning: "Berlin is the customer's usual IP, so it doesn't add risk.", points: 14, direction: 'risk' },
        summary: { from: 'from 3 different IP addresses', to: 'from 2 new IP addresses' },
      },
      {
        target: 's2',
        example: 'The €2,400 at Voltix Electronics is a work laptop. The customer sent the receipt in chat.',
        reply: 'Updated. One payment is explained by a receipt, so 4 unexplained high-value payments remain (€12,000).',
        why: 'One payment is explained by a receipt',
        signal: { id: 's2', title: '4 unexplained high-value payments in 24\u00a0h', detail: '€12,000 in total', meaning: 'One €2,400 payment is a work laptop with a receipt.', points: 26, direction: 'risk' },
      },
      {
        target: 'summary:1',
        example: 'It only partly matches #F23: accounts in that cluster start with gift cards, this one started with electronics.',
        reply: 'Updated. The match is partial (6 of 8 traits, and the first payments differ), so the cluster signal counts a little less.',
        why: 'The cluster match is only partial',
        signal: { id: 's1', title: 'Partly matches fraud cluster #F23', detail: '6 of 8 cluster traits match', meaning: 'The first payments differ from the cluster, so the match counts a little less.', points: 34, direction: 'risk' },
        summary: { from: 'The pattern matches fraud cluster #F23, where most accounts were confirmed as fraud.', to: 'The pattern partly matches fraud cluster #F23 (6 of 8 traits); its first payments were electronics, not gift cards.' },
      },
    ],
    history: [
      { time: 'Today 10:08', who: 'AI model v4.2', text: 'Flagged the case. Risk 91, priority Urgent.' },
      { time: 'Today 10:08', who: 'System', text: 'Paused the pending €4,200 payment until review.' },
      { time: 'Today 10:12', who: 'Nina Ross', text: 'Picked up the case.' },
    ],
  },
  {
    id: 'C001',
    hero: true,
    user: { name: 'John D.', initials: 'JD', id: 'U-10377', country: 'Portugal', city: 'Lisbon', accountAge: '3 years', opened: '14 Nov 2023', email: 'john.d@example.com', phone: '+351 21 •••• 4410', kyc: 'ID verified', plan: 'Premium', usualSpend: '€1,900 / month' },
    risk: 82,
    confidence: 'medium',
    reason: 'Unusual location',
    priority: 'urgent',
    status: 'in_review',
    assignee: 'Nina Ross',
    createdMinAgo: 48,
    slaMin: 60,
    amountAtRisk: 1280,
    summary:
      'The card was used in Bangkok 3 hours after a login from Lisbon. This can be travel or a stolen card. The phone is still in Lisbon, which points to card theft, but the customer has travelled to Asia before.',
    suggested: 'escalate',
    suggestedWhy: 'Signals point both ways. A short check with the customer can settle it.',
    team: 'Account security',
    signals: [
      { id: 's1', title: 'Card used 9,000 km away', detail: 'Bangkok, 3 h after a Lisbon login', meaning: 'Nobody can travel that far in 3 hours.', points: 44, direction: 'risk' },
      { id: 's2', title: 'Phone still in Lisbon', detail: 'App location at 07:40 today', meaning: 'The card and the phone are in different places.', points: 26, direction: 'risk' },
      { id: 's3', title: 'Card present, chip read', detail: '3 payments at shops', meaning: 'A physical card was used, not only the card number.', points: 18, direction: 'risk' },
      { id: 's4', title: 'Travelled to Asia before', detail: 'Tokyo, March 2026', meaning: 'Trips abroad are normal for this customer.', points: -2, direction: 'safe' },
      { id: 's5', title: 'Long, clean history', detail: '3 years, no disputes', meaning: 'Long accounts with no problems are rarely fraud.', points: -4, direction: 'safe' },
    ],
    missing: ['Proof of travel', 'Confirm recent payments were you'],
    documents: [
      { name: 'Passport', kind: 'id', sent: '14 Feb 2023', why: 'Sign-up check', checked: true },
      { name: 'Boarding pass, Lisbon → Tokyo', kind: 'file', sent: '2 Mar 2026', why: 'Proof of travel for an earlier trip', checked: true, covers: 'Proof of travel' },
    ],
    transactions: [
      { id: 'T-77120', time: 'Today 06:52', merchant: 'Siam Gold Store', category: 'Jewellery', amount: 840, ip: '—', location: 'Bangkok, TH', device: 'Card · chip', status: 'Pending', flagged: true },
      { id: 'T-77104', time: 'Today 06:31', merchant: 'Bangkok Duty Free', category: 'Retail', amount: 310, ip: '—', location: 'Bangkok, TH', device: 'Card · chip', status: 'Completed', flagged: true },
      { id: 'T-77098', time: 'Today 06:18', merchant: 'Metro Mart', category: 'Groceries', amount: 130, ip: '—', location: 'Bangkok, TH', device: 'Card · chip', status: 'Completed', flagged: true },
      { id: 'T-76980', time: 'Today 03:12', merchant: 'App login', category: 'Login', amount: 0, ip: '203.0.113.61', location: 'Lisbon, PT', device: 'iPhone app', status: 'Completed' },
    ],
    activity: [
      { time: 'Today 07:40', kind: 'device', text: 'Phone location: Lisbon', meta: 'iPhone app' },
      { time: 'Today 07:02', kind: 'ai', text: 'AI flagged the card', meta: 'Risk 82', flagged: true },
      { time: 'Today 06:52', kind: 'payment', text: '€840 at Siam Gold Store', meta: 'Bangkok · pending', flagged: true },
      { time: 'Today 06:18', kind: 'payment', text: 'First card payment in Bangkok', flagged: true },
      { time: 'Today 03:12', kind: 'login', text: 'App login from Lisbon', meta: '203.0.113.61' },
    ],
    history: [
      { time: 'Today 07:02', who: 'AI model v4.2', text: 'Flagged the case. Risk 82, priority Urgent.' },
      { time: 'Today 07:03', who: 'System', text: 'Sent "Was this you?" to the customer. No reply yet.' },
      { time: 'Today 07:15', who: 'Nina Ross', text: 'Picked up the case.' },
    ],
  },
  {
    id: 'C002',
    hero: true,
    user: { name: 'Sarah M.', initials: 'SM', id: 'U-22950', country: 'Spain', city: 'Valencia', accountAge: '4 years', opened: '2 Feb 2022', email: 'sarah.m@example.com', phone: '+34 96 •••• 1183', kyc: 'ID verified', plan: 'Standard', usualSpend: '€800 / month' },
    risk: 65,
    confidence: 'low',
    reason: 'Large transaction',
    priority: 'normal',
    status: 'in_review',
    assignee: 'Nina Ross',
    createdMinAgo: 95,
    slaMin: 480,
    amountAtRisk: 18500,
    summary:
      'A €18,500 transfer to a new payee, about 23× the usual monthly spend. The AI is not sure: the account is old and clean, and a large deposit came in 2 days ago. It does not know where the money came from or what the transfer is for.',
    suggested: 'request',
    suggestedWhy: 'Not enough information to decide. Ask the customer what the transfer is for.',
    team: 'Financial crime (AML)',
    signals: [
      { id: 's1', title: 'Large transfer to a new payee', detail: '€18,500, payee added today', meaning: 'Big first payments to new payees are common in scams.', points: 32, direction: 'risk' },
      { id: 's2', title: '23× usual spending', detail: 'Usual: about €800 / month', meaning: 'Very different from normal behaviour.', points: 26, direction: 'risk' },
      { id: 's3', title: 'Large deposit 2 days ago', detail: '€19,000 from a Spanish bank', meaning: 'Could be savings or a property sale, or money moved by a scammer.', points: 17, direction: 'risk' },
      { id: 's4', title: 'Old account, no issues', detail: '4 years, same device', meaning: 'Long, normal history lowers risk.', points: -10, direction: 'safe' },
    ],
    missing: ['Purpose of the transfer', 'Source of the €19,000 deposit', 'Relationship to the payee'],
    transactions: [
      { id: 'T-66310', time: 'Today 08:55', merchant: 'M. Ortega Reformas', category: 'Bank transfer', amount: 18500, ip: '203.0.113.90', location: 'Valencia, ES', device: 'Android app', status: 'Pending', flagged: true },
      { id: 'T-65102', time: '6 Dec 12:10', merchant: 'From Banco Ejemplo', category: 'Deposit', amount: 19000, ip: '—', location: '—', device: '—', status: 'Completed' },
      { id: 'T-64988', time: '5 Dec 19:30', merchant: 'Mercado Central', category: 'Groceries', amount: 42.8, ip: '203.0.113.90', location: 'Valencia, ES', device: 'Android app', status: 'Completed' },
    ],
    activity: [
      { time: 'Today 08:56', kind: 'ai', text: 'AI flagged the transfer', meta: 'Risk 65 · low confidence', flagged: true },
      { time: 'Today 08:55', kind: 'payment', text: '€18,500 to a new payee', meta: 'Pending', flagged: true },
      { time: 'Today 08:51', kind: 'account', text: 'New payee added', meta: 'M. Ortega Reformas' },
      { time: '6 Dec', kind: 'payment', text: '€19,000 received', meta: 'Banco Ejemplo' },
    ],
    history: [
      { time: 'Today 08:56', who: 'AI model v4.2', text: 'Flagged the case. Risk 65, low confidence.' },
      { time: 'Today 08:56', who: 'System', text: 'Held the €18,500 transfer until review.' },
      { time: 'Today 09:10', who: 'Nina Ross', text: 'Picked up the case.' },
    ],
  },
]

// More cases, so the queue has real choices to prioritise. Every case opens in full.
const more: Case[] = [
  {
    id: 'C007',
    user: { name: 'Lukas W.', initials: 'LW', id: 'U-31877', country: 'Austria', city: 'Vienna', accountAge: '5 years', opened: '3 Mar 2021', email: 'lukas.w@example.com', phone: '+43 1 •••• 5521', kyc: 'ID verified', plan: 'Premium', usualSpend: '€2,100 / month' },
    risk: 88,
    confidence: 'high',
    reason: 'Account takeover',
    priority: 'urgent',
    status: 'in_review',
    assignee: 'Omar Haddad',
    createdMinAgo: 31,
    slaMin: 60,
    amountAtRisk: 6200,
    summary: 'Someone logged in from a new device in Prague, reset the password, changed the email and phone, and sent €6,200 to a new payee, all within 15 minutes. This looks like someone else took over the account.',
    suggested: 'reject',
    suggestedWhy: 'Classic takeover order: new device, new contact details, then money out.',
    team: 'Account security',
    signals: [
      { id: 's1', title: 'New device, then password reset', detail: 'Within 10 minutes', meaning: 'Takeovers usually start by locking the owner out.', points: 34, direction: 'risk' },
      { id: 's2', title: 'Email and phone changed', detail: 'Both changed at 07:44', meaning: 'Security messages now go to the new person, not the owner.', points: 26, direction: 'risk' },
      { id: 's3', title: '€6,200 to a new payee', detail: '4 minutes after the changes', meaning: 'Money leaves right after control is taken.', points: 24, direction: 'risk' },
      { id: 's4', title: 'Login from another country', detail: 'Prague, CZ', meaning: 'The owner usually logs in from Vienna.', points: 8, direction: 'risk' },
      { id: 's5', title: 'Long, clean history', detail: '5 years, no disputes', meaning: 'The owner is likely real; the risk is someone else using the account.', points: -4, direction: 'safe' },
    ],
    transactions: [
      { id: 'T-81230', time: 'Today 07:48', merchant: 'New recipient', category: 'Bank transfer', amount: 6200, ip: '198.51.100.23', location: 'Prague, CZ', device: 'Chrome · Linux', status: 'Pending', flagged: true },
      { id: 'T-80911', time: '6 Dec 13:05', merchant: 'Café Central', category: 'Restaurants', amount: 38.5, ip: '203.0.113.15', location: 'Vienna, AT', device: 'iPhone app', status: 'Completed' },
    ],
    activity: [
      { time: 'Today 07:49', kind: 'ai', text: 'AI flagged the account', meta: 'Risk 88', flagged: true },
      { time: 'Today 07:48', kind: 'payment', text: '€6,200 to a new payee', meta: 'On hold', flagged: true },
      { time: 'Today 07:44', kind: 'account', text: 'Email and phone number changed', flagged: true },
      { time: 'Today 07:38', kind: 'account', text: 'Password reset', flagged: true },
      { time: 'Today 07:34', kind: 'login', text: 'Login from a new device', meta: 'Chrome · Linux · Prague', flagged: true },
    ],
    history: [
      { time: 'Today 07:49', who: 'AI model v4.2', text: 'Flagged the case. Risk 88, priority Urgent.' },
      { time: 'Today 07:49', who: 'System', text: 'Held the €6,200 transfer until review.' },
      { time: 'Today 08:02', who: 'Omar Haddad', text: 'Picked up the case.' },
    ],
  },
  {
    id: 'C004',
    user: { name: 'Maria L.', initials: 'ML', id: 'U-27604', country: 'Italy', city: 'Milan', accountAge: '2 years', opened: '18 Jan 2024', email: 'maria.l@example.com', phone: '+39 02 •••• 8830', kyc: 'ID verified', plan: 'Standard', usualSpend: '€1,100 / month' },
    risk: 74,
    confidence: 'medium',
    reason: 'New device login',
    priority: 'normal',
    status: 'in_review',
    assignee: 'Lena Fischer',
    createdMinAgo: 210,
    slaMin: 240,
    amountAtRisk: 950,
    summary: 'A new Android phone logged in and paid €950 at an electronics shop an hour later. The same phone was used on 2 other accounts. It may be a new phone bought second-hand, or someone else using Maria\'s login.',
    suggested: 'request',
    suggestedWhy: 'The customer can confirm in seconds if the new phone is theirs.',
    signals: [
      { id: 's1', title: 'Login from a new phone', detail: 'Android, first seen today', meaning: 'The account used one iPhone for 2 years.', points: 30, direction: 'risk' },
      { id: 's2', title: 'Phone seen on 2 other accounts', detail: 'Both opened this month', meaning: 'Shared devices often link accounts run by one person.', points: 26, direction: 'risk' },
      { id: 's3', title: '€950 at an electronics shop', detail: '1 hour after the login', meaning: 'Easy to resell, a common first purchase in fraud.', points: 22, direction: 'risk' },
      { id: 's4', title: 'Same home city', detail: 'Milan, like always', meaning: 'Location is normal for this customer.', points: -4, direction: 'safe' },
    ],
    missing: ['Whether you have a new phone', 'Why your phone is linked to other accounts'],
    transactions: [
      { id: 'T-72214', time: 'Today 06:52', merchant: 'Elettro Store', category: 'Electronics', amount: 950, ip: '203.0.113.48', location: 'Milan, IT', device: 'Android app', status: 'Pending', flagged: true },
      { id: 'T-71802', time: '5 Dec 19:14', merchant: 'Lungo Market', category: 'Groceries', amount: 71.2, ip: '203.0.113.48', location: 'Milan, IT', device: 'iPhone app', status: 'Completed' },
    ],
    activity: [
      { time: 'Today 07:00', kind: 'ai', text: 'AI flagged the login', meta: 'Risk 74', flagged: true },
      { time: 'Today 06:52', kind: 'payment', text: '€950 at Elettro Store', meta: 'On hold', flagged: true },
      { time: 'Today 05:49', kind: 'device', text: 'New device: Android phone', meta: 'Seen on 2 other accounts', flagged: true },
      { time: '5 Dec', kind: 'login', text: 'Login from usual iPhone', meta: 'Milan' },
    ],
    history: [
      { time: 'Today 07:00', who: 'AI model v4.2', text: 'Flagged the case. Risk 74.' },
      { time: 'Today 07:00', who: 'System', text: 'Held the €950 payment until review.' },
      { time: 'Today 07:10', who: 'Lena Fischer', text: 'Picked up the case.' },
    ],
  },
  {
    id: 'C009',
    user: { name: 'Noah P.', initials: 'NP', id: 'U-35153', country: 'France', city: 'Lyon', accountAge: '1 year', opened: '22 Nov 2025', email: 'noah.p@example.com', phone: '+33 4 •••• 6127', kyc: 'ID verified', plan: 'Business', usualSpend: '€3,400 / month' },
    risk: 71,
    confidence: 'medium',
    reason: 'Name mismatch',
    priority: 'normal',
    status: 'in_review',
    assignee: 'Sam Ortiz',
    createdMinAgo: 64,
    slaMin: 240,
    amountAtRisk: 2300,
    summary: 'A €2,300 payment to "Bureau Conseil SARL", but the receiving account belongs to a different name. The reference looks like an invoice. This is a common sign of invoice fraud, where a scammer sends fake bank details.',
    suggested: 'request',
    suggestedWhy: 'Ask the customer to confirm the bank details with the supplier by phone.',
    signals: [
      { id: 's1', title: 'Payee name does not match', detail: 'Account holder: "M. Laurent"', meaning: 'The money would go to a person, not the company on the invoice.', points: 32, direction: 'risk' },
      { id: 's2', title: 'First payment to this payee', detail: '€2,300', meaning: 'New bank details are when invoice fraud happens.', points: 24, direction: 'risk' },
      { id: 's3', title: 'Invoice-style reference', detail: '"INV-2291 urgent"', meaning: '"Urgent" invoices are a common pressure trick.', points: 21, direction: 'risk' },
      { id: 's4', title: 'Pays suppliers often', detail: '12 suppliers this year', meaning: 'Business payments are normal for this account.', points: -6, direction: 'safe' },
    ],
    missing: ['Proof the supplier changed its bank account', 'Who sent you the invoice'],
    transactions: [
      { id: 'T-69940', time: 'Today 09:21', merchant: 'Bureau Conseil SARL', category: 'Bank transfer', amount: 2300, ip: '203.0.113.77', location: 'Lyon, FR', device: 'Chrome · Mac', status: 'Pending', flagged: true },
      { id: 'T-68112', time: '2 Dec 10:03', merchant: 'Imprimerie Rhône', category: 'Bank transfer', amount: 840, ip: '203.0.113.77', location: 'Lyon, FR', device: 'Chrome · Mac', status: 'Completed' },
    ],
    activity: [
      { time: 'Today 09:22', kind: 'ai', text: 'AI flagged the payment', meta: 'Risk 71', flagged: true },
      { time: 'Today 09:21', kind: 'payment', text: '€2,300 to Bureau Conseil SARL', meta: 'Name check failed', flagged: true },
      { time: 'Today 09:18', kind: 'account', text: 'New payee added', meta: 'From an invoice' },
    ],
    history: [
      { time: 'Today 09:22', who: 'AI model v4.2', text: 'Flagged the case. Risk 71.' },
      { time: 'Today 09:22', who: 'System', text: 'Held the €2,300 transfer until review.' },
      { time: 'Today 09:30', who: 'Sam Ortiz', text: 'Picked up the case.' },
    ],
  },
  {
    id: 'C005',
    user: { name: 'Tom B.', initials: 'TB', id: 'U-30085', country: 'Ireland', city: 'Dublin', accountAge: '3 years', opened: '9 Jun 2023', email: 'tom.b@example.com', phone: '+353 1 •••• 3390', kyc: 'ID verified', plan: 'Standard', usualSpend: '€650 / month' },
    risk: 58,
    confidence: 'medium',
    reason: 'Card testing',
    priority: 'normal',
    status: 'pending',
    createdMinAgo: 140,
    slaMin: 480,
    amountAtRisk: 120,
    summary: '14 tiny online payments under €2 in 10 minutes, at shops Tom never used, and 9 were declined. Fraudsters do this to test if stolen card details work before a big purchase. The physical card is still with Tom.',
    suggested: 'reject',
    suggestedWhy: 'The card details are likely stolen. Block the card and send a new one.',
    signals: [
      { id: 's1', title: '14 tiny payments in 10 min', detail: 'Each under €2', meaning: 'Typical test of stolen card details.', points: 30, direction: 'risk' },
      { id: 's2', title: '9 of them declined', detail: 'Wrong CVV or expiry', meaning: 'Someone is guessing details they don\'t fully have.', points: 20, direction: 'risk' },
      { id: 's3', title: 'Shops never used before', detail: '11 different online shops', meaning: 'Tom\'s normal shopping looks very different.', points: 14, direction: 'risk' },
      { id: 's4', title: 'Normal card use otherwise', detail: 'In-store payments in Dublin', meaning: 'The customer\'s own activity looks fine.', points: -6, direction: 'safe' },
    ],
    transactions: [
      { id: 'T-60331', time: 'Today 08:19', merchant: 'Donate Now Online', category: 'Online', amount: 1, ip: '192.0.2.88', location: 'Online', device: 'Card not present', status: 'Declined', flagged: true },
      { id: 'T-60329', time: 'Today 08:17', merchant: 'Pixelshop', category: 'Online', amount: 1.5, ip: '192.0.2.88', location: 'Online', device: 'Card not present', status: 'Completed', flagged: true },
      { id: 'T-60322', time: 'Today 08:12', merchant: 'Quickstream', category: 'Online', amount: 0.99, ip: '192.0.2.88', location: 'Online', device: 'Card not present', status: 'Declined', flagged: true },
      { id: 'T-60101', time: 'Yesterday 18:40', merchant: 'Liffey Foods', category: 'Groceries', amount: 54.1, ip: '—', location: 'Dublin, IE', device: 'Card · chip', status: 'Completed' },
    ],
    activity: [
      { time: 'Today 08:21', kind: 'ai', text: 'AI flagged the card', meta: 'Risk 58', flagged: true },
      { time: 'Today 08:09', kind: 'payment', text: 'First of 14 tiny online payments', meta: '9 declined', flagged: true },
      { time: 'Yesterday 18:40', kind: 'payment', text: '€54.10 at Liffey Foods', meta: 'Chip' },
    ],
    history: [
      { time: 'Today 08:21', who: 'AI model v4.2', text: 'Flagged the case. Risk 58.' },
    ],
  },
  {
    id: 'C006',
    user: { name: 'Priya S.', initials: 'PS', id: 'U-30102', country: 'Netherlands', city: 'Amsterdam', accountAge: '2 years', opened: '30 Apr 2024', email: 'priya.s@example.com', phone: '+31 20 •••• 7745', kyc: 'ID verified', plan: 'Standard', usualSpend: '€900 / month' },
    risk: 47,
    confidence: 'low',
    reason: 'Many payments',
    priority: 'normal',
    status: 'pending',
    createdMinAgo: 180,
    slaMin: 480,
    amountAtRisk: 640,
    summary: '22 card payments in one day, at 18 different places, €640 in total. It is much more than usual, but all payments are in Amsterdam, in person, with the usual phone nearby. It looks like a busy day out, not fraud.',
    suggested: 'approve',
    suggestedWhy: 'Busy day, but every payment fits the customer\'s normal places and device.',
    signals: [
      { id: 's1', title: '22 payments in one day', detail: 'Usual: about 3 a day', meaning: 'A sudden spike can mean a stolen card.', points: 24, direction: 'risk' },
      { id: 's2', title: '18 different places', detail: 'Across the city', meaning: 'Spread out spending is harder to explain.', points: 18, direction: 'risk' },
      { id: 's3', title: 'New pattern for this account', detail: 'Mostly bars and taxis', meaning: 'Different from the usual groceries and transport.', points: 16, direction: 'risk' },
      { id: 's4', title: 'Phone and card together', detail: 'Same location every time', meaning: 'The owner is most likely the one paying.', points: -5, direction: 'safe' },
      { id: 's5', title: 'All in the home city', detail: 'Amsterdam, in person, chip read', meaning: 'The customer lives here and paid at the shops in person.', points: -4, direction: 'safe' },
      { id: 's6', title: 'Small amounts', detail: 'About €29 a payment', meaning: 'Card thieves usually go for big purchases fast.', points: -2, direction: 'safe' },
    ],
    transactions: [
      { id: 'T-55891', time: 'Today 01:12', merchant: 'Taxi Centrale', category: 'Transport', amount: 34, ip: '—', location: 'Amsterdam, NL', device: 'Card · contactless', status: 'Completed', flagged: true },
      { id: 'T-55870', time: 'Yesterday 23:40', merchant: 'Café de Brug', category: 'Bars', amount: 46.5, ip: '—', location: 'Amsterdam, NL', device: 'Phone wallet', status: 'Completed', flagged: true },
      { id: 'T-55702', time: 'Yesterday 14:02', merchant: 'Museum Shop', category: 'Retail', amount: 62, ip: '—', location: 'Amsterdam, NL', device: 'Phone wallet', status: 'Completed' },
    ],
    activity: [
      { time: 'Today 01:15', kind: 'ai', text: 'AI flagged the account', meta: 'Risk 47 · low confidence', flagged: true },
      { time: 'Yesterday 11:00', kind: 'payment', text: 'First of 22 payments in a day' },
    ],
    history: [{ time: 'Today 01:15', who: 'AI model v4.2', text: 'Flagged the case. Risk 47, low confidence.' }],
  },
  {
    id: 'C008',
    user: { name: 'Emma R.', initials: 'ER', id: 'U-30136', country: 'Belgium', city: 'Ghent', accountAge: '1 year', opened: '12 Oct 2025', email: 'emma.r@example.com', phone: '+32 9 •••• 2056', kyc: 'ID verified', plan: 'Standard', usualSpend: '€700 / month' },
    risk: 39,
    confidence: 'low',
    reason: 'Chargeback history',
    priority: 'normal',
    status: 'in_review',
    assignee: 'Sam Ortiz',
    createdMinAgo: 1440,
    slaMin: 2880,
    amountAtRisk: 310,
    summary: 'A new dispute for a €310 order, the 4th dispute in 6 months. The shop says it delivered. This can be a real problem with shops, or "friendly fraud": buying and then claiming the goods never came.',
    suggested: 'approve',
    suggestedWhy: 'The customer sent a photo of the damaged parcel. If it looks real, the dispute is fair.',
    signals: [
      { id: 's1', title: '4 disputes in 6 months', detail: 'Usual for customers: 0–1', meaning: 'Many disputes can mean claiming refunds unfairly.', points: 22, direction: 'risk' },
      { id: 's2', title: 'New dispute: €310', detail: 'Reason: "Not received"', meaning: 'The most common reason in friendly fraud.', points: 14, direction: 'risk' },
      { id: 's3', title: 'Shop confirms delivery', detail: 'Tracking shows delivered', meaning: 'The shop\'s proof goes against the claim.', points: 9, direction: 'risk' },
      { id: 's4', title: 'Two earlier disputes were won', detail: 'Shops refunded', meaning: 'Some of the earlier problems were real.', points: -6, direction: 'safe' },
    ],
    transactions: [{ id: 'T-50124', time: '28 Nov 15:30', merchant: 'Nordic Home', category: 'Home', amount: 310, ip: '203.0.113.120', location: 'Ghent, BE', device: 'iPhone app', status: 'Completed', flagged: true }],
    activity: [
      { time: 'Today 09:05', kind: 'account', text: 'Customer replied', meta: 'Photo of a damaged parcel and a courier message' },
      { time: 'Yesterday 09:40', kind: 'account', text: 'Request sent to the customer', meta: 'Proof of the problem' },
      { time: 'Yesterday 09:12', kind: 'ai', text: 'AI flagged the dispute', meta: 'Risk 39', flagged: true },
      { time: 'Yesterday 09:10', kind: 'payment', text: 'Dispute opened for €310', meta: 'Not received', flagged: true },
    ],
    history: [
      { time: 'Yesterday 09:12', who: 'AI model v4.2', text: 'Flagged the case. Risk 39.' },
      { time: 'Yesterday 09:40', who: 'Sam Ortiz', text: 'Asked the customer: photo or message showing the problem with the order. Deadline 48 hours.' },
      { time: 'Today 09:05', who: 'Emma R. (customer)', text: 'Replied: sent a photo of the damaged parcel and the courier\'s message.' },
    ],
  },
  {
    id: 'C010',
    user: { name: 'Chen Y.', initials: 'CY', id: 'U-30170', country: 'Poland', city: 'Warsaw', accountAge: '6 months', opened: '4 Jun 2026', email: 'chen.y@example.com', phone: '+48 22 •••• 9014', kyc: 'ID verified', plan: 'Standard', usualSpend: '€1,500 / month' },
    risk: 33,
    confidence: 'medium',
    reason: 'Large transaction',
    priority: 'normal',
    status: 'escalated',
    assignee: 'Financial crime (AML)',
    createdMinAgo: 520,
    slaMin: 1440,
    amountAtRisk: 5400,
    summary: '€5,400 sent to a crypto exchange, the first crypto payment on this account. The fraud risk is low, but the money came from a new source, so the money-laundering team should check it.',
    suggested: 'escalate',
    suggestedWhy: 'Low fraud risk, but source of funds is a question for the AML team.',
    team: 'Financial crime (AML)',
    signals: [
      { id: 's1', title: '€5,400 to a crypto exchange', detail: 'First crypto payment', meaning: 'Crypto is a common way to move money out.', points: 18, direction: 'risk' },
      { id: 's2', title: 'Large for this account', detail: '3.6× usual monthly spend', meaning: 'Unusual, but not extreme.', points: 12, direction: 'risk' },
      { id: 's3', title: 'Money from a new source', detail: '€5,500 in from a new sender', meaning: 'Money in and straight out can be laundering.', points: 9, direction: 'risk' },
      { id: 's4', title: 'Regular salary', detail: 'Same employer, monthly', meaning: 'The customer has a steady, normal income.', points: -6, direction: 'safe' },
    ],
    transactions: [
      { id: 'T-48802', time: 'Today 01:30', merchant: 'Bitwave Exchange', category: 'Crypto', amount: 5400, ip: '203.0.113.201', location: 'Warsaw, PL', device: 'Android app', status: 'Pending', flagged: true },
      { id: 'T-48760', time: 'Yesterday 22:05', merchant: 'From K. Nowak', category: 'Deposit', amount: 5500, ip: '—', location: '—', device: '—', status: 'Completed', flagged: true },
    ],
    activity: [
      { time: 'Today 03:20', kind: 'account', text: 'Escalated to Financial crime (AML)' },
      { time: 'Today 01:31', kind: 'ai', text: 'AI flagged the payment', meta: 'Risk 33', flagged: true },
      { time: 'Today 01:30', kind: 'payment', text: '€5,400 to Bitwave Exchange', flagged: true },
    ],
    history: [
      { time: 'Today 01:31', who: 'AI model v4.2', text: 'Flagged the case. Risk 33.' },
      { time: 'Today 03:20', who: 'Omar Haddad', text: 'Escalated to Financial crime (AML). “Fraud looks unlikely, but please check the source of the €5,500.”' },
    ],
  },
  {
    id: 'C011',
    user: { name: 'Leo F.', initials: 'LF', id: 'U-30187', country: 'Germany', city: 'Hamburg', accountAge: '3 weeks', opened: '17 Nov 2026', email: 'leo.f@example.com', phone: '+49 40 •••• 6672', kyc: 'ID verified', plan: 'Standard', usualSpend: '—' },
    risk: 79,
    confidence: 'high',
    reason: 'Suspicious pattern',
    priority: 'normal',
    status: 'rejected',
    assignee: 'Nina Ross',
    createdMinAgo: 600,
    slaMin: 240,
    amountAtRisk: 3900,
    summary: 'A 3-week-old account spent €3,900 on gift cards in one evening, from a hosting IP. It shares 5 traits with fraud cluster #F23.',
    suggested: 'reject',
    suggestedWhy: 'Close match with cluster #F23.',
    signals: [
      { id: 's1', title: 'Similar to cluster #F23', detail: '5 of 8 traits', meaning: 'Most accounts in this cluster were fraud.', points: 30, direction: 'risk' },
      { id: 's2', title: '4 gift card payments', detail: '€3,900 in 2 hours', meaning: 'Gift cards are easy to resell.', points: 28, direction: 'risk' },
      { id: 's3', title: 'Hosting IP', detail: '198.51.100.140', meaning: 'Often used to hide location.', points: 15, direction: 'risk' },
      { id: 's4', title: 'Very new account', detail: '3 weeks', meaning: 'Little history to compare with.', points: 10, direction: 'risk' },
      { id: 's5', title: 'Identity verified', detail: 'ID and selfie', meaning: 'Lowers risk a little.', points: -4, direction: 'safe' },
    ],
    transactions: [{ id: 'T-47001', time: 'Yesterday 20:14', merchant: 'Giftly Cards', category: 'Gift cards', amount: 1500, ip: '198.51.100.140', location: 'Frankfurt, DE · hosting', device: 'Chrome · Windows', status: 'Declined', flagged: true }],
    activity: [{ time: 'Yesterday 21:00', kind: 'ai', text: 'AI flagged the account', meta: 'Risk 79', flagged: true }],
    history: [
      { time: 'Yesterday 21:00', who: 'AI model v4.2', text: 'Flagged the case. Risk 79.' },
      { time: 'Today 00:12', who: 'Nina Ross', text: 'Confirmed fraud. Account blocked. AI feedback: right (Cluster match was useful).' },
    ],
  },
  {
    id: 'C012',
    user: { name: 'Ana G.', initials: 'AG', id: 'U-30204', country: 'Spain', city: 'Seville', accountAge: '2 years', opened: '8 Sep 2024', email: 'ana.g@example.com', phone: '+34 95 •••• 4419', kyc: 'ID verified', plan: 'Premium', usualSpend: '€1,300 / month' },
    risk: 52,
    confidence: 'medium',
    reason: 'Unusual location',
    priority: 'normal',
    status: 'approved',
    assignee: 'Nina Ross',
    createdMinAgo: 700,
    slaMin: 240,
    amountAtRisk: 450,
    summary: 'Card used in Porto late at night at a shop never used before. The phone was in Porto too, so it was most likely the customer on a trip.',
    suggested: 'approve',
    suggestedWhy: 'Phone and card were in the same place.',
    signals: [
      { id: 's1', title: 'Card used abroad', detail: 'Porto, PT', meaning: 'First time in Portugal.', points: 30, direction: 'risk' },
      { id: 's2', title: 'Late at night', detail: '02:10', meaning: 'Unusual time for this customer.', points: 14, direction: 'risk' },
      { id: 's3', title: 'New shop', detail: '€450 at a hotel', meaning: 'No earlier payments there.', points: 14, direction: 'risk' },
      { id: 's4', title: 'Phone in the same city', detail: 'Porto', meaning: 'The owner was likely there.', points: -6, direction: 'safe' },
    ],
    transactions: [{ id: 'T-46220', time: 'Yesterday 02:10', merchant: 'Hotel Ribeira', category: 'Travel', amount: 450, ip: '—', location: 'Porto, PT', device: 'Phone wallet', status: 'Completed', flagged: true }],
    activity: [{ time: 'Yesterday 02:12', kind: 'ai', text: 'AI flagged the payment', meta: 'Risk 52', flagged: true }],
    history: [
      { time: 'Yesterday 02:12', who: 'AI model v4.2', text: 'Flagged the case. Risk 52.' },
      { time: 'Yesterday 09:30', who: 'Nina Ross', text: 'Marked as safe. The customer is travelling or moved. AI feedback: wrong (Travel).' },
    ],
  },
]
cases.push(...more)

export const riskLevel = (r: number) => (r >= 80 ? 'High' : r >= 60 ? 'Medium' : 'Low')

export const statusLabel: Record<Status, string> = {
  pending: 'Pending',
  in_review: 'In review',
  waiting: 'Waiting for data',
  escalated: 'Escalated',
  approved: 'Marked safe',
  rejected: 'Fraud confirmed',
}

// Open = needs a reviewer now.
export const isOpen = (s: Status) => s === 'pending' || s === 'in_review'

// Urgent = high risk (80% and above), or less than 2 hours left to decide (same rule as the red time),
// so reviewers still have time to spot the case and act on it.
export const isUrgent = (c: Case) => isOpen(c.status) && (c.risk >= 80 || timeIsShort(timeLeft(c)))

// Queue order: urgent first, then risk, then time left.
export const byPriority = (a: Case, b: Case) => {
  if (isUrgent(a) !== isUrgent(b)) return isUrgent(a) ? -1 : 1
  if (b.risk !== a.risk) return b.risk - a.risk
  return a.slaMin - a.createdMinAgo - (b.slaMin - b.createdMinAgo)
}

export const timeLeft = (c: Case) => c.slaMin - c.createdMinAgo

// Time left turns red under 2 hours, so reviewers see early which cases are running out of time.
export const TIME_RED_MIN = 120
export const timeIsShort = (left: number) => left < TIME_RED_MIN

export const fmtMin = (m: number) => {
  const a = Math.abs(m)
  if (a < 60) return `${a}m`
  const h = Math.floor(a / 60)
  if (h < 24) return `${h}h ${a % 60 ? `${a % 60}m` : ''}`.trim()
  return `${Math.floor(h / 24)}d`
}

export const eur = (n: number) => `€${n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`

// Prototype "now": all times are relative to 8 Dec 2026, 10:30.
const NOW = new Date(2026, 11, 8, 10, 30)

export const flaggedAt = (c: Case) => {
  const d = new Date(NOW.getTime() - c.createdMinAgo * 60000)
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${d.getDate()} ${d.toLocaleString('en-GB', { month: 'short' })} ${d.getFullYear()}, ${time}`
}

// The customer's card on file (made-up last 4 digits).
export const cardOf = (c: Case) => {
  const n = Number(c.user.id.replace(/\D/g, ''))
  return { brand: 'Visa', last4: String(1000 + ((n * 37) % 9000)), expires: `${String((n % 12) + 1).padStart(2, '0')}/${28 + (n % 3)}` }
}
