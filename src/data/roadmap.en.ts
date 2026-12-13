/**
 * English version of the roadmap. Same order and ids as roadmap.ts, so ticks are shared
 * between languages. Edit both files when you change the plan.
 */
import { MILESTONES, type Milestone, type Phase, type Rule, type Week } from '@/data/roadmap';

export const WEEKS_EN: Week[] = [
  {
    title: 'Set up systems + pick editing clients',
    target: '3 sample clips + list of 30 channels',
    tasks: [
      'Limit TikTok + YouTube to 30 min/day in Screen Time and move the apps off the home screen',
      'Charge your phone outside the bedroom and set the alarm for 06:00',
      'Write your "why" (comfort for family · standing on your own · freedom) and stick it by your desk',
      'List 30 Thai AI / tech / self-improvement creators with long videos but few short clips',
      'Make 3 sample clips: cut from their long videos, add Thai subtitles and a hook in the first 3 seconds',
      'Message your friend at khui.ai for advice and offer to help with editing or dev work',
    ],
  },
  {
    title: 'Reach out to 30 prospects',
    target: '30 DMs · 3 replies',
    tasks: [
      'Send 5 DMs a day, each with a clip cut from their own content',
      'Set prices: trial clip ฿300, 8 clips/month package ฿3,500',
      'Open a Fastwork profile and post your portfolio in 2 Facebook groups for video editors',
      'Apply for 5 paid internships (DevOps / Fullstack)',
    ],
  },
  {
    title: 'First client (New Year week)',
    target: 'First baht earned',
    tasks: [
      'Follow up with everyone who has not replied, using a one-line message',
      'Offer a trial clip to anyone interested, then close it as paid work',
      'Review 2026 for 30 minutes: why did past projects stall halfway?',
      'Write down all remaining debt (MacBook, ShopeePay) and open a separate savings account',
    ],
  },
  {
    title: 'First ฿1,000',
    target: '฿1,000',
    tasks: [
      'Deliver every job within 48 hours',
      'Ask for a short review and permission to use the work in your portfolio',
      'Offer the monthly package to clients who already paid',
      'Keep sending 5 DMs a day',
    ],
  },
  {
    title: 'Research real business problems (dev side)',
    target: 'Talk to 5 shop owners',
    tasks: [
      'Pick one niche: service businesses around Rangsit / Pathum Thani that take bookings via LINE (beauty clinics, nail salons, gyms, tutors)',
      'Talk to 5 owners: ask how they manage bookings today and where they lose time. Do not sell',
      'Write down their words exactly as they say them',
      'Editing side: reach 2 paying clients',
    ],
  },
  {
    title: 'Design the offer',
    target: 'One-page offer',
    tasks: [
      'Keep talking to owners until you reach 10',
      'Pick a problem you heard 3 or more times',
      'Write a one-page offer: problem · outcome · price · delivery time',
      'Pilot price for the first 2 clients ฿7,900 (normally ฿15,000–25,000) plus ฿990/month maintenance',
      'Editing side: raise prices once you have 3 reviews',
    ],
  },
  {
    title: 'Ship a demo in 7 days',
    target: 'Working demo',
    tasks: [
      'Build only 3 features (e.g. booking · LINE notifications · admin page) with Next.js + Supabase',
      'Deploy on Vercel and set up GitHub Actions',
      'Record a 90-second demo video (use your editing skills)',
      'Do not add features no client asked for',
    ],
  },
  {
    title: 'Sell your first dev project',
    target: '1 deposit received',
    tasks: [
      'Send the demo to all 10 shops you talked to',
      'Book at least 3 face-to-face meetings',
      'Always take a 50% deposit before starting',
    ],
  },
  {
    title: 'Deliver + write a case study',
    target: 'First project delivered',
    tasks: [
      'Write the scope as a list and have the client confirm it before you start',
      'Deliver the work and train the client to use it',
      'Write a before/after case study: how many hours a week the shop saves',
      'Editing side: land 1 monthly client',
    ],
  },
  {
    title: 'First ฿10,000',
    target: '฿10,000 total',
    tasks: [
      'Bring total business income to ฿10,000',
      'Start your own content, 3 clips/week: behind the scenes of building systems for small shops',
      'Apply to 10 full-time jobs after graduation (DevOps / Fullstack) as a backup',
    ],
  },
  {
    title: 'Build recurring income',
    target: '1 monthly maintenance client',
    tasks: [
      'Invite dev clients to the monthly maintenance package',
      'Ask every client to refer another shop',
      'Send the offer to 20 more businesses in the same niche',
    ],
  },
  {
    title: '90-day review',
    target: 'Plan the next quarter',
    tasks: [
      'Check the numbers: DMs sent · clients · income · baht per hour for each kind of work',
      'Pick your main work by baht per hour and spend 70% of your time on it',
      'Set the Q2 target: ฿15,000/month business income',
      'Reward yourself, budget up to ฿500',
    ],
  },
];

const MILESTONE_EN: Record<string, { title: string; due: string }> = {
  m0: { title: 'First paying client', due: 'Jan 2027' },
  m1: { title: 'First ฿1,000 from business', due: 'Jan 2027' },
  m2: { title: 'First ฿10,000 from business', due: 'Feb 2027' },
  m3: { title: 'First paid dev project', due: 'Feb 2027' },
  m4: { title: 'Pay off ShopeePay', due: 'May 2027' },
  m5: { title: '฿50,000 from business', due: 'Jul 2027' },
  m6: { title: 'First ฿100,000 from business', due: 'Sep 2027' },
  m7: { title: '฿40,000 income in one month', due: 'Oct 2027' },
  m8: { title: '฿250,000 saved', due: 'Dec 2027' },
  m9: { title: '฿60,000 income in one month', due: 'Mar 2028' },
  m10: { title: '฿500,000 saved', due: 'Jun 2028' },
  m11: { title: 'First ฿1,000,000', due: 'Jan 2029' },
};

export const MILESTONES_EN: Milestone[] = MILESTONES.map((m) => ({ ...m, ...MILESTONE_EN[m.id] }));

export const PHASES_EN: Phase[] = [
  {
    title: 'Systems + first income',
    period: 'Dec 2026 – Feb 2027',
    points: ['Follow the 12-week sprint', '฿10,000 total business income', 'Build habits: wake at 06:00 · deep work · 5 client DMs a day'],
  },
  {
    title: 'Graduate with income',
    period: 'Mar – May 2027',
    points: [
      '2–3 dev projects and 2 monthly editing clients',
      'Business income ฿15,000–20,000/month, save 80%',
      'Pay off ShopeePay',
      'Apply for jobs in parallel, savings target ~฿50,000',
    ],
  },
  {
    title: 'Decision gate',
    period: 'Jun – Dec 2027',
    points: [
      'Jun 1: if business income hits ฿30,000/month for 3 months in a row → go full time. If not → take a job and run the business in the evenings',
      'Move back home, cutting expenses to ฿13,000–18,000',
      'Raise dev prices to ฿20,000–40,000 and build reusable system templates',
      'Targets: ฿100,000 total business (Sep) · ฿40,000/month (Oct) · ฿250,000 saved (Dec)',
    ],
  },
  {
    title: 'Scale',
    period: 'Jan – Jun 2028',
    points: [
      '10+ monthly maintenance clients',
      'Hire an editor and spend your own time on the highest baht-per-hour work',
      'If employed: switch jobs for a raise or find remote work',
      'Income ฿60,000/month, save ฿45,000/month → ฿500,000',
    ],
  },
  {
    title: 'Finish line',
    period: 'Jul 2028 – Jan 2029',
    points: [
      'Income ฿70,000–80,000/month, save ฿60,000/month',
      'Keep savings in money market funds or high-interest deposits. No speculation',
      '฿1,000,000 before your 24th birthday',
    ],
  },
];

export const RULES_EN: Rule[] = [
  { title: 'No code before someone says they will pay', detail: 'Always talk to clients first. Ideas nobody wants die on their own' },
  { title: 'One demo: max 7 days and 3 features', detail: 'Park cool features in a list. Build them only when a client asks' },
  { title: 'Show work, do not pitch', detail: 'Every DM includes something made from their own content or shop' },
  { title: 'Miss 1 day, never 2 in a row', detail: 'On bad days do the minimum: DM 1 client and work 25 minutes' },
  { title: 'Never work alone in your room when lonely', detail: 'Go to a café or library, or call a friend to co-work, instead of using clips as company' },
  { title: 'Watch only 3 numbers', detail: 'DMs sent · income · savings. Ignore views and followers' },
  { title: 'Move money to savings the moment it arrives', detail: 'Save 80% while studying, 60% after graduating' },
  { title: 'No shortcuts', detail: 'No leveraged trading, no crypto speculation, no get-rich-quick courses' },
];
