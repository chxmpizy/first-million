# Store privacy answers (App Store Connect + Google Play Console)

Draft: have a Thai lawyer or PDPA service review before launch.

These answers match `docs/legal/privacy.html` and the code as of 2026-12-15
(`supabase/migrations/*.sql`, `supabase/functions/*`, `src/lib/purchases.ts`, `src/lib/profile.ts`).
If you add any SDK (analytics, crash reporting, ads, push) or a new data field, update this file,
the Privacy Policy and both store forms together.

Facts the answers rest on:

- Server data (Supabase, region `[REGION — founder fills in, e.g. Singapore ap-southeast-1]`):
  email + hashed password or Apple ID (auth), `settings` (display name, role, age range, birthday and target age if the
  user sets the goal by age, monthly income, money goal, goal date, why reasons + why note, wake/bed time,
  work/study blocks, skills, bad habits, review day, consent version/time), `tasks`, `habit_logs` (task
  completions), `checks`, `money_entries`, `periods`, `period_goals`, `coach_reviews`, `entitlements`,
  `plan_generations` (timestamps of plan builds, for the Free/Plus limits).
- Anthropic (AI) gets: role, age range, income, savings balance, money goal/date, schedule, skills, bad
  habits (plan); goal, why reasons + why note, money totals, wake/bed time, work/study blocks, active
  period dates + income target + goals (titles, progress), tasks (ids, titles, categories, start/end
  times, days, completion) (coach). Never name, email, birthday, task/money notes. Anthropic is a service provider acting for us.
- RevenueCat gets the Supabase user ID as `appUserID` plus store receipts. No name or email.
- Payment by Apple/Google. Sign in with Apple. Notifications are local only (no push token).
- No ads, no analytics, no crash reporting, no tracking, no advertising ID.
- Settings → Delete account deletes the auth user and every row (ON DELETE CASCADE) and asks
  RevenueCat to delete the customer. It does not cancel a store subscription.
- All traffic is HTTPS.

URLs:

- Privacy Policy: `https://chxmpizy.github.io/first-million/legal/privacy.html`
- Terms of Use (Apple "EULA" / custom terms field and paywall link): `https://chxmpizy.github.io/first-million/legal/terms.html`
- Account deletion page (Google Play asks for a web link): `https://chxmpizy.github.io/first-million/legal/privacy.html#delete-en`

---

## Apple: App Privacy ("App Store Connect → App Privacy")

**Do you or your third-party partners collect data from this app?** Yes.

For every data type below the answers are the same:

- **Used to track you?** No.
- **Linked to the user's identity?** Yes.
- **Purposes:** App Functionality only. (Not Third-Party Advertising, Developer's Advertising or
  Marketing, Analytics, Product Personalization, or Other Purposes.)

  Note on "Product Personalization": Apple defines it as customising what the user sees, such as
  recommendations. The plan is the app's core function, so App Functionality is the honest answer. If the
  reviewer disagrees, adding Product Personalization is also accurate; it changes nothing else.

| Apple category | Data type to tick | What it is in First Million |
|---|---|---|
| Contact Info | Name | Optional display name (`settings.display_name`) |
| Contact Info | Email Address | Sign-in email (or Apple private relay email) |
| Financial Info | Other Financial Info | Monthly income, savings balance, money goal, money log entries |
| User Content | Other User Content | Tasks, task notes, period goals, "why" reasons and note, coach reviews |
| Identifiers | User ID | Supabase user ID (also sent to RevenueCat) |
| Purchases | Purchase History | Plus status, product and expiry (via RevenueCat) |
| Other Data | Other Data Types | Age range, birthday + target age (optional), role, daily schedule, skills, self-reported habits, task completions |

**Do not tick:** Health & Fitness, Location, Sensitive Info, Contacts, Browsing History, Search History,
Usage Data (no analytics), Diagnostics (no crash reporting), Payment Info (Apple handles payment),
Credit Info, Device ID, Physical Address, Phone Number, Photos or Videos, Audio, Gameplay Content,
Customer Support, Emails or Text Messages.

**Tracking:** No. The app does not track users across other companies' apps or websites, so no App
Tracking Transparency prompt and no `NSUserTrackingUsageDescription` are needed.

**Privacy Policy URL:** the Privacy Policy URL above.

**Account deletion (guideline 5.1.1(v))**: in-app, Settings → Delete account.

---

## Google Play: Data safety ("Play Console → App content → Data safety")

### Overview questions

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | Yes |
| Is all of the user data collected by your app encrypted in transit? | Yes |
| Which of the following methods of account creation does your app support? | Username and password (email); "OAuth" is not used on Android (Sign in with Apple is iOS only) |
| Do you provide a way for users to request that their data is deleted? | Yes: in the app (Settings → Delete account) and via the web link above (email request) |
| Delete account URL | `https://chxmpizy.github.io/first-million/legal/privacy.html#delete-en` |
| Does your app contain ads? | No |
| Independent security review | No |

**Shared:** No for every type. Google does not count transfers to service providers that process data on
your behalf (Supabase, Anthropic, RevenueCat) as "sharing".

**Processed ephemerally:** No (the data is stored).

### Data types

All are **Collected: Yes · Shared: No · Purpose: App functionality** (plus **Account management** where
marked). None is used for Analytics, Developer communications, Advertising or marketing, Fraud prevention,
or Personalization.

| Google category | Data type | Required or optional | Purposes | What it is |
|---|---|---|---|---|
| Personal info | Name | Optional | App functionality | Display name |
| Personal info | Email address | Required | App functionality, Account management | Sign-in email |
| Personal info | User IDs | Required | App functionality, Account management | Supabase user ID (sent to RevenueCat) |
| Personal info | Other info | Optional | App functionality | Age range, birthday + target age (if goal set by age), role, schedule, skills, self-reported habits |
| Financial info | Purchase history | Optional (only if the user subscribes) | App functionality | Plus status, product and expiry |
| Financial info | Other financial info | Optional | App functionality | Income, savings, money goal, money log |
| App activity | Other user-generated content | Optional | App functionality | Tasks, notes, goals, "why" note, coach reviews |
| App activity | Other actions | Optional | App functionality | Task completions and checklist ticks |

**Do not tick:** Location, Health and fitness, Messages, Photos and videos, Audio, Files and docs,
Calendar, Contacts, Web browsing, App info and performance (no crash logs or diagnostics), Device or
other IDs, Financial info → User payment info / Credit score, Personal info → Address / Phone number /
Race and ethnicity / Political or religious beliefs / Sexual orientation.

"Required or optional" follows Google's rule: optional means the user can use the app without giving it.
Email is required to have an account. Skipping setup steps leaves the profile fields empty.

### Other Play Console items

- **Privacy policy:** the Privacy Policy URL above.
- **Target audience and content:** choose the age groups to match the age requirement the lawyer picks in
  the Terms (13+ or 18+). If any group under 13 is selected, the Families policy applies; do not select it.
- **Financial features declaration:** the app is a personal planning and tracking tool; it does not
  provide loans, banking, crypto, trading or investment services. `[LAWYER/FOUNDER: confirm the answer]`
