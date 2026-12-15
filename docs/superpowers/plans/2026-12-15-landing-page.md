# Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Thai-first, EN-switchable marketing page for First Million at `docs/index.html`, served by GitHub Pages.

**Architecture:** One self-contained static HTML file with inline CSS and a small inline script that handles the TH/EN switch and the "CTA mode" (waitlist or stores). It has no build step and loads no external resources. A Jest test reads the file and checks the rules the spec fixes.

**Tech Stack:** HTML, CSS, vanilla JS (inline), and Jest for the content checks (already in the repo).

**Spec:** `docs/superpowers/specs/2026-12-15-landing-page-design.md`

## Global Constraints

- **File:** `docs/index.html`. It is self-contained: no `<script src>`, no `<link rel="stylesheet">` to another host, no web fonts, no analytics, and no `<img src>` pointing to another host.
- **Language:** Thai first (`<html lang="th">`), with the TH/EN switch on the same page. Every visible string exists in both languages.
- **Colours:** background `#E9EAED`, surface `#F8F8F9`, text `#161618`, button `#1D1D1F`, accent `#A8CBF3`. Category pastels `#A8CBF3 #F5C9AE #C8E6B5 #D7CCF4 #B9E4DD #E7E0D2`. Dark mode follows `prefers-color-scheme`, using bg `#0E0E10`, surface `#1B1B1E`, text `#F3F3F5`, and an inverted button.
- **Facts must match `docs/launch/store-listing.md`:**
  - Free gets 1 AI plan and 4 coach reviews a month.
  - Plus is ฿99/month, or ฿790/year with a 7-day free trial, and renews automatically.
  - No name or email is sent to the AI.
- **No income promises:** no "guarantee", "รับประกัน", "earn ฿", or "รวย" claims. The page must state "not financial advice" / "ไม่ใช่คำแนะนำทางการเงิน", and say no income is guaranteed.
- **Links:**
  - Privacy: `legal/privacy.html`
  - Terms: `legal/terms.html`
  - Waitlist: the single constant `WAITLIST_URL` (placeholder `#waitlist-form-url`)
  - Store links: `APP_STORE_URL` and `PLAY_URL` (empty until launch)
- **Main button:** "Join the waitlist" while the store URLs are empty. It becomes App Store and Play buttons once they are set.

## Review Focus

1. Narrow phones (320–375 px): no horizontal scroll, and the hero mockup must not overflow. A CSS check uses `max-width: 100%`, and the hero stacks into one column below 760 px.
2. The EN switch must change every visible string, with no Thai left in EN mode. The test checks that every `data-th` element also has `data-en`.
3. Reduced motion: no animation when `prefers-reduced-motion: reduce`. The test checks that this media query exists.
4. Keyboard and screen reader: the language switch is a real `<button>` with `aria-pressed`, every link has text, and the phone mockup is `aria-hidden`.
5. Placeholder URL: until the founder sets `WAITLIST_URL`, the waitlist button must not navigate to a broken `#` silently. It scrolls to the FAQ line that says the waitlist opens soon.

---

### Task 1: Content checks and the page

**Files:**
- Create: `docs/index.html`
- Test: `src/__tests__/landing-page.test.ts`

**Interfaces:**
- Produces:
  - In `docs/index.html`, the constants `WAITLIST_URL`, `APP_STORE_URL` and `PLAY_URL` at the top of the inline script.
  - Translatable elements carry `data-th` and `data-en` attributes.
  - The switch is `button#lang` with `aria-pressed`.

- [ ] **Step 1: Write the failing test** in `src/__tests__/landing-page.test.ts`. It reads `docs/index.html` with `fs`, then asserts:
  - the file exists, and contains `lang="th"`
  - there is no `<script src=`, no `<link rel="stylesheet" href="http`, and no `src="http`
  - every element with `data-th=` also has `data-en=` (count of `data-th=` equals count of `data-en=`, and the count is > 20)
  - it contains `legal/privacy.html` and `legal/terms.html`
  - it contains `99`, `790`, `7`, and `4` near "coach"/"โค้ช" (checked with simple regexes `/฿?99/`, `/฿?790/`)
  - it contains `ไม่ใช่คำแนะนำทางการเงิน` and `not financial advice`
  - no forbidden claims: `/guarantee(d)? (income|earnings|profit)/i`, `/รับประกันรายได้/`, `/get rich/i` return no match outside the negated disclaimer sentence. The test removes the known disclaimer sentences first, then searches.
  - it contains `prefers-reduced-motion` and `prefers-color-scheme: dark`
  - it contains `id="lang"` and `aria-pressed`

- [ ] **Step 2: Run** `npx jest landing-page`. Expected: FAIL (file missing).

- [ ] **Step 3: Write `docs/index.html`** with the sections from the spec, in order: header, hero (with the CSS phone mockup of Today in 30-minute slots, coloured by category), problem, 3-step how-it-works, 4 feature cards (Today, Plan, Coach, Money), pricing (Free and Plus), privacy line, FAQ (4 questions, including "Is this financial advice?"), final CTA, and footer (Privacy, Terms, © placeholder `[YEAR] [YOUR NAME OR BUSINESS]`).
  - The inline script does three things:
    - sets the language from `localStorage` / `navigator.language`
    - swaps `textContent` from `data-th` / `data-en`
    - renders the CTA as the waitlist or as store buttons, based on the URL constants
  - The heading copy follows the spec. The hero headline is "ล้านแรก เริ่มจากแผน" / "Your first million starts with a plan", with the subtitle "แผนล้านแรก ทีละ 30 นาที" / "Your first ฿1M, 30 min at a time".

- [ ] **Step 4: Run** `npx jest landing-page`. Expected: PASS. Then run `npx jest`; all suites should pass.

- [ ] **Step 5: Commit** `git commit -m "Landing page" -- docs/index.html src/__tests__/landing-page.test.ts`

### Task 2: Browser check and launch note

**Files:**
- Modify: `docs/launch/manual-steps.md`, adding a "Landing page" section: create the waitlist form, set `WAITLIST_URL`, then set the store URLs at launch. The page goes live with GitHub Pages from `docs/`.

- [ ] **Step 1: Open `docs/index.html` in the browser preview** at 375×812 and at desktop width. Check: no horizontal scroll, TH→EN switch changes all text, and dark mode reads well.
- [ ] **Step 2: Fix what the check finds**, then re-run `npx jest landing-page`. Expected: PASS.
- [ ] **Step 3: Commit** `git commit -m "Landing page launch note" -- docs/index.html docs/launch/manual-steps.md`
