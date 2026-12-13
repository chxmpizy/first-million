// First Million: AI weekly coach
//
// The app calls this function once a week. It reads the user's own numbers (goal date,
// savings, income, to-do completion), asks Claude for a short review plus 3 tasks the
// user can add in one tap, saves the review and returns it.
//
// Secrets (set with `supabase secrets set`):
//   ANTHROPIC_API_KEY    required, never shipped in the app
//   COACH_WEEKLY_LIMIT   optional, reviews per user per 7 days (default 3)
// SUPABASE_URL and the secret key (SUPABASE_SECRET_KEYS, or the legacy SUPABASE_SERVICE_ROLE_KEY)
// are provided by Supabase automatically.

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';

const MODEL = 'claude-haiku-5-5';
const GOAL = 1_000_000;
const STARTING_SAVINGS = 8_000;
const DEFAULT_DEADLINE = '2029-01-24';
const WEEKLY_LIMIT = Number(Deno.env.get('COACH_WEEKLY_LIMIT') ?? 3) || 3;
const DAY_MS = 86_400_000;
const MONTH_DAYS = 30.44;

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
  required: ['headline', 'summary', 'wins', 'focus', 'suggestions'],
  properties: {
    headline: { type: 'string', description: 'One short line: the verdict on the week.' },
    summary: { type: 'string', description: '2-4 sentences on pace and what the numbers say.' },
    wins: { type: 'array', items: { type: 'string' }, description: '1-3 specific things that went well.' },
    focus: { type: 'string', description: 'The one thing to focus on next week, one sentence.' },
    suggestions: {
      type: 'array',
      description: 'Exactly 3 concrete tasks for next week.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'note', 'category', 'days', 'reason'],
        properties: {
          title: { type: 'string', description: 'Short task title, max 60 characters, starts with a verb.' },
          note: { type: 'string', description: '2-4 short steps, one per line.' },
          category: { type: 'string', enum: [...CATEGORIES] },
          days: {
            type: 'array',
            items: { type: 'integer' },
            description: 'Weekdays to repeat on (0 = Sunday ... 6 = Saturday). Empty array = one-off task.',
          },
          reason: { type: 'string', description: 'One sentence: why this moves the goal.' },
        },
      },
    },
  },
} as const;

type Suggestion = { title: string; note: string; category: Category; days: number[]; reason: string };
type Review = { headline: string; summary: string; wins: string[]; focus: string; suggestions: Suggestion[] };

const SYSTEM = `You are the weekly coach inside "First Million To-Do", an app for young people in Thailand saving their first 1,000,000 baht by a set date, mostly by building their own small business (finding clients, doing focused work) alongside study or a job.

Each week you get the user's real numbers as JSON and write a short, honest weekly review.

How to coach:
- Start from the pace numbers. Say plainly whether they are on track, close, or behind, and what that means in baht per month. If there is not enough savings history yet, say what to log so next week's review can judge pace.
- Point to specific tasks from their list by name: what they kept doing and what they skipped.
- Be warm and direct, like a mentor a few years older. No shaming, no hype, no emojis.
- Suggest exactly 3 tasks for next week. Each must be small enough to start this week, tied to earning more, saving more, or protecting the habits that make that possible. Prefer client outreach, selling, raising prices, shipping work, tracking spending, and fixing the habit they missed most. Do not repeat a task they already have unless you change it meaningfully.
- Use the "days" field for recurring tasks (for example [1,3,5]) and an empty array for a one-off task.

Limits:
- You coach habits, business building, income and spending. You do not give investment advice: never recommend specific stocks, funds, crypto, trading, loans, or financial products, and never promise returns. If investing comes up, say that is a question for a licensed financial adviser.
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

Deno.serve(async (req) => {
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
  const serverToday = new Date().toISOString().slice(0, 10);
  // the phone's date, so "this week" matches what the user sees (allow a day of time zone difference)
  const today = isDay(body.today) && Math.abs(between(serverToday, body.today)) <= 1 ? body.today : serverToday;

  // weekly limit
  const since = new Date(Date.now() - 7 * DAY_MS).toISOString();
  const recent = await db
    .from('coach_reviews')
    .select('created_at')
    .eq('user_id', userId)
    .gte('created_at', since)
    .order('created_at', { ascending: true });
  if (recent.error) {
    return json({ error: 'db_error', message: 'Run supabase/migrations/0004_coach.sql first. ' + recent.error.message }, 500);
  }
  if ((recent.data?.length ?? 0) >= WEEKLY_LIMIT) {
    const oldest = Date.parse(recent.data![0].created_at);
    return json(
      { error: 'limit_reached', limit: WEEKLY_LIMIT, next_at: new Date(oldest + 7 * DAY_MS).toISOString() },
      429,
    );
  }

  // the user's numbers
  let stats: ReturnType<typeof buildStats>;
  try {
    stats = await loadStats(db, userId, today);
  } catch (e) {
    return json({ error: 'db_error', message: (e as Error).message }, 500);
  }

  // ask the coach
  const client = new Anthropic({ apiKey });
  let review: Review;
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system: SYSTEM,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: REVIEW_SCHEMA } },
      messages: [
        {
          role: 'user',
          content:
            `Write my weekly review. Reply in ${lang === 'th' ? 'Thai (natural, casual-polite Thai; keep app words like "deep work" in English if that is how they appear in my task list)' : 'English'}.\n\n` +
            `My numbers:\n${JSON.stringify(stats, null, 2)}`,
        },
      ],
    });
    if (res.stop_reason === 'refusal') return json({ error: 'refused' }, 422);
    if (res.stop_reason === 'max_tokens') return json({ error: 'coach_failed', message: 'Answer was cut off.' }, 502);
    const text = res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    review = clean(JSON.parse(text));
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'busy' }, 503);
    if (e instanceof Anthropic.AuthenticationError) {
      return json({ error: 'server_not_configured', message: 'ANTHROPIC_API_KEY is invalid.' }, 500);
    }
    if (e instanceof Anthropic.APIError) return json({ error: 'coach_failed', message: e.message }, 502);
    return json({ error: 'coach_failed', message: (e as Error).message }, 502);
  }

  const saved = await db
    .from('coach_reviews')
    .insert({ user_id: userId, lang, stats, review, model: MODEL })
    .select('id, lang, stats, review, created_at')
    .single();
  if (saved.error) return json({ error: 'db_error', message: saved.error.message }, 500);

  return json({ ...saved.data, remaining: Math.max(0, WEEKLY_LIMIT - (recent.data?.length ?? 0) - 1) });
});

/** Keep only well-formed fields; the database limits title to 200 and note to 2000 characters */
function clean(raw: Review): Review {
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const suggestions = (Array.isArray(raw.suggestions) ? raw.suggestions : [])
    .map((s) => ({
      title: str(s.title, 120),
      note: str(s.note, 1000),
      category: (CATEGORIES as readonly string[]).includes(s.category) ? s.category : 'work',
      days: [...new Set((Array.isArray(s.days) ? s.days : []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(),
      reason: str(s.reason, 300),
    }))
    .filter((s) => s.title)
    .slice(0, 3);
  return {
    headline: str(raw.headline, 200),
    summary: str(raw.summary, 1200),
    wins: (Array.isArray(raw.wins) ? raw.wins : []).map((w) => str(w, 300)).filter(Boolean).slice(0, 3),
    focus: str(raw.focus, 300),
    suggestions,
  };
}

/* ---------- numbers ---------- */

// deno-lint-ignore no-explicit-any
type Db = ReturnType<typeof createClient<any>>;
type TaskRow = { id: string; title: string; category: string; days: number[]; day: string | null; created_at: string };
type MoneyRow = { day: string; kind: 'biz' | 'job' | 'nw'; amount: number | string };

async function loadStats(db: Db, userId: string, today: string) {
  const weekStart = shift(today, -6);
  const [settings, money, tasks, logs] = await Promise.all([
    db.from('settings').select('*').eq('user_id', userId).maybeSingle(),
    db.from('money_entries').select('day, kind, amount').eq('user_id', userId).order('day', { ascending: true }),
    db.from('tasks').select('id, title, category, days, day, created_at').eq('user_id', userId),
    db.from('habit_logs').select('day, habit_id').eq('user_id', userId).gte('day', weekStart).lte('day', today),
  ]);
  for (const r of [settings, money, tasks, logs]) if (r.error) throw new Error(r.error.message);
  return buildStats(
    today,
    (settings.data ?? {}) as Record<string, unknown>,
    (money.data ?? []) as MoneyRow[],
    (tasks.data ?? []) as TaskRow[],
    (logs.data ?? []) as { day: string; habit_id: string }[],
  );
}

function buildStats(
  today: string,
  settings: Record<string, unknown>,
  money: MoneyRow[],
  tasks: TaskRow[],
  logs: { day: string; habit_id: string }[],
) {
  const round = (n: number) => Math.round(n);
  const deadline = isDay(settings.deadline) ? settings.deadline : DEFAULT_DEADLINE;
  const daysLeft = Math.max(1, between(today, deadline));
  const monthsLeft = daysLeft / MONTH_DAYS;

  // savings: latest balance, and the balance about 4 weeks earlier
  const entries = money.map((m) => ({ ...m, amount: Number(m.amount) || 0 })).filter((m) => m.day <= today);
  const nw = entries.filter((m) => m.kind === 'nw');
  const latest = nw.at(-1);
  const savingsNow = latest?.amount ?? STARTING_SAVINGS;
  const earlier = [...nw].reverse().find((m) => latest && between(m.day, latest.day) >= 21);
  const actualPerMonth =
    latest && earlier ? ((latest.amount - earlier.amount) / between(earlier.day, latest.day)) * MONTH_DAYS : null;
  const neededPerMonth = Math.max(0, GOAL - savingsNow) / monthsLeft;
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
    entries.filter((m) => m.kind === kind && m.day >= from).reduce((a, m) => a + m.amount, 0);
  const w = shift(today, -6);
  const m4 = shift(today, -27);

  // to-dos: planned vs done for the last 7 days
  const done = new Set(logs.map((l) => `${l.day}_${l.habit_id}`));
  const days = Array.from({ length: 7 }, (_, i) => shift(today, i - 6));
  const occurs = (t: TaskRow, d: string) => (t.day ? t.day === d : (t.days ?? []).includes(weekdayOf(d)));
  const perTask = tasks
    .map((t) => {
      // don't count days before the task existed
      const active = days.filter((d) => occurs(t, d) && d >= t.created_at.slice(0, 10));
      return {
        title: t.title,
        category: t.category,
        repeats: t.day ? `once on ${t.day}` : (t.days ?? []).map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(','),
        planned: active.length,
        done: active.filter((d) => done.has(`${d}_${t.id}`)).length,
      };
    })
    .filter((t) => t.planned > 0);
  const planned = perTask.reduce((a, t) => a + t.planned, 0);
  const completed = perTask.reduce((a, t) => a + t.done, 0);
  const byCategory: Record<string, { planned: number; done: number }> = {};
  for (const t of perTask) {
    const c = (byCategory[t.category] ??= { planned: 0, done: 0 });
    c.planned += t.planned;
    c.done += t.done;
  }
  const sorted = [...perTask].sort((a, b) => a.done / a.planned - b.done / b.planned);

  return {
    today,
    goal: {
      target_baht: GOAL,
      deadline,
      days_left: daysLeft,
      why: [...((settings.why_reasons as string[]) ?? []), (settings.why_note as string) ?? ''].filter(Boolean),
    },
    savings: {
      now_baht: round(savingsNow),
      last_logged: latest?.day ?? null,
      days_since_logged: latest ? between(latest.day, today) : null,
      progress_percent: Math.round((savingsNow / GOAL) * 1000) / 10,
      needed_per_month_baht: round(neededPerMonth),
      actual_per_month_baht: actualPerMonth === null ? null : round(actualPerMonth),
      pace,
    },
    income: {
      business_last_7_days: round(sum(w, 'biz')),
      job_last_7_days: round(sum(w, 'job')),
      business_last_28_days: round(sum(m4, 'biz')),
      job_last_28_days: round(sum(m4, 'job')),
      business_all_time: round(entries.filter((m) => m.kind === 'biz').reduce((a, m) => a + m.amount, 0)),
    },
    todos_last_7_days: {
      planned,
      done: completed,
      percent: planned ? Math.round((completed / planned) * 100) : null,
      by_category: byCategory,
      most_skipped: sorted.slice(0, 5).filter((t) => t.done < t.planned),
      most_kept: [...sorted].reverse().slice(0, 5).filter((t) => t.done > 0),
      all_tasks: tasks.slice(0, 40).map((t) => t.title),
    },
  };
}
