// First Million: AI weekly coach
//
// POST { lang: 'en' | 'th', today?: 'YYYY-MM-DD' } with the user's JWT.
// Reads the user's own numbers (money goal and goal date from their profile, savings, income,
// to-do completion, the active plan period and its goals, the habits they named, their playbook's
// principles) and their current task list (ids, titles, times, days), asks Claude for a short review
// plus up to 5 plan changes (add / move / remove a task, set a goal target) the user can apply in one
// tap, saves the review and returns it. Old reviews have `suggestions` (3 tasks) instead of `changes`.
//
// Limits (coachAllowance in _shared/limits.ts, Asia/Bangkok calendar): Free 4 per month, Plus 10
// per day (silent fair use). Checked before the AI call; only a saved (successful) review counts.
//
// Responses: 200 { id, lang, stats, review, created_at, remaining } (remaining is null for Plus)
//            400 { error: 'profile_incomplete' } · 401 { error: 'unauthorized' }
//            429 { error: 'limit_reached', reason: 'free_monthly' | 'plus_daily', next_at }
//            422 refused · 500 server_not_configured / db_error · 502 coach_failed · 503 busy
//
// Secrets (set with `supabase secrets set`):
//   ANTHROPIC_API_KEY    required, never shipped in the app
// SUPABASE_URL and the secret key (SUPABASE_SECRET_KEYS, or the legacy SUPABASE_SERVICE_ROLE_KEY)
// are provided by Supabase automatically.
//
// Privacy: only whitelisted numbers and labels go to the AI. Never the name or email. Task and goal
// ids are sent so the coach can name what to change; they are not stored in `stats`.

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';

import { remainingBudget } from '../_shared/budget.ts';
import { changesJsonSchema, cleanChanges, type ChangeContext, type PlanChange } from '../_shared/changes.ts';
import { bangkokMonthStart, coachAllowance, isPlus } from '../_shared/limits.ts';
import { playbookById } from '../_shared/playbooks.ts';
import { bangkokToday, profileFromSettings } from '../_shared/profile.ts';
import { goalProgress, periodMoney, periodStatus } from '../_shared/progress.ts';

const MODEL = 'claude-haiku-5-5';
const DEFAULT_GOAL = 1_000_000;
const DAY_MS = 86_400_000;
const MONTH_DAYS = 30.44;
/**
 * Time for the AI call, counted from the start of the request. Supabase stops a function at about
 * 150 s; enforced with an abort signal (the SDK's `timeout` alone stops counting once headers arrive).
 */
const AI_BUDGET_MS = 100_000;

const CATEGORIES = ['deep', 'client', 'work', 'study', 'health', 'life'] as const;
type Category = (typeof CATEGORIES)[number];
type Lang = 'en' | 'th';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

/* ---------- dates (all plain YYYY-MM-DD, counted in UTC so there is no time zone drift) ---------- */

const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const dayMs = (s: string) => Date.parse(`${s}T00:00:00Z`);
const shift = (s: string, n: number) => new Date(dayMs(s) + n * DAY_MS).toISOString().slice(0, 10);
const between = (a: string, b: string) => Math.round((dayMs(b) - dayMs(a)) / DAY_MS);
const weekdayOf = (s: string) => new Date(dayMs(s)).getUTCDay();

/* ---------- the coach's answer ---------- */

const REVIEW_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['headline', 'summary', 'wins', 'focus', 'changes'],
  properties: {
    headline: { type: 'string', description: 'One short line: the verdict on the week.' },
    summary: { type: 'string', description: '2-4 sentences on pace and what the numbers say.' },
    wins: { type: 'array', items: { type: 'string' }, description: '1-3 specific things that went well.' },
    focus: { type: 'string', description: 'The one thing to focus on next week, one sentence.' },
    changes: changesJsonSchema,
  },
} as const;

/** `suggestions` only exists on old saved reviews; new ones always save it empty */
type Suggestion = { title: string; note: string; category: Category; days: number[]; reason: string };
type Review = {
  headline: string;
  summary: string;
  wins: string[];
  focus: string;
  changes: PlanChange[];
  suggestions: Suggestion[];
};

/** What each bad-habit id in the stats means (ids come from onboarding) */
const HABIT_MEANING = {
  dopamine: 'chasing quick dopamine (endless scrolling, short videos, games)',
  distraction: 'getting distracted while working',
  excuses: 'making excuses',
  procrastination: 'procrastinating',
  lazy: 'feeling lazy / low energy',
  confidence: 'low confidence (avoids reaching out, pricing, showing work)',
} as const;

const SYSTEM = `You are the weekly coach inside "First Million", an app for young people in Thailand working toward their own money goal by a set date, mostly by building their own small business (finding clients, doing focused work) alongside study or a job.

Each week you get the user's real numbers as JSON and write a short, honest weekly review.

The JSON includes:
- goal: their own money goal and goal date; savings: where they are and the pace needed.
- active_period: the current stage of their plan, its dates, its goals with progress (count of target) and the business income logged in it against its target. Coach toward these goals first.
- bad_habits: habits they told us get in their way. Meanings: ${Object.entries(HABIT_MEANING).map(([k, v]) => `${k} = ${v}`).join('; ')}.
- principles: the principles of the path (playbook) their plan follows.

How to coach:
- Start from the pace numbers. Say plainly whether they are on track, close, or behind, and what that means in baht per month. If there is not enough savings history yet, say what to log so next week's review can judge pace.
- Point to specific tasks and period goals by name: what they kept doing and what they skipped.
- If the week shows signs of one of their named bad habits (skipped tasks, low completion), name it kindly and specifically, and give one small, concrete counter-move (for example: phone in another room for the first 30 minutes of deep work). Treat it as a normal obstacle, never a character flaw. No shaming, no guilt, no lectures.
- Be warm and direct, like a mentor a few years older. No hype, no emojis.
- Propose up to 5 concrete changes to their plan ("changes"), most important first. The user reviews each one and applies it with one tap, so each must stand on its own and have a one-sentence reason. Options:
  - add_task: a new repeating task, small enough to start this week, that moves an active period goal, earning, saving, or the habit getting in the way. Prefer client outreach, selling, raising prices, shipping work, tracking spending, and fixing the habit they missed most. Do not add a task they already have.
  - move_task: a new time (and, for a repeating task, new weekdays) for a task they keep skipping at its current time. Moving a repeating task changes it on all its days. Use an empty days array to keep its days.
  - remove_task: drop a task that is clearly not working or crowds the day. Only when the week shows it.
  - set_goal_target: raise or lower an active period goal's target when progress shows it is far too easy or out of reach.
- Times are HH:MM on :00 or :30, inside their waking hours, outside their work/study blocks and not on top of their other tasks (see "plan" below). Use only the task and goal ids you are given. If nothing needs to change, return an empty list.

Limits:
- You coach habits, business building, income and spending. You do not give investment advice: never recommend specific stocks, funds, crypto, trading, loans, or financial products. If investing comes up, say that is a question for a licensed financial adviser.
- Never promise or imply guaranteed income or results. Talk about the plan, structure and proven paths, not certain outcomes.
- Use only the numbers you are given. Do not invent figures.
- Keep it short: the whole review should read in under a minute.`;

/** New projects get SUPABASE_SECRET_KEYS (JSON); older ones get SUPABASE_SERVICE_ROLE_KEY */
function secretKey(): string | undefined {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
    if (keys.default) return keys.default;
  } catch {
    /* fall through */
  }
  return Deno.env.get('SUPABASE_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
}

/* ---------- handler ---------- */

/** Log a database error on the server; the app gets only a fixed message (no raw DB text) */
function dbError(step: string, e: { message: string; code?: string }): Response {
  console.error(`weekly-coach: ${step} failed`, e.code ?? '', e.message);
  return json({ error: 'db_error', message: 'Database error.' }, 500);
}

Deno.serve(async (req) => {
  const startMs = Date.now();
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = secretKey();
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!url || !serviceKey) return json({ error: 'server_not_configured', message: 'Supabase keys are missing.' }, 500);
  if (!apiKey) return json({ error: 'server_not_configured', message: 'ANTHROPIC_API_KEY is not set.' }, 500);

  // who is asking
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: auth, error: authError } = await db.auth.getUser(jwt);
  if (authError || !auth?.user) return json({ error: 'unauthorized' }, 401);
  const userId = auth.user.id;

  // input
  let body: { lang?: unknown; today?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* empty body is fine */
  }
  const lang: Lang = body.lang === 'th' ? 'th' : 'en';
  const now = new Date();
  const serverToday = bangkokToday(now);
  // the phone's date, so "this week" matches what the user sees (allow a day of time zone difference)
  const today = isDay(body.today) && Math.abs(between(serverToday, body.today)) <= 1 ? body.today : serverToday;

  // limit: Free 4 per Bangkok month, Plus 10 per Bangkok day. The month start is never later than
  // the day start, so reviews since the month start cover both.
  const [recent, ent] = await Promise.all([
    db
      .from('coach_reviews')
      .select('created_at')
      .eq('user_id', userId)
      .gte('created_at', bangkokMonthStart(now).toISOString()),
    db.from('entitlements').select('plus, expires_at').eq('user_id', userId).maybeSingle(),
  ]);
  if (recent.error) return dbError('load reviews', recent.error);
  if (ent.error) return dbError('load entitlement', ent.error);
  const plus = isPlus((ent.data ?? null) as { plus: boolean; expires_at: string | null } | null, now);
  const createdAt = ((recent.data ?? []) as { created_at: string }[]).map((r) => r.created_at);
  const allowance = coachAllowance({ plus, createdAt, now });
  if (!allowance.allowed) {
    return json({ error: 'limit_reached', reason: allowance.reason, next_at: allowance.nextAt }, 429);
  }

  // the user's numbers
  let loaded: Loaded | null;
  try {
    loaded = await loadStats(db, userId, today, lang);
  } catch (e) {
    return dbError('load stats', e as Error);
  }
  if (!loaded) return json({ error: 'profile_incomplete' }, 400);
  const { stats, plan, ctx } = loaded;

  // ask the coach
  const client = new Anthropic({ apiKey });
  const remainingMs = remainingBudget(startMs, Date.now(), AI_BUDGET_MS);
  let review: Review;
  try {
    const res = await client.messages.create(
      {
        model: MODEL,
        max_tokens: 8000,
        system: SYSTEM,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: REVIEW_SCHEMA } },
        messages: [
          {
            role: 'user',
            content:
              `Write my weekly review. Reply in ${lang === 'th' ? 'Thai (natural, casual-polite Thai; keep app words like "deep work" in English if that is how they appear in my task list)' : 'English'}.\n\n` +
              `My numbers:\n${JSON.stringify(stats, null, 2)}\n\n` +
              `My plan (ids are for "changes"):\n${JSON.stringify(plan, null, 2)}`,
          },
        ],
      },
      { timeout: remainingMs, maxRetries: 0, signal: AbortSignal.timeout(remainingMs) },
    );
    if (res.stop_reason === 'refusal') return json({ error: 'refused' }, 422);
    if (res.stop_reason === 'max_tokens') return json({ error: 'coach_failed', message: 'Answer was cut off.' }, 502);
    const text = res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    review = clean(JSON.parse(text), ctx);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'busy' }, 503);
    if (e instanceof Anthropic.AuthenticationError) {
      return json({ error: 'server_not_configured', message: 'ANTHROPIC_API_KEY is invalid.' }, 500);
    }
    // details stay in the server log; the app gets a fixed message
    console.error('weekly-coach: AI call failed', e instanceof Anthropic.APIError ? e.status : '', (e as Error).message);
    return json({ error: 'coach_failed', message: 'The coach could not answer.' }, 502);
  }

  // only a saved review counts toward the limit
  const saved = await db
    .from('coach_reviews')
    .insert({ user_id: userId, lang, stats, review, model: MODEL })
    .select('id, lang, stats, review, created_at')
    .single();
  if (saved.error) return dbError('save review', saved.error);

  return json({ ...saved.data, remaining: allowance.left === null ? null : Math.max(0, allowance.left - 1) });
});

/** Keep only well-formed fields; the database limits title to 200 and note to 2000 characters */
function clean(raw: Record<string, unknown>, ctx: ChangeContext): Review {
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  return {
    headline: str(raw.headline, 200),
    summary: str(raw.summary, 1200),
    wins: (Array.isArray(raw.wins) ? raw.wins : []).map((w) => str(w, 300)).filter(Boolean).slice(0, 3),
    focus: str(raw.focus, 300),
    changes: cleanChanges(raw.changes, ctx),
    suggestions: [],
  };
}

/* ---------- numbers ---------- */

// deno-lint-ignore no-explicit-any
type Db = ReturnType<typeof createClient<any>>;
type TaskRow = {
  id: string;
  title: string;
  start_time: string | null;
  end_time: string | null;
  category: string;
  days: number[];
  day: string | null;
  created_at: string;
  period_id: string | null;
  period_goal_id: string | null;
};
type MoneyRow = { day: string; kind: 'biz' | 'job' | 'nw'; amount: number | string };
type PeriodRow = { id: string; seq: number; title: string; start_date: string; end_date: string; money_target: number | string | null };
type GoalRow = { id: string; period_id: string; seq: number; title: string; target: number; adjust: number };
type LogRow = { day: string; habit_id: string };
type Stats = ReturnType<typeof buildStats>;
type Loaded = { stats: Stats; plan: ReturnType<typeof planForCoach>; ctx: ChangeContext };

/** Null when the user has no goal date yet (caller answers 400 profile_incomplete) */
async function loadStats(db: Db, userId: string, today: string, lang: Lang): Promise<Loaded | null> {
  const [settings, money, tasks, periods] = await Promise.all([
    db.from('settings').select('*').eq('user_id', userId).maybeSingle(),
    db.from('money_entries').select('day, kind, amount').eq('user_id', userId).order('day', { ascending: true }),
    db
      .from('tasks')
      .select('id, title, start_time, end_time, category, days, day, created_at, period_id, period_goal_id')
      .eq('user_id', userId),
    db
      .from('periods')
      .select('id, seq, title, start_date, end_date, money_target')
      .eq('user_id', userId)
      .order('start_date', { ascending: true }),
  ]);
  for (const r of [settings, money, tasks, periods]) if (r.error) throw new Error(r.error.message);
  const row = (settings.data ?? {}) as Record<string, unknown>;
  const deadline = isDay(row.goal_date) ? row.goal_date : isDay(row.deadline) ? row.deadline : null;
  if (!deadline) return null;

  const periodRows = (periods.data ?? []) as PeriodRow[];
  const active = periodRows.find((p) => periodStatus(p, today) === 'active') ?? null;
  const goals = active
    ? await db
        .from('period_goals')
        .select('id, period_id, seq, title, target, adjust')
        .eq('user_id', userId)
        .eq('period_id', active.id)
        .order('seq', { ascending: true })
    : { data: [] as GoalRow[], error: null };
  if (goals.error) throw new Error(goals.error.message);

  // logs for the last 7 days, and for the whole active period (goal progress)
  const weekStart = shift(today, -6);
  const logsFrom = active && active.start_date < weekStart ? active.start_date : weekStart;
  const logs = await db
    .from('habit_logs')
    .select('day, habit_id')
    .eq('user_id', userId)
    .gte('day', logsFrom)
    .lte('day', today);
  if (logs.error) throw new Error(logs.error.message);

  const taskRows = (tasks.data ?? []) as TaskRow[];
  const goalRows = (goals.data ?? []) as GoalRow[];
  const stats = buildStats({
    today,
    lang,
    deadline,
    settings: row,
    money: (money.data ?? []) as MoneyRow[],
    tasks: taskRows,
    logs: (logs.data ?? []) as LogRow[],
    periods: periodRows,
    active,
    goals: goalRows,
  });
  // waking hours and blocks, with the same defaults as plan generation
  const profile = profileFromSettings({ ...row, goal_date: deadline }, null, lang);
  const wake = profile?.wake ?? '07:00';
  const bed = profile?.bed ?? '23:00';
  const blocks = profile?.workBlocks ?? [];
  const plan = planForCoach({ today, tasks: taskRows, periods: periodRows, goals: goalRows, wake, bed, blocks });
  const ctx: ChangeContext = {
    taskIds: plan.tasks.map((t) => t.id),
    goalIds: plan.goals.map((g) => g.id),
    wake,
    bed,
    blocks,
  };
  return { stats, plan, ctx };
}

/**
 * What the coach may change: the tasks that are live now (no period or the active period;
 * one-offs from today on), the active period's goals, and the day's frame. No name or email.
 */
function planForCoach(a: {
  today: string;
  tasks: TaskRow[];
  periods: PeriodRow[];
  goals: GoalRow[];
  wake: string;
  bed: string;
  blocks: ChangeContext['blocks'];
}) {
  const periodById = new Map(a.periods.map((p) => [p.id, p]));
  const live = a.tasks.filter((t) => {
    const p = t.period_id ? periodById.get(t.period_id) : undefined;
    if (t.period_id && (!p || periodStatus(p, a.today) !== 'active')) return false;
    return t.day ? t.day >= a.today : true;
  });
  return {
    wake: a.wake,
    bed: a.bed,
    work_study_blocks: a.blocks.map((b) => ({ kind: b.kind, days: b.days, start: b.start, end: b.end })),
    tasks: live.slice(0, 40).map((t) => ({
      id: t.id,
      title: t.title,
      start: t.start_time,
      end: t.end_time,
      days: t.day ? [] : t.days ?? [],
      once_on: t.day,
    })),
    goals: a.goals.map((g) => ({ id: g.id, title: g.title, target: Number(g.target) || 1 })),
  };
}

function buildStats(a: {
  today: string;
  lang: Lang;
  deadline: string;
  settings: Record<string, unknown>;
  money: MoneyRow[];
  tasks: TaskRow[];
  logs: LogRow[];
  periods: PeriodRow[];
  active: PeriodRow | null;
  goals: GoalRow[];
}) {
  const { today, settings } = a;
  const round = (n: number) => Math.round(n);
  const goalNum = Number(settings.money_goal);
  const target = Number.isFinite(goalNum) && goalNum > 0 ? goalNum : DEFAULT_GOAL;
  const daysLeft = Math.max(1, between(today, a.deadline));
  const monthsLeft = daysLeft / MONTH_DAYS;

  // savings: first and latest balance, and the balance about 4 weeks before the latest
  const entries = a.money.map((m) => ({ ...m, amount: Number(m.amount) || 0 })).filter((m) => m.day <= today);
  const nw = entries.filter((m) => m.kind === 'nw');
  const first = nw[0];
  const latest = nw.at(-1);
  const savingsNow = latest?.amount ?? 0;
  const earlier = [...nw].reverse().find((m) => latest && between(m.day, latest.day) >= 21);
  const actualPerMonth =
    latest && earlier ? ((latest.amount - earlier.amount) / between(earlier.day, latest.day)) * MONTH_DAYS : null;
  const neededPerMonth = Math.max(0, target - savingsNow) / monthsLeft;
  const pace =
    actualPerMonth === null
      ? 'not_enough_data'
      : actualPerMonth >= neededPerMonth
        ? 'on_track'
        : actualPerMonth >= neededPerMonth * 0.7
          ? 'close'
          : 'behind';

  // income
  const sum = (from: string, kind: 'biz' | 'job') =>
    entries.filter((m) => m.kind === kind && m.day >= from).reduce((s, m) => s + m.amount, 0);
  const w = shift(today, -6);
  const m4 = shift(today, -27);

  // to-dos: planned vs done for the last 7 days; a plan task only counts inside its period's dates
  const periodById = new Map(a.periods.map((p) => [p.id, p]));
  const done = new Set(a.logs.map((l) => `${l.day}_${l.habit_id}`));
  const days = Array.from({ length: 7 }, (_, i) => shift(today, i - 6));
  const occurs = (t: TaskRow, d: string) => {
    // like the app's occursOn: a task whose period is missing (deleted, or not loaded) never occurs
    if (t.period_id) {
      const p = periodById.get(t.period_id);
      if (!p || periodStatus(p, d) !== 'active') return false;
    }
    return t.day ? t.day === d : (t.days ?? []).includes(weekdayOf(d));
  };
  const perTask = a.tasks
    .map((t) => {
      // don't count days before the task existed
      const activeDays = days.filter((d) => occurs(t, d) && d >= t.created_at.slice(0, 10));
      return {
        title: t.title,
        category: t.category,
        repeats: t.day ? `once on ${t.day}` : (t.days ?? []).map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(','),
        planned: activeDays.length,
        done: activeDays.filter((d) => done.has(`${d}_${t.id}`)).length,
      };
    })
    .filter((t) => t.planned > 0);
  const planned = perTask.reduce((s, t) => s + t.planned, 0);
  const completed = perTask.reduce((s, t) => s + t.done, 0);
  const byCategory: Record<string, { planned: number; done: number }> = {};
  for (const t of perTask) {
    const c = (byCategory[t.category] ??= { planned: 0, done: 0 });
    c.planned += t.planned;
    c.done += t.done;
  }
  const sorted = [...perTask].sort((x, y) => x.done / x.planned - y.done / y.planned);

  // the active plan period, its goals and its business income
  const active = a.active;
  const moneyTarget = active && active.money_target !== null ? Number(active.money_target) : null;
  const activePeriod = active
    ? {
        title: active.title,
        start: active.start_date,
        end: active.end_date,
        days_left: Math.max(0, between(today, active.end_date)),
        business_income_baht: round(periodMoney(entries, active)),
        income_target_baht: moneyTarget !== null && Number.isFinite(moneyTarget) ? round(moneyTarget) : null,
        goals: a.goals.map((g) => {
          const p = goalProgress(
            { id: g.id, adjust: Number(g.adjust) || 0, target: Number(g.target) || 1 },
            active,
            a.tasks,
            a.logs,
          );
          return { title: g.title, count: p.count, target: Number(g.target) || 1, done: p.done };
        }),
      }
    : null;

  const playbook = typeof settings.playbook_id === 'string' ? playbookById(settings.playbook_id) : undefined;
  const habits = Array.isArray(settings.bad_habits)
    ? (settings.bad_habits as unknown[]).filter((h): h is keyof typeof HABIT_MEANING => typeof h === 'string' && h in HABIT_MEANING)
    : [];

  return {
    today,
    goal: {
      target_baht: round(target),
      deadline: a.deadline,
      days_left: daysLeft,
      why: [...((settings.why_reasons as string[]) ?? []), (settings.why_note as string) ?? ''].filter(Boolean),
    },
    savings: {
      now_baht: round(savingsNow),
      start_baht: first ? round(first.amount) : null,
      start_day: first?.day ?? null,
      last_logged: latest?.day ?? null,
      days_since_logged: latest ? between(latest.day, today) : null,
      progress_percent: Math.round((savingsNow / target) * 1000) / 10,
      needed_per_month_baht: round(neededPerMonth),
      actual_per_month_baht: actualPerMonth === null ? null : round(actualPerMonth),
      pace,
    },
    income: {
      business_last_7_days: round(sum(w, 'biz')),
      job_last_7_days: round(sum(w, 'job')),
      business_last_28_days: round(sum(m4, 'biz')),
      job_last_28_days: round(sum(m4, 'job')),
      business_all_time: round(entries.filter((m) => m.kind === 'biz').reduce((s, m) => s + m.amount, 0)),
    },
    active_period: activePeriod,
    bad_habits: habits,
    principles: playbook ? playbook.principles.map((p) => p[a.lang]) : [],
    todos_last_7_days: {
      planned,
      done: completed,
      percent: planned ? Math.round((completed / planned) * 100) : null,
      by_category: byCategory,
      most_skipped: sorted.slice(0, 5).filter((t) => t.done < t.planned),
      most_kept: [...sorted].reverse().slice(0, 5).filter((t) => t.done > 0),
      all_tasks: a.tasks.slice(0, 40).map((t) => t.title),
    },
  };
}
