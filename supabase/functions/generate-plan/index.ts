// First Million: personal plan generator
//
// POST { mode: 'first' | 'retune', lang: 'en' | 'th', playbook?: true } with the user's JWT.
// Builds the user's plan (periods -> goals -> tasks in 30-minute slots) from their profile and a
// playbook. Claude drafts it; validatePlan checks it; one retry with the errors; otherwise the
// playbook fallback. `playbook: true` ("Use the standard plan") skips the AI and saves the playbook
// plan directly; the limit and consent checks still apply. save_plan() writes it in one transaction.
//
// Responses: 200 { periods, source } · 400 { error: 'profile_incomplete' } · 401 { error: 'unauthorized' }
//            403 { error: 'plus_required' } (Free, plan already made)
//            429 { error: 'limit_reached', reason: 'plan_daily', next_at } (Plus, PLUS_PLAN_DAILY used today)
//            500 { error: 'failed' }
// Generations are counted in plan_generations (service role only); save_plan() re-checks the limit.
//
// Secrets (set with `supabase secrets set`):
//   ANTHROPIC_API_KEY    optional: without it every plan comes from the playbook fallback
// SUPABASE_URL and the secret key (SUPABASE_SECRET_KEYS, or the legacy SUPABASE_SERVICE_ROLE_KEY)
// are provided by Supabase automatically.

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';

import { remainingBudget, shouldRetry, type AttemptOutcome } from '../_shared/budget.ts';
import { bangkokDayStart, canGeneratePlan, isPlus, nextBangkokDayStart } from '../_shared/limits.ts';
import { fallbackPlan, planJsonSchema, validatePlan, type DraftPlan, type PlanProfile } from '../_shared/plan.ts';
import { pickPlaybook, type Playbook } from '../_shared/playbooks.ts';
import { bangkokToday, profileFromSettings } from '../_shared/profile.ts';
import { freeSlots } from '../_shared/slots.ts';

const MODEL = 'claude-sonnet-5-5';
const MAX_TOKENS = 16_000;
/**
 * Total time for all AI work, counted from the start of the request. Supabase stops a function at
 * about 150 s, so this leaves room for the playbook fallback and save_plan. Enforced with an abort
 * signal: the SDK's `timeout` alone stops counting once response headers arrive, so it doesn't
 * bound a long token stream.
 */
const AI_BUDGET_MS = 110_000;
/** Start the retry only if at least this much of the budget is left */
const MIN_RETRY_MS = 45_000;

type Lang = 'en' | 'th';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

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

/* ---------- prompt ---------- */

function systemPrompt(pb: Playbook): string {
  return `You build personal plans inside "First Million", an app for young people in Thailand working toward their own money goal by a set date, mostly by building a small business alongside study or a job.

You get the user's profile as JSON and return one plan as JSON that matches the schema. Base it on this playbook (a founder-curated path; fit it to the user's time, skills and money, don't copy it blindly):

<playbook>
${JSON.stringify(pb)}
</playbook>

Hard rules (a plan that breaks any of them is rejected):
- 1 to 12 periods. Period 1 starts on "today". Each next period starts the day after the previous one ends. The last period ends exactly on the goal date. Dates are YYYY-MM-DD. Period seq is 1, 2, 3… in order.
- Each period has 1 to 6 goals. Goal seq is unique within its period. Goal target is a whole-number count of at least 1 (for example 10 outreach messages, 2 clients).
- moneyTarget is a number ≥ 0 (money to earn in that period) or null.
- Each task repeats weekly on "days" (distinct weekdays, 0 = Sunday … 6 = Saturday, at least one).
- Task start and end are HH:MM on :00 or :30 only, end later than start on the same clock day (never crossing midnight).
- Tasks sit inside the user's waking hours (wake to bed) and never overlap a work or study block on the same weekday.
- Tasks in the same period never overlap each other on the same weekday.
- On each weekday, a period's tasks use at most "maxTaskSlotsPerWeekday" 30-minute slots (given in the profile). Leave the rest free.
- goalSeq is the seq of a goal in the same period, or null for routines and habit guardrails.
- Titles 1–200 characters, start with a verb; notes up to 2000 characters, 2–4 short steps one per line.
- category is one of deep, client, work, study, health, life. Set remind true on the first task of each day.

How to plan:
- Use the playbook's periods, goals and tasks as the backbone; size them to the user's free time and goal window (a short window means fewer, shorter periods).
- Add guardrail tasks for the user's bad habits and keep routines light.
- Money targets should add up to roughly what is still needed (goal minus current balance), weighted toward later periods.
- Copy never promises or implies guaranteed income. Talk about a plan, structure and proven paths. No investment, trading, crypto or loan advice.`;
}

function userPrompt(p: PlanProfile, today: string, retry?: { errors: string[]; previous: string }): string {
  const maxTaskSlotsPerWeekday = Array.from({ length: 7 }, (_, wd) =>
    Math.floor(freeSlots(p.wake, p.bed, p.workBlocks, wd).length * 0.6),
  );
  const language =
    p.lang === 'th'
      ? 'Thai (natural, casual-polite Thai; keep common English business words in English where Thai speakers do)'
      : 'English';
  let text =
    `Build my plan. Write every title and note in ${language}.\n\n` +
    `today: ${today}\n` +
    `My profile:\n${JSON.stringify({ ...p, maxTaskSlotsPerWeekday }, null, 2)}`;
  if (retry) {
    text +=
      `\n\nYour previous plan was rejected. Fix every one of these problems and return the whole plan again:\n` +
      retry.errors.slice(0, 40).map((e) => `- ${e}`).join('\n') +
      `\n\nPrevious plan:\n${retry.previous}`;
  }
  return text;
}

/** One structured-output call, aborted when `remainingMs` runs out. Null text = stopped early (refusal, max_tokens …). */
async function draft(client: Anthropic, system: string, user: string, remainingMs: number): Promise<string | null> {
  const res = await client.messages
    .stream(
      {
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: planJsonSchema } },
        messages: [{ role: 'user', content: user }],
      },
      { timeout: remainingMs, maxRetries: 0, signal: AbortSignal.timeout(remainingMs) },
    )
    .finalMessage();
  if (res.stop_reason !== 'end_turn') return null;
  return res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
}

/**
 * Claude's plan, validated; one retry with the errors after a validation failure if the budget allows.
 * Null on any failure, abort or stop (caller falls back to the playbook).
 */
async function aiPlan(
  apiKey: string,
  pb: Playbook,
  p: PlanProfile,
  today: string,
  startMs: number,
): Promise<DraftPlan | null> {
  const client = new Anthropic({ apiKey });
  const system = systemPrompt(pb);
  let retry: { errors: string[]; previous: string } | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    const remainingMs = remainingBudget(startMs, Date.now(), AI_BUDGET_MS);
    if (remainingMs <= 0) return null;
    let outcome: AttemptOutcome;
    try {
      const text = await draft(client, system, userPrompt(p, today, retry), remainingMs);
      if (text === null) {
        outcome = 'stopped';
      } else {
        let raw: unknown;
        try {
          raw = JSON.parse(text);
        } catch {
          raw = undefined;
        }
        const check = raw === undefined ? null : validatePlan(raw, p, today);
        if (check?.ok) return { ...check.plan, source: 'ai' };
        const errors = check ? check.errors : ['reply was not valid JSON'];
        console.warn('generate-plan: plan rejected', errors.length, errors.slice(0, 5));
        retry = { errors, previous: text.slice(0, 20_000) };
        outcome = 'invalid';
      }
    } catch (e) {
      console.error('generate-plan: AI call failed or timed out', e instanceof Anthropic.APIError ? e.status : '', (e as Error).message);
      outcome = 'error';
    }
    const left = remainingBudget(startMs, Date.now(), AI_BUDGET_MS);
    if (!shouldRetry({ outcome, remainingMs: left, minMs: MIN_RETRY_MS })) return null;
  }
  return null;
}

/* ---------- handler ---------- */

Deno.serve(async (req) => {
  const startMs = Date.now();
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = secretKey();
  if (!url || !serviceKey) return json({ error: 'failed', message: 'Supabase keys are missing.' }, 500);

  // who is asking
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: auth, error: authError } = await db.auth.getUser(jwt);
  if (authError || !auth?.user) return json({ error: 'unauthorized' }, 401);
  const userId = auth.user.id;

  // input
  let body: { mode?: unknown; lang?: unknown; playbook?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* empty body is fine */
  }
  const lang: Lang = body.lang === 'th' ? 'th' : 'en';
  const playbookOnly = body.playbook === true;
  const now = new Date();
  const today = bangkokToday(now);

  // load
  const [settings, nw, ent, gensAll, gensToday] = await Promise.all([
    db.from('settings').select('*').eq('user_id', userId).maybeSingle(),
    db
      .from('money_entries')
      .select('amount')
      .eq('user_id', userId)
      .eq('kind', 'nw')
      .order('day', { ascending: false })
      .limit(1)
      .maybeSingle(),
    db.from('entitlements').select('plus, expires_at').eq('user_id', userId).maybeSingle(),
    db.from('plan_generations').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    db
      .from('plan_generations')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', bangkokDayStart(now).toISOString()),
  ]);
  for (const r of [settings, nw, ent, gensAll, gensToday]) {
    if (r.error) {
      console.error('generate-plan: load failed', r.error.message);
      return json({ error: 'failed' }, 500);
    }
  }
  const row = (settings.data ?? null) as Record<string, unknown> | null;

  // gate: counted from plan_generations (the user can't write it), before any AI spend
  const plus = isPlus((ent.data ?? null) as { plus: boolean; expires_at: string | null } | null, now);
  const limited = (reason: 'plus_required' | 'plan_daily') =>
    reason === 'plus_required'
      ? json({ error: 'plus_required' }, 403)
      : json({ error: 'limit_reached', reason: 'plan_daily', next_at: nextBangkokDayStart(new Date()).toISOString() }, 429);
  const gate = canGeneratePlan({ plus, lifetimeCount: gensAll.count ?? 0, todayCount: gensToday.count ?? 0 });
  if (!gate.allowed) return limited(gate.reason);

  // consent is required server-side too (the app only reaches here after the consent step)
  if (typeof row?.consent_version !== 'string' || !row.consent_version) return json({ error: 'profile_incomplete' }, 400);

  const balanceNum = nw.data ? Number((nw.data as { amount: unknown }).amount) : NaN;
  const profile = profileFromSettings(row, Number.isFinite(balanceNum) ? balanceNum : null, lang);
  if (!profile || profile.goalDate <= today) return json({ error: 'profile_incomplete' }, 400);

  // playbook: always picked from the current skills; stored when it changes
  const playbook = pickPlaybook(profile.skills);
  if (row?.playbook_id !== playbook.id || row?.playbook_version !== playbook.version) {
    const upd = await db
      .from('settings')
      .update({ playbook_id: playbook.id, playbook_version: playbook.version })
      .eq('user_id', userId);
    if (upd.error) console.error('generate-plan: storing playbook failed', upd.error.message);
  }

  // plan: AI first, playbook fallback on any failure; the playbook only when asked for it
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  const fallback = () => fallbackPlan(profile, playbook, today);
  let plan: DraftPlan =
    (apiKey && !playbookOnly ? await aiPlan(apiKey, playbook, profile, today, startMs) : null) ?? fallback();

  // save_plan re-checks the limit under a per-user lock and raises 'plan_limit_reached: <reason>'
  const save = () => db.rpc('save_plan', { p_user: userId, p_from: today, p_plan: plan, p_plus: plus });
  const overLimit = (e: { message: string } | null) => {
    const m = e?.message.match(/plan_limit_reached: (plus_required|plan_daily)/);
    return m ? (m[1] as 'plus_required' | 'plan_daily') : null;
  };
  let saved = await save();
  let over = overLimit(saved.error);
  if (over) return limited(over);
  if (saved.error && plan.source === 'ai') {
    console.error('generate-plan: saving AI plan failed, using playbook', saved.error.message);
    plan = fallback();
    saved = await save();
    over = overLimit(saved.error);
    if (over) return limited(over);
  }
  if (saved.error) {
    console.error('generate-plan: save_plan failed', saved.error.message);
    return json({ error: 'failed' }, 500);
  }

  return json({ periods: plan.periods.length, source: plan.source ?? 'playbook' });
});
