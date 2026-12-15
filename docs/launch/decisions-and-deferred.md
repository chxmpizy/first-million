# Decisions made during the build, and deferred items

Written at the end of the public-launch build (branch worktree-public-launch). Each ruling is a call made on the founder's behalf; each says what it costs if wrong.

## Rulings

- lint gate = no NEW lint errors; a task that edits a file with a pre-existing lint error fixes it — why: baseline already red — cost if wrong: some pre-existing errors remain at the end (listed in final report).
- outward-facing steps (apply migration to the live Supabase project, deploy functions, set secrets, App Store/Play/RevenueCat console setup, EAS build/submit, GitHub Pages publish, Supabase dashboard toggles) are NOT done by subagents; collected into docs/launch/manual-steps.md for the founder — why: side effects outside the worktree need the human — cost: founder does them by hand.
- SQL verified on a throwaway local Postgres cluster (psql/postgres available) with a stub auth schema; Edge Functions verified by review + Jest on _shared (no deno installed) — why: no Supabase CLI/deno locally, no downloads — cost: deno type errors could surface at deploy.
- manual device checks (expo start / dev build) replaced by tests + tsc + lint; listed for the founder — why: subagents can't drive devices here — cost: UI bugs found later.
- T10 deletes phase-card.tsx / rule-row.tsx on this branch without asking — why: founder's uncommitted edits live only in the main checkout and are untouched; deletion on branch is reversible — cost: founder re-applies edits if wanted.
- pull-next-in only moves one-off (day-dated, non-recurring) tasks — a one-tap action must not rewrite a weekly routine — cost if wrong: users can't pull recurring tasks (they can edit them instead)
- serialize adjust mutations with TanStack mutation scope (no new migration/RPC) — keeps DB schema stable — cost if wrong: slower rapid taps
- Task 10 owns all remaining founder-personal copy in src (incl. login hero) — it is the "remove founder content" task — cost if wrong: small i18n churn
- deleting phase-card/rule-row on branch is fine — founder's uncommitted edits live only in main checkout, untouched — cost if wrong: none, main checkout intact
- client-outreach copy (preview_1 "DM 5 clients", min_body, commit_1, streak, etc.) stays — it is the app's generic method (spec example "5 client DMs"), not personal data — cost if wrong: copy tweak later
- EN App Store subtitle → "Your first ฿1M, 30 min a time" (29 chars) — store limit 30 — cost if wrong: founder edits one line
- trim Thai keywords to ≤100 UTF-8 bytes — safe under either reading of Apple's limit — cost if wrong: fewer Thai keywords
- plan-generation limits move to a new migration 0006 (plan_generations table, recheck in save_plan) rather than editing 0005 — safe whether or not 0005 is already applied — cost if wrong: one extra migration file
- Plus plan re-tune cap PLUS_PLAN_DAILY = 3 per Bangkok day — bounds Sonnet cost, generous for real use — cost if wrong: change one constant
- Apple token revocation stays a documented pre-submission task, not in the fix wave — needs the founder's .p8 key to verify — cost if wrong: App Review rejection until done
- park final finding 8 (no second fix wave per process) and surface it to the founder as the first follow-up — not a security hole, user can retry reset — cost if wrong: a confused user on a rare failure

## Open finding (parked) — fixed later in 6ecd10d

- Password reset: if `updateUser` fails after `verifyOtp` signs the user in, the login screen unmounts and the error is never shown — the user ends up signed in with the old password. Fix: hold the session in `src/lib/auth.tsx` while a recovery flag is set, or sign out and show the error from a mounted component.

## Deferred minors

- Task 1: minor (deferred): slots tests lack fromMin/slotIndexAt/bed==wake/24:00/cross-midnight buildDay cases; buildDay test doesn't assert kind 'planned'
- Task 1: minor (deferred): after-midnight slots checked against plan-day weekday — document (Task 11 treats as next date)
- Task 1: minor (deferred): off-grid wake/bed widen window to partial edge slots, undocumented
- Task 1: minor (deferred): _shared/__tests__ could be bundled by supabase deploy — check at deploy
- Task 2: minor (deferred): save_plan search_path could be 'public, pg_temp'
- Task 2: minor (deferred): duplicate goal seq / unknown goalSeq silently mapped → Task 6 validatePlan must reject
- Task 2: minor (deferred): no unique (user_id, seq) on periods
- Task 3: minor (deferred): num() coerces '  '/[] to 0; '' untested
- Task 4: minor (deferred): work blocks end<=start / no days not guarded or hinted in day-step
- Task 4: minor (deferred): INCOME_VALUE midpoints undocumented ('15'→10000, '100p'→120000)
- Task 4: minor (deferred): finishError daysLeft<=0 duplicates validateGoalDate
- Task 4: minor (deferred): src/components/README.md:68 still says focus/age/income kept on device
- Task 5: minor (deferred): dopamine guardrail title not verb-first; no verb-first test
- Task 5: minor (deferred): founder-history wording ("past projects stalled", "debts to clear") — neutralize
- Task 5: minor (deferred): moneyShare test ≤1 float-fragile (use 1+1e-9)
- Task 6: minor (deferred): isInt accepts huge seq/target/goalSeq → save_plan ::int throws (fails safely)
- Task 6: minor (deferred): per-weekday placement fragments templates; duplicate guardrails if habits repeat; two reminders some days
- Task 7: minor (deferred): Free-user concurrent 'first' race (double AI cost); extra 'message' field in 500; validation errors logged; cap maths duplicated in prompt vs plan.ts loadCap
- Task 7: minor (deferred): live check must confirm source 'ai' (SDK call shape/signal unverified under Deno); refusal fallbacks not used
- Task 8: minor (deferred): playbookById not memoized; width 48 literal + raw start_time; no resume after app close mid-generation
- Task 8: minor (deferred): planModeFrom test lives in tasks.test.ts (needs supabase mock) — move to plan-queries test
- Task 9: minor (deferred): after-midnight tail attributed to new calendar day (nowIndex/pull); ROW_H 24 vs 32 free rows; header comment numbering; CategoryFilter/TaskSections unused
- Task 9: minor (deferred): "end past 24:00" test non-discriminating; dead <=24*60 guard
- Task 10: minor (deferred): stale edit state in period-card/goal-row; useChecks/useToggleCheck dead; stale Goals-tab comments
- Task 10: minor (deferred): scoped mutations delay optimistic display of queued taps; targetAge default 30 magic number
- Task 11: minor (deferred): wrapped-window start-day gap in reminderDates (start from day before when wrapped); fallback end '23:59' off-grid; permission denial leaves switch on silently; period-load gap cancels period reminders; confirm DATE trigger channelId on Android; no time wheel (text fields + snap)
- Task 12: minor (deferred): coach count-then-insert race; zero remaining budget → AbortSignal.timeout(0) (guard with busy 503); stale limit card after nextAt; Thai spacing before {date}; why_note free text sent to AI; placeholder paywall.tsx must be REPLACED by Task 14
- Task 13: minor (deferred): move_task empty days skips work-block check; add_task "applied" by title heuristic; ApplyError index is subset position; cross-midnight ranges rejected; smoke-test changes anyOf schema after deploy
- Task 14: minor (deferred): late CANCELLATION can shorten newer renewal (store event_timestamp_ms); onboarding paywall retry after save error re-buys; usePlus hides entitlement errors; configurePurchases ready before logIn resolves, no logOut on sign-out (→Task 15); PLUS badge literal; "Apple Account" wording; legal links hidden until Task 16 sets URLs (MUST before submission); deno check webhook before deploy
- Task 15: minor (deferred): Apple token revocation on delete (5.1.1(v), pre-submission); validateGoalDate lives in components; deleteAccount 401 retry should fall through to local sign-out; no delete-account handler tests
- Task 15: minor (deferred): deleteAccount treats any 401 as already-deleted (expired JWT → silent sign-out without deletion; final review should weigh); cold-start no-session clears notifications (harmless); Apple token revocation still TODO pre-submission
- Task 17: minor (deferred): review notif not rescheduled when permission granted later; module-level attempted/readyBanner survive user switch (reset on session end); banner lost if Today unmounts mid-request
- Task 18: minor (deferred): EN Play full description is a pointer not pasted copy; double blank line in TH section
- Final fix wave: minor (deferred): auto review since=planGeneratedAt skips the week after a Plus re-tune (use consentedAt/earlier); backfill misses users who already nulled plan_generated_at (one extra plan, one time); late event after TRANSFER can re-enable from-user

## Code review pass (after the build)

- Fixed: password-reset error lost (6ecd10d); offline account deletion reported as done (d0e260c); Plus re-tune bounced silently (dc48f2d); "Use the standard plan" now skips the AI — needs generate-plan redeploy (8ec5712); all 5 lint errors (408f304); dead code from the old Today/Weeks/Goals screens (1d87c34).
