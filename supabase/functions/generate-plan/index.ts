// First Million: personal plan generator
//
// POST { mode: 'first' | 'retune', lang: 'en' | 'th' } with the user's JWT.
// Builds the user's plan (periods -> goals -> tasks in 30-minute slots) from their profile and a
// playbook. Claude drafts it; validatePlan checks it; one retry with the errors; otherwise the
// playbook fallback. save_plan() writes it in one transaction.
//
// Responses: 200 { periods, source } · 400 { error: 'profile_incomplete' } · 401 { error: 'unauthorized' }
//            403 { error: 'plus_required' } · 500 { error: 'failed' }
//
// Secrets (set with `supabase secrets set`):
//   ANTHROPIC_API_KEY    optional: without it every plan comes from the playbook fallback
// SUPABASE_URL and the secret key (SUPABASE_SECRET_KEYS, or the legacy SUPABASE_SERVICE_ROLE_KEY)
// are provided by Supabase automatically.

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';

import { canGeneratePlan, isPlus } from '../_shared/limits.ts';
import { fallbackPlan, planJsonSchema, validatePlan, type DraftPlan, type PlanProfile } from '../_shared/plan.ts';
import { pickPlaybook, playbookById, type Playbook } from '../_shared/playbooks.ts';
import { bangkokToday, profileFromSettings } from '../_shared/profile.ts';
import { freeSlots } from '../_shared/slots.ts';

const MODEL = 'claude-sonnet-5-5';
const MAX_TOKENS = 32_000;
/** Per AI call; two calls must fit inside the Edge Function's wall-clock limit */
const CALL_TIMEOUT_MS = 70_000;
/** Don't start the retry after this much time has gone by */
const RETRY_DEADLINE_MS = 75_000;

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

/** One structured-output call. Returns the raw JSON text, or null if the answer is unusable. */
async function draft(client: Anthropic, system: string, user: string): Promise<string | null> {
  const res = await client.messages
    .stream(
      {
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: planJsonSchema } },
        messages: [{ role: 'user', content: user }],
      },
      { timeout: CALL_TIMEOUT_MS, maxRetries: 0 },
    )
    .finalMessage();
  if (res.stop_reason !== 'end_turn') return null; // refusal, max_tokens …
  return res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
}

/** Claude's plan, validated; one retry with the errors. Null on any failure (caller falls back). */
async function aiPlan(apiKey: string, pb: Playbook, p: PlanProfile, today: string): Promise<DraftPlan | null> {
  const started = Date.now();
  const client = new Anthropic({ apiKey });
  const system = systemPrompt(pb);
  let retry: { errors: string[]; previous: string } | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0 && Date.now() - started > RETRY_DEADLINE_MS) return null;
    let text: string | null;
    try {
      text = await draft(client, system, userPrompt(p, today, retry));
    } catch (e) {
      console.error('generate-plan: AI call failed', e instanceof Anthropic.APIError ? e.status : '', (e as Error).message);
      return null;
    }
    if (text === null) continue;
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      retry = { errors: ['reply was not valid JSON'], previous: text.slice(0, 20_000) };
      continue;
    }
    const check = validatePlan(raw, p, today);
    if (check.ok) return { ...check.plan, source: 'ai' };
    console.warn('generate-plan: plan rejected', check.errors.length, check.errors.slice(0, 5));
    retry = { errors: check.errors, previous: text.slice(0, 20_000) };
  }
  return null;
}

/* ---------- handler ---------- */

Deno.serve(async (req) => {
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
  let body: { mode?: unknown; lang?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* empty body is fine */
  }
  const lang: Lang = body.lang === 'th' ? 'th' : 'en';
  const now = new Date();
  const today = bangkokToday(now);

  // load
  const [settings, nw, ent] = await Promise.all([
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
  ]);
  for (const r of [settings, nw, ent]) {
    if (r.error) {
      console.error('generate-plan: load failed', r.error.message);
      return json({ error: 'failed' }, 500);
    }
  }
  const row = (settings.data ?? null) as Record<string, unknown> | null;

  // gate
  const plus = isPlus((ent.data ?? null) as { plus: boolean; expires_at: string | null } | null, now);
  const planGeneratedAt = typeof row?.plan_generated_at === 'string' ? row.plan_generated_at : null;
  if (!canGeneratePlan({ plus, planGeneratedAt })) return json({ error: 'plus_required' }, 403);

  const balanceNum = nw.data ? Number((nw.data as { amount: unknown }).amount) : NaN;
  const profile = profileFromSettings(row, Number.isFinite(balanceNum) ? balanceNum : null, lang);
  if (!profile || profile.goalDate <= today) return json({ error: 'profile_incomplete' }, 400);

  // playbook: keep the stored one, else pick by skills and store it
  const stored = typeof row?.playbook_id === 'string' ? playbookById(row.playbook_id) : undefined;
  const playbook = stored ?? pickPlaybook(profile.skills);
  if (!stored) {
    const upd = await db
      .from('settings')
      .update({ playbook_id: playbook.id, playbook_version: playbook.version })
      .eq('user_id', userId);
    if (upd.error) console.error('generate-plan: storing playbook failed', upd.error.message);
  }

  // plan: AI first, playbook fallback on any failure
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  const fallback = () => fallbackPlan(profile, playbook, today);
  let plan: DraftPlan = (apiKey ? await aiPlan(apiKey, playbook, profile, today) : null) ?? fallback();

  let saved = await db.rpc('save_plan', { p_user: userId, p_from: today, p_plan: plan });
  if (saved.error && plan.source === 'ai') {
    console.error('generate-plan: saving AI plan failed, using playbook', saved.error.message);
    plan = fallback();
    saved = await db.rpc('save_plan', { p_user: userId, p_from: today, p_plan: plan });
  }
  if (saved.error) {
    console.error('generate-plan: save_plan failed', saved.error.message);
    return json({ error: 'failed' }, 500);
  }

  return json({ periods: plan.periods.length, source: plan.source ?? 'playbook' });
});
