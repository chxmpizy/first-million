# First Million landing page: design (short)

Approved by the founder on 2026-12-15.

## Intent

One public marketing page. It explains First Million to people who have never heard of it, and it gets them to take one next step. Before launch, that step is joining a waitlist. After launch, the step becomes downloading the app. The aim is to build an audience before the App Store and Play launch.

## Goals

- Thai first, with an EN switch on the same page.
- Say what the app does in a few seconds: a personal plan toward a first ฿1,000,000, followed 30 minutes at a time, with a weekly coach.
- One main action: **Join the waitlist** (now). It turns into App Store / Play buttons after launch, by changing one setting.
- Use the same words and facts as the store listing (`docs/launch/store-listing.md`) and the app: pricing, limits, and what goes to the AI.

## Non-goals and anti-goals

- Non-goals: no accounts, no server, no analytics or tracking scripts, and no blog.
- Anti-goal: no income promises, earnings claims, money testimonials or "guaranteed" wording. It is a planning tool, not financial advice. The page must not say more than the store listing does.

## Constraints

- A static file with no build step and no external scripts. Hosted on GitHub Pages next to the legal pages, at `docs/index.html` → `https://chxmpizy.github.io/first-million/`.
- It must work on a phone first, and on desktop.
- The look matches the app: light grey background (`#E9EAED`), near-white cards, black buttons (`#1D1D1F`), pastel accents (`#A8CBF3` blue and the category pastels), and a dark mode that follows the device.
- The waitlist uses an external form (Tally or Google Forms). The page only links to it. The founder creates the form and pastes its URL. Until then the button points to a placeholder.

## Approaches considered

1. **Static HTML in `docs/` on GitHub Pages (picked).** It needs no new hosting, sits beside the legal pages, costs nothing, and the founder can edit it.
2. Expo web export of the app as the site. Rejected: it is heavy, it is a marketing page and not the app, and it would load the whole app bundle.
3. A site builder (Framer, Webflow, Carrd). Rejected for now: it adds an account and a monthly cost, and it keeps the copy away from the repo. It can still be done later.

## Page, top to bottom

1. Header: wordmark "First Million", TH/EN switch, and a small "Join waitlist" button.
2. Hero: "ล้านแรก เริ่มจากแผน" / "Your first million starts with a plan", the 30-minute subtitle, the main button, and a phone mockup of Today in 30-minute slots. The mockup is drawn in HTML/CSS and uses the category pastels.
3. Problem: you want to make money but don't know what to do, how to do it, or what to do each day.
4. How it works, in 3 steps: tell it about you (money, day, skills, habits) → get a plan built from paths that worked for others → follow it 30 minutes at a time, with a weekly coach.
5. Features: Today, Plan, Coach, Money, each as a small card with a mockup.
6. Pricing: Free (1 AI plan, 4 coach reviews a month) and Plus (฿99/month or ฿790/year with a 7-day free trial; re-tune any time, unlimited reviews with fair use). Plus a line about auto-renewal.
7. Privacy line: no name or email goes to the AI, and you can delete your account in Settings.
8. FAQ: about 4 short questions, including "Is this financial advice?" (no).
9. Final call to action, and a footer with Privacy, Terms, and the © placeholder.

## Left to the builder

The exact copy wording within these rules, the mockup details, the spacing, and the motion. Motion stays subtle and respects reduced-motion settings.
