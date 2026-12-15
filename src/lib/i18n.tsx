import "./storage-polyfill";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "en" | "th";
const STORAGE_KEY = "fm.lang";

const en = {
  // tabs
  tab_today: "Today",
  tab_money: "Money",
  tab_plan: "Plan",
  tab_settings: "Settings",

  // login
  login_title1: "First million",
  login_title2: "starts with a plan.",
  login_sub:
    "One day, one week at a time. Track tasks, see progress, log every baht.",
  email: "Email",
  password: "Password",
  sign_in: "Sign in",
  wrong_credentials: "Wrong email or password",
  create_account: "Create account",
  password_new: "Password (at least {n} characters)",
  err_email: "Enter a valid email address",
  err_password: "Use at least {n} characters for your password",
  err_rate_limit:
    "Too many emails were sent. Wait a few minutes and try again.",
  err_user_exists:
    "An account with this email already exists. Sign in instead.",
  err_weak_password:
    "That password is too easy to guess. Try a longer one with letters and numbers.",
  signup_check_email:
    "Check your email and tap the link to confirm your account, then sign in here.",
  signup_hint: "You can delete your account and data any time in Settings.",
  forgot_password: "Forgot password?",
  reset_title: "Reset your password",
  reset_email_hint: "Enter your account email. We'll send you a code.",
  reset_send: "Send code",
  reset_code_sent:
    "If an account uses this email, a code is on its way. Check your inbox.",
  reset_code_hint: "Enter the code from the email and choose a new password.",
  reset_code: "Code from the email",
  reset_bad_code:
    "That code is wrong or has expired. Check it or send a new one.",
  reset_save: "Set new password",
  reset_resend: "Send a new code",
  reset_back: "Back to sign in",
  reset_save_failed:
    "Your password was not changed. Request a new code and try again.",
  apple_failed: "Couldn't sign in with Apple. Try again.",
  setup_title: "Supabase is not set up yet",
  setup_body:
    "Copy .env.example to .env, fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY, then restart with npx expo start -c (see README.md)",
  preview_1: "DM 5 clients",
  preview_2: "Deep work 90 min",
  preview_3: "First income",
  preview_3_sub: "Milestone",

  // today
  greet_morning: "Good morning",
  greet_afternoon: "Good afternoon",
  greet_evening: "Good evening",
  tagline: "Your first million, one plan",
  headline_1: "Win today,",
  headline_2: "one task at a time.",
  done_today: "Done today",
  done_on: "Done · {date}",
  streak: "Client + work streak",
  focus_time: "Focus time",
  overview: "Last {n} days",
  overview_sub: "{p}% of planned tasks done",
  tasks_today: "Today's tasks",
  tasks_on: "Tasks · {date}",
  add_task: "Add task",
  part_anytime: "Anytime",
  now: "Now",
  up_next: "Up next",
  slot_work: "Work",
  slot_study: "Study",
  slot_free: "Free",
  slot_free_pull: "Free: pull next task in",
  pull_next_in: "Pull next task in",
  no_tasks: "Nothing planned for this day. Tap + to add a task.",
  min_title: "Bad day? Do the minimum",
  min_body: "DM 1 client and work 25 minutes. Miss 1 day, never 2 in a row.",
  steps: "{n} steps",

  // categories
  cat_deep: "Deep work",
  cat_client: "Clients",
  cat_work: "Work",
  cat_study: "Class",
  cat_health: "Health",
  cat_life: "Life",

  // task editor
  new_task: "New task",
  edit_task: "Edit task",
  f_title: "Title",
  f_title_ph: "What needs doing?",
  f_note: "Details",
  f_note_ph: "Steps or notes, one per line",
  f_time: "Time",
  f_start: "Start",
  f_end: "End",
  f_time_hint:
    "24-hour, on the hour or half hour, e.g. 06:30. Leave empty for anytime.",
  f_remind: "Remind me",
  f_remind_hint: "A notification at the start time, for the next 7 days.",
  f_remind_need_time: "Set a start time to get a reminder.",
  f_goal_line: "Goal: {goal}",
  f_category: "Category",
  f_repeat: "Repeat",
  repeat_weekly: "Weekly",
  repeat_once: "One day only",
  every_day: "Every day",
  weekdays: "Weekdays",
  save: "Save",
  cancel: "Cancel",
  delete: "Delete",
  delete_task: "Delete task",
  delete_task_q: "Delete this task?",
  delete_task_body: "It will disappear from every day it repeats on.",
  err_title: "Add a title",
  err_time: "Use HH:MM (24-hour)",
  err_end: "End must be after start",
  err_end_only: "Add a start time too",
  err_days: "Pick at least one day",
  err_date: "Date must be YYYY-MM-DD",
  save_failed: "Couldn't save",
  task_missing: "This task no longer exists.",

  // savings card
  savings_now: "Savings now",
  starting_value: " (starting value)",
  of_goal: "of {goal}",
  days_left: "Days left",
  biz_total: "Business total",
  this_month: "This month",

  // money
  money_title: "Money",
  money_sub: "Log every payment. Update savings once a month.",
  income_month: "Income this month",
  best_month: "Best month",
  savings: "Savings",
  new_entry: "New entry",
  kind_biz: "Business",
  kind_job: "Salary",
  kind_nw: "Savings balance",
  note: "Note",
  date_format: "Date must be YYYY-MM-DD",
  split_title: "Money split",
  split_body:
    "A simple habit: set aside a share of every payment first, then spend the rest.\nKeep money you need soon somewhere low-risk, like a savings deposit.",
  recent: "Recent",
  hold_delete: "Hold to delete",
  empty_money:
    'No entries yet. Start with "Savings balance" and enter what you have now (or 0 if you are starting from nothing).',
  delete_entry_q: "Delete this entry?",

  // plan
  plan_title: "Your plan",
  plan_sub: "Periods and goals built around your day",
  period_upcoming: "Upcoming",
  period_active: "Now",
  period_done: "Done",
  period_money: "Business income this period",
  period_money_set: "Set an income target for this period",
  goal_title_ph: "Goal",
  goal_target: "Target",
  goal_add: "Add a goal",
  goal_plus: "Add one",
  goal_minus: "Remove one",
  goal_edit: "Edit",
  plan_empty: "No plan yet",
  plan_empty_body:
    "Set up your plan to get periods, goals and a daily schedule.",
  plan_setup: "Set up my plan",
  settings: "Settings",
  deadline: "Goal date",
  language: "Language",
  sign_out: "Sign out",
  sign_out_q: "Sign out?",
  st_profile: "Profile",
  st_edit_profile: "Edit profile",
  st_profile_note:
    "Saving updates your profile. Your current plan stays as it is.",
  st_retune: "Re-tune my plan",
  st_retune_detail: "Rebuild your plan from your current profile",
  st_plus_only: "Plus",
  st_retune_q: "Re-tune your plan?",
  st_retune_body:
    "Your plan from today on is rebuilt from your current profile. Past days and your money log stay.",
  st_review_day: "Weekly review day",
  st_review_day_body: "The day your coach looks back at your week.",
  st_app: "App",
  st_reminders: "Daily reminders",
  st_remind_denied:
    "Notifications are off for this app. Turn them on in your phone settings.",
  st_subscription: "Subscription",
  st_plus_active: "Plus is active",
  st_free: "Free plan",
  st_get_plus: "See Plus",
  st_manage_sub: "Manage subscription",
  st_legal: "Legal",
  st_delete: "Delete account",
  st_delete_body:
    "This permanently deletes your account, plan, tasks, money log and coach reviews. It cannot be undone. Deleting your account does not cancel a Plus subscription: cancel it first under Manage subscription.",
  st_delete_q: "Delete your account?",
  st_delete_final: "All your data is deleted for good. This cannot be undone.",
  st_delete_go: "Delete my account",
  st_delete_failed: "Couldn't delete your account",

  // intro
  skip: "Skip",
  next: "Next",

  // setup
  back: "Back",
  continue: "Continue",
  ob_lang_title: "Pick your language",
  ob_lang_body:
    "Starter tasks will be written in this language. You can switch any time in Settings.",
  ob_finish_title: "Set your finish line",
  ob_finish_body: "When do you want to reach ฿1,000,000?",
  finish_age: "By an age",
  finish_date: "By a date",
  birthday: "Your birthday",
  target_age: "Target age",
  finish_date_label: "Finish line date",
  finish_result: "{date} · {n} days from today",
  err_birthday: "Enter a date as YYYY-MM-DD",
  err_future: "The finish line must be in the future",
  ob_savings_title: "Where are you starting?",
  ob_savings_body:
    "Your total savings right now. It becomes your first entry in Money. Leave empty to skip.",
  ob_savings_same:
    "Matches your latest savings entry, nothing new will be added.",
  ob_why_title: "What's your why?",
  ob_why_body: "Pick what drives you. It shows up on the hard days.",
  why_family: "Comfort for my family",
  why_independence: "Standing on my own",
  why_freedom: "Freedom of time",
  why_security: "Financial security",
  why_note_ph: "In your own words (optional)",
  ob_commit_title: "One last promise",
  ob_commit_body: "Bad days will happen. On those days, do just the minimum:",
  commit_1: "Reach out to 1 client",
  commit_2: "Work 25 focused minutes",
  commit_3: "Miss 1 day, never 2 in a row",
  commit_btn: "I commit",
  remember_why: "Remember why",
  replay: "Replay setup",
  replay_body: "Walk through the setup again. Nothing gets deleted.",
  close: "Close",
  err_amount: "Enter a number, e.g. 8000",
  need_migration:
    "Run supabase/migrations/0003_onboarding.sql in Supabase first.",
  // onboarding redesign
  welcome_tag: "your plan to\n฿1,000,000",
  begin: "Begin",
  ob_footnote: "Your answers won't limit any features.",
  ob_you_title: "What should we call you?",
  ob_you_body: "Your name stays in the app. It is never sent to the AI.",
  ob_name_ph: "Your name (optional)",
  ob_role_q: "What describes you best?",
  role_student: "Student",
  role_employee: "Employee",
  role_freelancer: "Freelancer",
  role_owner: "Business owner",
  role_other: "Something else",
  ob_day_title: "What does your day look like?",
  ob_day_body: "We plan tasks around your waking hours and your busy blocks.",
  ob_wake: "Wake up",
  ob_bed: "Bedtime",
  ob_blocks: "Work or study blocks",
  ob_blocks_hint: "Up to 3. We will not plan tasks inside them.",
  block_work: "Work",
  block_study: "Study",
  block_add: "Add a block",
  block_remove: "Remove",
  block_err_days: "Pick at least one day for this block.",
  block_err_time: "The end time must be later than the start time.",
  block_from: "From",
  block_to: "To",
  ob_str_title: "What are you good at, or want to grow?",
  ob_str_body: "Pick any. We use these to choose proven paths for you.",
  skill_ai: "AI tools",
  skill_coding: "Coding",
  skill_content: "Content creation",
  skill_writing: "Writing",
  skill_design: "Design",
  skill_sales: "Sales",
  skill_other: "Something else",
  ob_hab_title: "What gets in your way?",
  ob_hab_body: "Be honest. The plan builds in ways around these.",
  habit_dopamine: "Chasing quick dopamine",
  habit_distraction: "Getting distracted",
  habit_excuses: "Making excuses",
  habit_procrastination: "Procrastinating",
  habit_lazy: "Feeling lazy",
  habit_confidence: "Low confidence",
  ob_consent_title: "Before we build your plan",
  ob_consent_body:
    "Your answers, without your name or email and with your age as a range, are sent to an AI service to build your plan. You can delete your account and data any time in Settings.",
  consent_check:
    "I agree to the Privacy Policy and Terms, and to my answers being sent to an AI service to build my plan.",
  consent_privacy: "Privacy Policy",
  consent_terms: "Terms of Use",
  pace_sub: "This helps us plan at your pace.",
  q_focus: "What matters most to you right now?",
  focus_save: "Save more",
  focus_save_d:
    "Update your savings each month and see exactly how far you are from ฿1M.",
  focus_spend: "Spend less",
  focus_spend_d:
    "Follow the money split rules and catch small leaks before they add up.",
  focus_income: "Grow my income",
  focus_income_d:
    "Log every baht you earn and find out what your best months have in common.",
  focus_business: "Build a business",
  focus_business_d:
    "Daily client outreach and deep work blocks to land your first customers.",
  focus_other: "Something else",
  inter1_a: "That was ",
  inter1_b: "the first step",
  inter1_c: " toward your first million.",
  inter1_body:
    "Here you get a daily plan, a money log and a weekly coach, all pointed at one number.",
  q_age: "How old are you?",
  age_u18: "Under 18",
  age_18_22: "18–22",
  age_23_26: "23–26",
  age_27_34: "27–34",
  age_35: "35+",
  q_income: "How much do you earn a month?",
  income_sub: "A rough range is fine. It is used to shape your plan.",
  inc_0: "Not earning yet",
  inc_15: "Under ฿15,000",
  inc_30: "฿15,000–30,000",
  inc_50: "฿30,000–50,000",
  inc_100: "฿50,000–100,000",
  inc_100p: "More than ฿100,000",
  inter2_a: "You're building ",
  inter2_b: "a plan that grows with you.",
  inter2_c: "",
  inter2_body:
    "Next: your finish line, where you start, and the routines that get you there.",
  q_remind: "When should we nudge you?",
  remind_sub: "Short daily reminders to plan, check in and log your money.",
  remind_morning: "Morning",
  remind_day: "During the day",
  remind_evening: "Evening",
  remind_web: "Reminders work in the iPhone and Android app.",
  remind_denied:
    "Notifications are off for this app. Turn them on in Settings to get reminders, or tap Continue.",
  notif_morning_t: "Plan your day",
  notif_morning_b: "Pick the 3 tasks that move you closer to ฿1M today.",
  notif_day_t: "Quick check-in",
  notif_day_b: "One task done yet? 25 focused minutes counts.",
  notif_evening_t: "Close the day",
  notif_evening_b: "Tick off your tasks and log any money that came in.",
  notif_review_t: "Your weekly review is ready",
  notif_review_b: "Open the coach to see how your week went.",
  review_ready_banner: "Your weekly review is ready",
  feat_title_a: "Your first million ",
  feat_title_b: "starts here.",
  feat_plan: "Daily plan",
  feat_plan_d: "Tasks with times and steps, so you always know what is next.",
  feat_money: "Money log",
  feat_money_d: "Income and savings in one place. Watch the gap to ฿1M shrink.",
  feat_coach: "Weekly coach",
  feat_coach_d:
    "An AI review each week: on pace or not, plus plan changes you can apply in one tap.",
  feat_goals: "Milestones",
  feat_goals_d: "Periods and clear checkpoints, built around your day.",
  lets_go: "Let's go",
  pr_generating: "Building your plan",
  pr_generating_sub: "This can take a minute or two. Keep the app open.",
  pr_error_title: "We couldn't build your plan",
  pr_error_body:
    "Check your connection and try again, or start with the standard plan.",
  pr_error_profile:
    "Your setup is missing a goal date. Go back to setup and add one.",
  pr_limit_title: "You've rebuilt your plan a lot today",
  pr_limit_body:
    "Your current plan stays as it is. You can rebuild it again on {date}.",
  pr_limit_body_later:
    "Your current plan stays as it is. You can rebuild it again tomorrow.",
  pr_retry: "Try again",
  pr_setup: "Back to setup",
  pr_skip: "Go to the app",
  pr_standard: "Use the standard plan",
  pr_plus_pending_title: "Your Plus is still activating",
  pr_plus_pending_body:
    "Your Plus is still activating. Try again in a minute. Your current plan stays as it is.",
  pr_plus_needed_title: "Building a new plan needs Plus",
  pr_plus_needed_body:
    "Your current plan stays as it is. With Plus you can rebuild it from your latest setup.",
  pr_ready_title: "Your plan is ready",
  pr_ready_sub: "A structure for the weeks ahead. Adjust it any time.",
  pr_first_period: "First stretch",
  pr_goals: "Goals for this stretch",
  pr_today: "Today",
  pr_today_none:
    "Nothing is scheduled for today. Your first tasks start tomorrow.",
  pr_principles: "Principles to keep",
  pr_start: "Start today",
  pr_no_plan: "No plan was found. You can try again from the Plan tab.",
  pw_monthly: "Monthly",
  pw_yearly: "Yearly",
  pw_title_a: "Get more from",
  pw_title_b: "your plan with Plus.",
  pw_sub: "Save {p}% with the yearly plan.",
  pw_f1: "Coach reviews any time",
  pw_f1_d:
    "Ask the weekly coach whenever you need it, not just 4 times a month.",
  pw_f2: "Re-tune your plan any time",
  pw_f2_d: "Life changed or new goal? Rebuild your plan around it.",
  pw_f3: "Everything in Free",
  pw_f3_d: "Today, Plan, Money, streaks and reminders stay the same.",
  pw_price_year: "{y} a year ({m}/month)",
  pw_price_year_only: "{y} a year",
  pw_price_month: "{m} a month",
  pw_trial_day: "{n}-day free trial, then {y} a year",
  pw_trial_month: "{n}-month free trial, then {y} a year",
  pw_trial_year: "{n}-year free trial, then {y} a year",
  pw_cta: "Subscribe",
  pw_cta_trial: "Start my free trial",
  pw_per_month: "month",
  pw_per_year: "year",
  pw_store_ios: "Apple ID",
  pw_store_android: "Google Play",
  pw_terms:
    "Plus renews automatically at {price} per {period} unless you cancel at least 24 hours before the end of the current period. Payment is charged to your {store} account when you confirm. Manage or cancel any time in your {store} account settings.",
  pw_terms_trial:
    "After the free trial, Plus renews automatically at {price} per {period} unless you cancel at least 24 hours before the trial or current period ends. Payment is charged to your {store} account when the trial ends. Manage or cancel any time in your {store} account settings.",
  pw_restore: "Restore purchases",
  pw_restored: "Plus is active again on this device.",
  pw_restore_none: "No Plus subscription was found for this store account.",
  pw_restore_failed:
    "We couldn't restore purchases. Check your connection and try again.",
  pw_buy_failed:
    "The purchase didn't go through. You were not charged. Please try again.",
  pw_pending:
    "Your purchase is waiting for approval. Plus turns on once it is approved.",
  pw_unavailable:
    "Subscriptions aren't available in this version of the app yet.",
  pw_have_plus:
    "You have Plus. Thank you for supporting First Million. Manage your subscription in your store account settings.",

  // AI weekly coach
  coach: "Weekly coach",
  coach_card_title: "Weekly review",
  coach_card_body:
    "Your AI coach reads your week and tells you if you are on pace for your goal.",
  coach_card_last: "Last review {date}",
  coach_intro:
    "Once a week, the coach reads your savings, income, to-dos and plan, tells you if you are on pace for your money goal, and suggests changes to your plan you can apply in one tap.",
  coach_get: "Get my weekly review",
  coach_new: "New review",
  coach_thinking: "Reading your week…",
  coach_left_month: "{n} of {t} left this month",
  coach_limit_title: "You have used this month's free reviews",
  coach_limit_body:
    "Your free reviews come back on {date}. With Plus you can ask the coach whenever you need it.",
  coach_limit_daily:
    "You have asked the coach a lot today. Reviews are back on {date}.",
  coach_get_plus: "Get Plus",
  paywall_title: "First Million Plus",
  coach_reviewed: "Reviewed {date}",
  pace_on_track: "On track",
  pace_close: "Close",
  pace_behind: "Behind",
  pace_not_enough_data: "Need more data",
  coach_saved: "Saved",
  coach_need: "Needed / month",
  coach_actual: "Saving / month",
  coach_done: "Tasks done",
  coach_wins: "What went well",
  coach_focus: "Focus next week",
  coach_suggestions: "Suggested tasks",
  coach_changes: "Suggested plan changes",
  coach_change_add: "Add task",
  coach_change_move: "Move task",
  coach_change_remove: "Remove task",
  coach_change_goal: "Change goal target",
  coach_change_target: "Target {from} → {to}",
  coach_change_gone: "No longer in your plan",
  coach_change_applied: "Applied",
  coach_apply_all: "Apply all",
  coach_apply_selected: "Apply {n} selected",
  coach_applied: "Plan updated: {n} applied",
  coach_apply_failed: "Could not apply all changes",
  coach_apply_failed_body:
    "Change {n} failed: {e}. The changes before it were applied.",
  coach_add: "Add to my list",
  coach_added: "Added",
  coach_once: "One-off · today",
  coach_disclaimer:
    "The coach helps with habits and business planning. It is not financial or investment advice.",
  coach_err_limit: "You have used your coach reviews for now. Try again later.",
  coach_err_profile: "Finish setting up your plan first, then ask the coach.",
  coach_err_setup: "The coach is not set up yet: {e}",
  coach_err_busy: "The coach is busy. Try again in a minute.",
  coach_err_refused: "The coach could not answer this one. Try again later.",
  coach_err: "Could not get a review: {e}",
  coach_old_lang:
    "This review is in the other language. Tap New review to get one in this language.",

  load_failed: "Couldn't load: {e}",
};

export type TKey = keyof typeof en;

const th: Record<TKey, string> = {
  tab_today: "วันนี้",
  tab_money: "เงิน",
  tab_plan: "แผน",
  tab_settings: "ตั้งค่า",

  login_title1: "ล้านแรก",
  login_title2: "เริ่มจากแผน",
  login_sub:
    "ทีละวัน ทีละสัปดาห์ · ติ๊กงาน ดูความคืบหน้า และบันทึกเงินที่เข้ามา",
  email: "อีเมล",
  password: "รหัสผ่าน",
  sign_in: "เข้าสู่ระบบ",
  wrong_credentials: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  create_account: "สร้างบัญชี",
  password_new: "รหัสผ่าน (อย่างน้อย {n} ตัวอักษร)",
  err_email: "กรอกอีเมลให้ถูกต้อง",
  err_password: "รหัสผ่านต้องมีอย่างน้อย {n} ตัวอักษร",
  err_rate_limit: "ส่งอีเมลบ่อยเกินไป รอสักครู่แล้วลองอีกครั้ง",
  err_user_exists: "มีบัญชีที่ใช้อีเมลนี้แล้ว เข้าสู่ระบบแทนได้เลย",
  err_weak_password:
    "รหัสผ่านนี้เดาง่ายเกินไป ลองใช้รหัสที่ยาวขึ้นและมีทั้งตัวอักษรและตัวเลข",
  signup_check_email:
    "เช็กอีเมลแล้วกดลิงก์เพื่อยืนยันบัญชี จากนั้นกลับมาเข้าสู่ระบบที่นี่",
  signup_hint: "ลบบัญชีและข้อมูลของคุณได้ทุกเมื่อในหน้าตั้งค่า",
  forgot_password: "ลืมรหัสผ่าน?",
  reset_title: "ตั้งรหัสผ่านใหม่",
  reset_email_hint: "ใส่อีเมลของบัญชี เราจะส่งรหัสยืนยันไปให้",
  reset_send: "ส่งรหัส",
  reset_code_sent:
    "ถ้ามีบัญชีที่ใช้อีเมลนี้ รหัสกำลังส่งไป เช็กกล่องอีเมลได้เลย",
  reset_code_hint: "ใส่รหัสจากอีเมล แล้วตั้งรหัสผ่านใหม่",
  reset_code: "รหัสจากอีเมล",
  reset_bad_code: "รหัสไม่ถูกต้องหรือหมดอายุแล้ว ตรวจสอบอีกครั้งหรือขอรหัสใหม่",
  reset_save: "ตั้งรหัสผ่านใหม่",
  reset_resend: "ส่งรหัสใหม่",
  reset_back: "กลับไปหน้าเข้าสู่ระบบ",
  reset_save_failed: "ยังไม่ได้เปลี่ยนรหัสผ่าน ขอรหัสใหม่แล้วลองอีกครั้ง",
  apple_failed: "เข้าสู่ระบบด้วย Apple ไม่สำเร็จ ลองอีกครั้ง",
  setup_title: "ยังไม่ได้ตั้งค่า Supabase",
  setup_body:
    "คัดลอก .env.example เป็น .env แล้วใส่ EXPO_PUBLIC_SUPABASE_URL กับ EXPO_PUBLIC_SUPABASE_KEY จากนั้นรีสตาร์ตด้วย npx expo start -c (ดู README.md)",
  preview_1: "ทักลูกค้า 5 คน",
  preview_2: "Deep work 90 นาที",
  preview_3: "รายได้แรก",
  preview_3_sub: "เป้าย่อย",

  greet_morning: "อรุณสวัสดิ์",
  greet_afternoon: "สวัสดีตอนบ่าย",
  greet_evening: "สวัสดีตอนเย็น",
  tagline: "ล้านแรกของคุณ เริ่มจากแผน",
  headline_1: "ทำวันนี้ให้ดี",
  headline_2: "ทีละอย่าง",
  done_today: "ทำแล้ววันนี้",
  done_on: "ทำแล้ว · {date}",
  streak: "ทักลูกค้า+ทำงาน ติดกัน",
  focus_time: "เวลาโฟกัส",
  overview: "{n} วันล่าสุด",
  overview_sub: "ทำครบ {p}% ของงานที่วางไว้",
  tasks_today: "งานวันนี้",
  tasks_on: "งาน · {date}",
  add_task: "เพิ่มงาน",
  part_anytime: "เวลาไหนก็ได้",
  now: "ตอนนี้",
  up_next: "ถัดไป",
  slot_work: "ทำงาน",
  slot_study: "เรียน",
  slot_free: "ว่าง",
  slot_free_pull: "ว่าง: ดึงงานถัดไปมาทำเลย",
  pull_next_in: "ดึงงานถัดไปมาทำตอนนี้",
  no_tasks: "วันนี้ยังไม่มีงาน แตะ + เพื่อเพิ่ม",
  min_title: "วันที่แย่ก็ยังทำขั้นต่ำ",
  min_body: "ทักลูกค้า 1 คน และทำงาน 25 นาที · ขาดได้ 1 วัน ห้ามขาด 2 วันติด",
  steps: "{n} ขั้นตอน",

  cat_deep: "Deep work",
  cat_client: "ลูกค้า",
  cat_work: "งาน",
  cat_study: "เรียน",
  cat_health: "สุขภาพ",
  cat_life: "ชีวิต",

  new_task: "เพิ่มงาน",
  edit_task: "แก้ไขงาน",
  f_title: "ชื่องาน",
  f_title_ph: "ต้องทำอะไร",
  f_note: "รายละเอียด",
  f_note_ph: "ขั้นตอนหรือโน้ต บรรทัดละข้อ",
  f_time: "เวลา",
  f_start: "เริ่ม",
  f_end: "จบ",
  f_time_hint:
    "แบบ 24 ชม. ตรงชั่วโมงหรือครึ่งชั่วโมง เช่น 06:30 · เว้นว่างได้ถ้าทำเวลาไหนก็ได้",
  f_remind: "เตือนฉัน",
  f_remind_hint: "แจ้งเตือนตอนถึงเวลาเริ่ม ล่วงหน้า 7 วัน",
  f_remind_need_time: "ตั้งเวลาเริ่มก่อนจึงจะเตือนได้",
  f_goal_line: "เป้าหมาย: {goal}",
  f_category: "หมวด",
  f_repeat: "ทำซ้ำ",
  repeat_weekly: "ทุกสัปดาห์",
  repeat_once: "วันเดียว",
  every_day: "ทุกวัน",
  weekdays: "จันทร์–ศุกร์",
  save: "บันทึก",
  cancel: "ยกเลิก",
  delete: "ลบ",
  delete_task: "ลบงานนี้",
  delete_task_q: "ลบงานนี้?",
  delete_task_body: "งานนี้จะหายไปจากทุกวันที่ตั้งให้ทำซ้ำ",
  err_title: "ใส่ชื่องาน",
  err_time: "ใช้รูปแบบ HH:MM (24 ชม.)",
  err_end: "เวลาจบต้องหลังเวลาเริ่ม",
  err_end_only: "ใส่เวลาเริ่มด้วย",
  err_days: "เลือกอย่างน้อย 1 วัน",
  err_date: "วันที่ต้องเป็นรูปแบบ YYYY-MM-DD",
  save_failed: "บันทึกไม่สำเร็จ",
  task_missing: "ไม่พบงานนี้แล้ว",

  savings_now: "เงินเก็บตอนนี้",
  starting_value: " (ยอดเริ่มต้น)",
  of_goal: "จากเป้า {goal}",
  days_left: "วันที่เหลือ",
  biz_total: "ธุรกิจสะสม",
  this_month: "เดือนนี้",

  money_title: "เงิน",
  money_sub: "บันทึกทุกครั้งที่เงินเข้า อัปเดตยอดเงินเก็บเดือนละครั้ง",
  income_month: "รายได้เดือนนี้",
  best_month: "เดือนที่ดีที่สุด",
  savings: "เงินเก็บ",
  new_entry: "บันทึกรายการ",
  kind_biz: "ธุรกิจ",
  kind_job: "เงินเดือน",
  kind_nw: "ยอดเงินเก็บ",
  note: "โน้ต",
  date_format: "วันที่ต้องเป็นรูปแบบ YYYY-MM-DD",
  split_title: "กติกาแบ่งเงิน",
  split_body:
    "นิสัยง่ายๆ: แบ่งส่วนหนึ่งของทุกรายได้ไว้ก่อน แล้วค่อยใช้ส่วนที่เหลือ\nเงินที่ต้องใช้เร็วๆ นี้ เก็บไว้ในที่เสี่ยงต่ำ เช่น บัญชีเงินฝาก",
  recent: "รายการล่าสุด",
  hold_delete: "กดค้างเพื่อลบ",
  empty_money:
    'ยังไม่มีรายการ เริ่มจากเลือก "ยอดเงินเก็บ" แล้วใส่ยอดปัจจุบัน (ใส่ 0 ถ้าเริ่มจากศูนย์)',
  delete_entry_q: "ลบรายการนี้?",

  plan_title: "แผนของคุณ",
  plan_sub: "ช่วงเวลาและเป้าหมายที่สร้างจากวันของคุณ",
  period_upcoming: "ที่จะมาถึง",
  period_active: "ตอนนี้",
  period_done: "เสร็จแล้ว",
  period_money: "รายได้ธุรกิจในช่วงนี้",
  period_money_set: "ตั้งเป้ารายได้ของช่วงนี้",
  goal_title_ph: "เป้าหมาย",
  goal_target: "เป้า",
  goal_add: "เพิ่มเป้าหมาย",
  goal_plus: "เพิ่มหนึ่ง",
  goal_minus: "ลดหนึ่ง",
  goal_edit: "แก้ไข",
  plan_empty: "ยังไม่มีแผน",
  plan_empty_body: "ตั้งค่าแผนเพื่อรับช่วงเวลา เป้าหมาย และตารางประจำวัน",
  plan_setup: "ตั้งค่าแผนของฉัน",
  settings: "ตั้งค่า",
  deadline: "วันที่ตั้งเป้า",
  language: "ภาษา",
  sign_out: "ออกจากระบบ",
  sign_out_q: "ออกจากระบบ?",
  st_profile: "โปรไฟล์",
  st_edit_profile: "แก้ไขโปรไฟล์",
  st_profile_note: "การบันทึกจะอัปเดตโปรไฟล์ แผนปัจจุบันของคุณยังคงเดิม",
  st_retune: "ปรับแผนใหม่",
  st_retune_detail: "สร้างแผนใหม่จากโปรไฟล์ล่าสุดของคุณ",
  st_plus_only: "Plus",
  st_retune_q: "ปรับแผนใหม่ไหม?",
  st_retune_body:
    "แผนตั้งแต่วันนี้เป็นต้นไปจะสร้างใหม่จากโปรไฟล์ล่าสุด วันที่ผ่านมาและบันทึกเงินยังอยู่ครบ",
  st_review_day: "วันสรุปประจำสัปดาห์",
  st_review_day_body: "วันที่โค้ชจะช่วยทบทวนสัปดาห์ของคุณ",
  st_app: "แอป",
  st_reminders: "การแจ้งเตือนรายวัน",
  st_remind_denied:
    "การแจ้งเตือนของแอปนี้ปิดอยู่ เปิดได้ในการตั้งค่าของเครื่อง",
  st_subscription: "การสมัครสมาชิก",
  st_plus_active: "ใช้งาน Plus อยู่",
  st_free: "แพ็กเกจฟรี",
  st_get_plus: "ดู Plus",
  st_manage_sub: "จัดการการสมัครสมาชิก",
  st_legal: "ข้อกำหนดและนโยบาย",
  st_delete: "ลบบัญชี",
  st_delete_body:
    "การลบจะลบบัญชี แผน งาน บันทึกเงิน และสรุปจากโค้ชของคุณทั้งหมดอย่างถาวร และกู้คืนไม่ได้ การลบบัญชีไม่ได้ยกเลิกการสมัคร Plus ให้ยกเลิกก่อนที่ จัดการการสมัครสมาชิก",
  st_delete_q: "ลบบัญชีของคุณไหม?",
  st_delete_final: "ข้อมูลทั้งหมดจะถูกลบถาวร และกู้คืนไม่ได้",
  st_delete_go: "ลบบัญชีของฉัน",
  st_delete_failed: "ลบบัญชีไม่สำเร็จ",

  skip: "ข้าม",
  next: "ถัดไป",

  back: "ย้อนกลับ",
  continue: "ต่อไป",
  ob_lang_title: "เลือกภาษา",
  ob_lang_body: "งานเริ่มต้นจะเขียนเป็นภาษานี้ เปลี่ยนได้ตลอดที่หน้าตั้งค่า",
  ob_finish_title: "ตั้งเส้นชัย",
  ob_finish_body: "อยากมี 1,000,000 บาทเมื่อไหร่",
  finish_age: "ตามอายุ",
  finish_date: "ตามวันที่",
  birthday: "วันเกิด",
  target_age: "อายุเป้าหมาย",
  finish_date_label: "วันเส้นชัย",
  finish_result: "{date} · อีก {n} วัน",
  err_birthday: "ใส่วันที่รูปแบบ YYYY-MM-DD",
  err_future: "เส้นชัยต้องเป็นวันในอนาคต",
  ob_savings_title: "ตอนนี้เริ่มจากตรงไหน",
  ob_savings_body:
    "ยอดเงินเก็บทั้งหมดตอนนี้ จะเป็นรายการแรกในหน้าเงิน เว้นว่างได้ถ้ายังไม่อยากใส่",
  ob_savings_same: "ตรงกับยอดเงินเก็บล่าสุดแล้ว จะไม่เพิ่มรายการใหม่",
  ob_why_title: "ทำไปเพื่ออะไร",
  ob_why_body: "เลือกสิ่งที่ผลักดันคุณ จะแสดงให้เห็นในวันที่ยาก",
  why_family: "ให้ที่บ้านสบาย",
  why_independence: "ยืนได้ด้วยตัวเอง",
  why_freedom: "อิสระเรื่องเวลา",
  why_security: "ความมั่นคงทางการเงิน",
  why_note_ph: "เขียนด้วยคำของตัวเอง (ไม่บังคับ)",
  ob_commit_title: "สัญญาข้อสุดท้าย",
  ob_commit_body: "วันที่แย่ต้องมีแน่ วันแบบนั้นทำแค่ขั้นต่ำ:",
  commit_1: "ทักลูกค้า 1 คน",
  commit_2: "ทำงานแบบโฟกัส 25 นาที",
  commit_3: "ขาดได้ 1 วัน ห้ามขาด 2 วันติด",
  commit_btn: "สัญญา",
  remember_why: "อย่าลืมว่าทำไปเพื่ออะไร",
  replay: "ตั้งค่าเริ่มต้นใหม่",
  replay_body: "ทำขั้นตอนตั้งค่าอีกรอบ ข้อมูลเดิมไม่หาย",
  close: "ปิด",
  err_amount: "ใส่เป็นตัวเลข เช่น 8000",
  need_migration:
    "รัน supabase/migrations/0003_onboarding.sql ใน Supabase ก่อน",
  // onboarding redesign
  welcome_tag: "แผนสู่เงิน\n฿1,000,000 ของคุณ",
  begin: "เริ่มกันเลย",
  ob_footnote: "คำตอบของคุณไม่จำกัดการใช้ฟีเจอร์ใดๆ",
  ob_you_title: "ให้เรียกคุณว่าอะไรดี",
  ob_you_body: "ชื่อของคุณอยู่ในแอปเท่านั้น ไม่ถูกส่งให้ AI",
  ob_name_ph: "ชื่อของคุณ (ไม่บังคับ)",
  ob_role_q: "อะไรอธิบายคุณได้ดีที่สุด",
  role_student: "นักเรียน / นักศึกษา",
  role_employee: "พนักงานประจำ",
  role_freelancer: "ฟรีแลนซ์",
  role_owner: "เจ้าของธุรกิจ",
  role_other: "อื่นๆ",
  ob_day_title: "วันของคุณเป็นอย่างไร",
  ob_day_body: "เราจะวางงานตามเวลาตื่นและช่วงเวลาที่คุณไม่ว่าง",
  ob_wake: "เวลาตื่น",
  ob_bed: "เวลานอน",
  ob_blocks: "ช่วงทำงานหรือเรียน",
  ob_blocks_hint: "ได้สูงสุด 3 ช่วง เราจะไม่วางงานในช่วงเหล่านี้",
  block_work: "ทำงาน",
  block_study: "เรียน",
  block_add: "เพิ่มช่วงเวลา",
  block_remove: "ลบ",
  block_err_days: "เลือกอย่างน้อยหนึ่งวันสำหรับช่วงเวลานี้",
  block_err_time: "เวลาสิ้นสุดต้องช้ากว่าเวลาเริ่ม",
  block_from: "เริ่ม",
  block_to: "ถึง",
  ob_str_title: "คุณเก่งอะไร หรืออยากพัฒนาอะไร",
  ob_str_body: "เลือกได้หลายข้อ เราใช้เลือกเส้นทางที่พิสูจน์แล้วให้คุณ",
  skill_ai: "เครื่องมือ AI",
  skill_coding: "เขียนโค้ด",
  skill_content: "สร้างคอนเทนต์",
  skill_writing: "งานเขียน",
  skill_design: "ดีไซน์",
  skill_sales: "การขาย",
  skill_other: "อื่นๆ",
  ob_hab_title: "อะไรที่ขวางคุณอยู่",
  ob_hab_body: "ตอบตามจริง แผนจะมีวิธีรับมือเรื่องเหล่านี้",
  habit_dopamine: "ติดความสุขเร็วๆ",
  habit_distraction: "วอกแวกง่าย",
  habit_excuses: "ชอบหาข้ออ้าง",
  habit_procrastination: "ผัดวันประกันพรุ่ง",
  habit_lazy: "ขี้เกียจ",
  habit_confidence: "ขาดความมั่นใจ",
  ob_consent_title: "ก่อนสร้างแผนของคุณ",
  ob_consent_body:
    "คำตอบของคุณ โดยไม่มีชื่อและอีเมล และส่งอายุเป็นช่วง จะถูกส่งไปยังบริการ AI เพื่อสร้างแผน คุณลบบัญชีและข้อมูลได้ทุกเมื่อในการตั้งค่า",
  consent_check:
    "ฉันยอมรับนโยบายความเป็นส่วนตัวและข้อกำหนด และยินยอมให้ส่งคำตอบไปยังบริการ AI เพื่อสร้างแผนของฉัน",
  consent_privacy: "นโยบายความเป็นส่วนตัว",
  consent_terms: "ข้อกำหนดการใช้งาน",
  pace_sub: "ช่วยให้เราวางแผนตามจังหวะของคุณ",
  q_focus: "ตอนนี้อะไรสำคัญที่สุดสำหรับคุณ",
  focus_save: "เก็บเงินให้ได้มากขึ้น",
  focus_save_d:
    "อัปเดตยอดเงินเก็บทุกเดือน แล้วเห็นชัดว่าเหลืออีกเท่าไหร่ถึง 1 ล้าน",
  focus_spend: "ใช้จ่ายให้น้อยลง",
  focus_spend_d: "ใช้กติกาแบ่งเงิน และจับรายจ่ายเล็กๆ ก่อนจะกลายเป็นก้อนใหญ่",
  focus_income: "เพิ่มรายได้",
  focus_income_d: "บันทึกทุกบาทที่หาได้ แล้วดูว่าเดือนที่ดีที่สุดทำอะไรต่างไป",
  focus_business: "สร้างธุรกิจของตัวเอง",
  focus_business_d: "ทักลูกค้าทุกวันและบล็อกเวลาทำงานลึก เพื่อหาลูกค้ากลุ่มแรก",
  focus_other: "อย่างอื่น",
  inter1_a: "นี่คือ",
  inter1_b: "ก้าวแรก",
  inter1_c: "สู่เงินล้านแรกของคุณ",
  inter1_body:
    "ที่นี่มีแผนรายวัน บันทึกเงิน และโค้ชรายสัปดาห์ ทั้งหมดมุ่งไปที่ตัวเลขเดียว",
  q_age: "คุณอายุเท่าไหร่",
  age_u18: "ต่ำกว่า 18",
  age_18_22: "18–22",
  age_23_26: "23–26",
  age_27_34: "27–34",
  age_35: "35 ขึ้นไป",
  q_income: "รายได้ต่อเดือนประมาณเท่าไหร่",
  income_sub: "ตอบคร่าวๆ ก็พอ ใช้เพื่อปรับแผนให้เหมาะกับคุณ",
  inc_0: "ยังไม่มีรายได้",
  inc_15: "ต่ำกว่า ฿15,000",
  inc_30: "฿15,000–30,000",
  inc_50: "฿30,000–50,000",
  inc_100: "฿50,000–100,000",
  inc_100p: "มากกว่า ฿100,000",
  inter2_a: "คุณกำลังสร้าง",
  inter2_b: "แผนที่โตไปพร้อมกับคุณ",
  inter2_c: "",
  inter2_body: "ต่อไป: ตั้งเส้นชัย จุดเริ่มต้น และกิจวัตรที่จะพาไปถึง",
  q_remind: "อยากให้เตือนตอนไหน",
  remind_sub: "เตือนสั้นๆ ทุกวัน ให้วางแผน เช็กความคืบหน้า และบันทึกเงิน",
  remind_morning: "ตอนเช้า",
  remind_day: "ระหว่างวัน",
  remind_evening: "ตอนเย็น",
  remind_web: "การแจ้งเตือนใช้ได้ในแอปบน iPhone และ Android",
  remind_denied:
    "การแจ้งเตือนของแอปนี้ปิดอยู่ เปิดได้ในการตั้งค่าของเครื่อง หรือกดต่อไปเพื่อข้าม",
  notif_morning_t: "วางแผนวันนี้",
  notif_morning_b: "เลือก 3 งานที่พาคุณเข้าใกล้ 1 ล้านมากที่สุดวันนี้",
  notif_day_t: "เช็กอินระหว่างวัน",
  notif_day_b: "ทำไปแล้วสักงานหรือยัง โฟกัส 25 นาทีก็นับ",
  notif_evening_t: "ปิดวัน",
  notif_evening_b: "ติ๊กงานที่เสร็จ และบันทึกเงินที่เข้ามาวันนี้",
  notif_review_t: "สรุปประจำสัปดาห์พร้อมแล้ว",
  notif_review_b: "เปิดโค้ชเพื่อดูว่าสัปดาห์ของคุณเป็นอย่างไร",
  review_ready_banner: "สรุปประจำสัปดาห์พร้อมแล้ว",
  feat_title_a: "เงินล้านแรกของคุณ",
  feat_title_b: "เริ่มต้นที่นี่",
  feat_plan: "แผนรายวัน",
  feat_plan_d: "งานพร้อมเวลาและขั้นตอน รู้เสมอว่าต้องทำอะไรต่อ",
  feat_money: "บันทึกเงิน",
  feat_money_d: "รายได้และเงินเก็บในที่เดียว เห็นระยะถึง 1 ล้านหดลงทุกเดือน",
  feat_coach: "โค้ชรายสัปดาห์",
  feat_coach_d:
    "AI สรุปทุกสัปดาห์ว่าไปทันเป้าไหม พร้อมแนะนำการปรับแผนที่กดใช้ได้ในแตะเดียว",
  feat_goals: "ไมล์สโตน",
  feat_goals_d: "ช่วงเวลาและจุดเช็กที่ชัดเจน สร้างจากวันของคุณ",
  lets_go: "ไปกันเลย",
  pr_generating: "กำลังสร้างแผนของคุณ",
  pr_generating_sub: "อาจใช้เวลาหนึ่งถึงสองนาที กรุณาเปิดแอปค้างไว้",
  pr_error_title: "สร้างแผนไม่สำเร็จ",
  pr_error_body: "ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง หรือเริ่มด้วยแผนมาตรฐาน",
  pr_error_profile:
    "การตั้งค่ายังไม่มีวันที่เป้าหมาย กลับไปตั้งค่าแล้วเพิ่มวันที่ก่อน",
  pr_limit_title: "วันนี้สร้างแผนใหม่ไปหลายครั้งแล้ว",
  pr_limit_body: "แผนปัจจุบันยังอยู่เหมือนเดิม สร้างแผนใหม่ได้อีกครั้ง{date}",
  pr_limit_body_later:
    "แผนปัจจุบันยังอยู่เหมือนเดิม สร้างแผนใหม่ได้อีกครั้งพรุ่งนี้",
  pr_retry: "ลองอีกครั้ง",
  pr_setup: "กลับไปตั้งค่า",
  pr_skip: "เข้าแอป",
  pr_standard: "ใช้แผนมาตรฐาน",
  pr_plus_pending_title: "Plus ของคุณกำลังเปิดใช้งาน",
  pr_plus_pending_body:
    "Plus ของคุณยังเปิดใช้งานไม่เสร็จ ลองอีกครั้งในอีกสักครู่ แผนปัจจุบันยังอยู่เหมือนเดิม",
  pr_plus_needed_title: "การสร้างแผนใหม่ต้องใช้ Plus",
  pr_plus_needed_body:
    "แผนปัจจุบันยังอยู่เหมือนเดิม ถ้ามี Plus คุณสร้างแผนใหม่จากข้อมูลล่าสุดได้",
  pr_ready_title: "แผนของคุณพร้อมแล้ว",
  pr_ready_sub: "โครงสร้างสำหรับสัปดาห์ข้างหน้า ปรับได้ทุกเมื่อ",
  pr_first_period: "ช่วงแรก",
  pr_goals: "เป้าหมายของช่วงนี้",
  pr_today: "วันนี้",
  pr_today_none: "วันนี้ยังไม่มีงานในตาราง งานแรกเริ่มพรุ่งนี้",
  pr_principles: "หลักการที่ควรยึด",
  pr_start: "เริ่มวันนี้",
  pr_no_plan: "ไม่พบแผน ลองอีกครั้งได้จากแท็บแผน",
  pw_monthly: "รายเดือน",
  pw_yearly: "รายปี",
  pw_title_a: "ใช้แผนของคุณได้เต็มที่",
  pw_title_b: "ด้วย Plus",
  pw_sub: "ประหยัด {p}% เมื่อจ่ายรายปี",
  pw_f1: "ขอรีวิวจากโค้ชได้ทุกเมื่อ",
  pw_f1_d: "ขอรีวิวจากโค้ชได้ตามที่ต้องการ ไม่จำกัดแค่ 4 ครั้งต่อเดือน",
  pw_f2: "ปรับแผนใหม่ได้ทุกเมื่อ",
  pw_f2_d: "ชีวิตเปลี่ยนหรือมีเป้าหมายใหม่ สร้างแผนใหม่ให้เข้ากับมันได้",
  pw_f3: "ทุกอย่างในแบบฟรี",
  pw_f3_d: "วันนี้ แผน เงิน สถิติต่อเนื่อง และการแจ้งเตือนยังใช้ได้เหมือนเดิม",
  pw_price_year: "{y} ต่อปี ({m}/เดือน)",
  pw_price_year_only: "{y} ต่อปี",
  pw_price_month: "{m} ต่อเดือน",
  pw_trial_day: "ทดลองใช้ฟรี {n} วัน จากนั้น {y} ต่อปี",
  pw_trial_month: "ทดลองใช้ฟรี {n} เดือน จากนั้น {y} ต่อปี",
  pw_trial_year: "ทดลองใช้ฟรี {n} ปี จากนั้น {y} ต่อปี",
  pw_cta: "สมัครสมาชิก",
  pw_cta_trial: "เริ่มทดลองใช้ฟรี",
  pw_per_month: "เดือน",
  pw_per_year: "ปี",
  pw_store_ios: "Apple ID",
  pw_store_android: "Google Play",
  pw_terms:
    "Plus ต่ออายุอัตโนมัติในราคา {price} ต่อ{period} เว้นแต่จะยกเลิกอย่างน้อย 24 ชั่วโมงก่อนสิ้นสุดรอบปัจจุบัน ระบบจะเรียกเก็บเงินจากบัญชี {store} เมื่อคุณยืนยัน จัดการหรือยกเลิกได้ทุกเมื่อในการตั้งค่าบัญชี {store}",
  pw_terms_trial:
    "หลังช่วงทดลองใช้ฟรี Plus ต่ออายุอัตโนมัติในราคา {price} ต่อ{period} เว้นแต่จะยกเลิกอย่างน้อย 24 ชั่วโมงก่อนช่วงทดลองหรือรอบปัจจุบันสิ้นสุด ระบบจะเรียกเก็บเงินจากบัญชี {store} เมื่อช่วงทดลองสิ้นสุด จัดการหรือยกเลิกได้ทุกเมื่อในการตั้งค่าบัญชี {store}",
  pw_restore: "กู้คืนการซื้อ",
  pw_restored: "Plus กลับมาใช้งานได้บนเครื่องนี้แล้ว",
  pw_restore_none: "ไม่พบการสมัคร Plus ในบัญชีสโตร์นี้",
  pw_restore_failed:
    "กู้คืนการซื้อไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง",
  pw_buy_failed: "การซื้อไม่สำเร็จ ยังไม่มีการเรียกเก็บเงิน ลองอีกครั้งนะ",
  pw_pending: "การซื้อของคุณรอการอนุมัติ Plus จะเปิดใช้เมื่ออนุมัติแล้ว",
  pw_unavailable: "แอปเวอร์ชันนี้ยังสมัครสมาชิกไม่ได้",
  pw_have_plus:
    "คุณเป็นสมาชิก Plus แล้ว ขอบคุณที่สนับสนุน First Million จัดการการสมัครได้ในการตั้งค่าบัญชีสโตร์",

  // AI weekly coach
  coach: "โค้ชประจำสัปดาห์",
  coach_card_title: "สรุปสัปดาห์",
  coach_card_body: "โค้ช AI อ่านสัปดาห์ของคุณ แล้วบอกว่ายังไปทันเป้าหมายไหม",
  coach_card_last: "สรุปล่าสุด {date}",
  coach_intro:
    "สัปดาห์ละครั้ง โค้ชจะอ่านเงินเก็บ รายได้ งานที่ทำ และแผนของคุณ บอกว่ายังไปทันเป้าหมายเงินไหม แล้วแนะนำการปรับแผนที่กดใช้ได้ในแตะเดียว",
  coach_get: "ขอสรุปสัปดาห์นี้",
  coach_new: "สรุปใหม่",
  coach_thinking: "กำลังอ่านสัปดาห์ของคุณ…",
  coach_left_month: "เหลือ {n} จาก {t} ครั้งในเดือนนี้",
  coach_limit_title: "ใช้รีวิวฟรีของเดือนนี้ครบแล้ว",
  coach_limit_body:
    "รีวิวฟรีจะกลับมา{date} ถ้าใช้ Plus ขอรีวิวจากโค้ชได้ทุกเมื่อที่ต้องการ",
  coach_limit_daily: "วันนี้ขอรีวิวจากโค้ชไปเยอะแล้ว ขอใหม่ได้{date}",
  coach_get_plus: "สมัคร Plus",
  paywall_title: "First Million Plus",
  coach_reviewed: "สรุปเมื่อ {date}",
  pace_on_track: "ทันเป้า",
  pace_close: "เกือบทัน",
  pace_behind: "ช้ากว่าเป้า",
  pace_not_enough_data: "ข้อมูลยังไม่พอ",
  coach_saved: "เงินเก็บ",
  coach_need: "ต้องเก็บ / เดือน",
  coach_actual: "เก็บได้ / เดือน",
  coach_done: "งานที่ทำ",
  coach_wins: "สิ่งที่ทำได้ดี",
  coach_focus: "โฟกัสสัปดาห์หน้า",
  coach_suggestions: "งานที่แนะนำ",
  coach_changes: "ปรับแผนที่แนะนำ",
  coach_change_add: "เพิ่มงาน",
  coach_change_move: "ย้ายเวลางาน",
  coach_change_remove: "ลบงาน",
  coach_change_goal: "ปรับเป้าหมาย",
  coach_change_target: "เป้า {from} → {to}",
  coach_change_gone: "ไม่อยู่ในแผนแล้ว",
  coach_change_applied: "ปรับแล้ว",
  coach_apply_all: "ปรับทั้งหมด",
  coach_apply_selected: "ปรับ {n} รายการที่เลือก",
  coach_applied: "อัปเดตแผนแล้ว {n} รายการ",
  coach_apply_failed: "ปรับแผนไม่ครบทุกรายการ",
  coach_apply_failed_body:
    "รายการที่ {n} ไม่สำเร็จ: {e} รายการก่อนหน้านั้นปรับแล้ว",
  coach_add: "เพิ่มในรายการ",
  coach_added: "เพิ่มแล้ว",
  coach_once: "ครั้งเดียว · วันนี้",
  coach_disclaimer:
    "โค้ชช่วยเรื่องนิสัยและการวางแผนธุรกิจ ไม่ใช่คำแนะนำด้านการเงินหรือการลงทุน",
  coach_err_limit: "ใช้รีวิวจากโค้ชครบแล้วในตอนนี้ ลองใหม่ภายหลัง",
  coach_err_profile: "ตั้งค่าแผนของคุณให้เสร็จก่อน แล้วค่อยขอรีวิวจากโค้ช",
  coach_err_setup: "ยังไม่ได้ตั้งค่าโค้ช: {e}",
  coach_err_busy: "โค้ชไม่ว่าง ลองใหม่ในอีกสักครู่",
  coach_err_refused: "โค้ชตอบเรื่องนี้ไม่ได้ ลองใหม่ภายหลัง",
  coach_err: "ขอสรุปไม่สำเร็จ: {e}",
  coach_old_lang: "สรุปนี้เป็นอีกภาษา กด สรุปใหม่ เพื่อรับสรุปเป็นภาษานี้",

  load_failed: "โหลดข้อมูลไม่สำเร็จ: {e}",
};

const DICTS: Record<Lang, Record<TKey, string>> = { en, th };
const LOCALE: Record<Lang, string> = { en: "en-US", th: "th-TH-u-ca-gregory" };

/** Minimal sans fonts: Inter for English, IBM Plex Sans Thai for Thai */
export const FONTS: Record<
  Lang,
  { regular: string; medium: string; semibold: string }
> = {
  en: {
    regular: "Inter_400Regular",
    medium: "Inter_500Medium",
    semibold: "Inter_600SemiBold",
  },
  th: {
    regular: "IBMPlexSansThai_400Regular",
    medium: "IBMPlexSansThai_500Medium",
    semibold: "IBMPlexSansThai_600SemiBold",
  },
};

function readLang(): Lang {
  try {
    const v =
      typeof localStorage === "undefined"
        ? null
        : localStorage.getItem(STORAGE_KEY);
    return v === "th" ? "th" : "en";
  } catch {
    return "en";
  }
}

type I18n = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
  font: (typeof FONTS)[Lang];
  /** 14 Dec */
  short: (d: Date) => string;
  /** Mon */
  weekday: (d: Date) => string;
  /** Monday 14 December */
  long: (d: Date) => string;
};

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* the choice just won't be remembered */
    }
  }, []);

  const value = useMemo<I18n>(() => {
    const dict = DICTS[lang];
    const loc = LOCALE[lang];
    return {
      lang,
      setLang,
      font: FONTS[lang],
      t: (key, vars) => {
        let s = dict[key] ?? en[key];
        if (vars)
          for (const [k, v] of Object.entries(vars))
            s = s.replace(`{${k}}`, String(v));
        return s;
      },
      short: (d) =>
        d.toLocaleDateString(loc, { day: "numeric", month: "short" }),
      weekday: (d) => d.toLocaleDateString(loc, { weekday: "short" }),
      long: (d) =>
        d.toLocaleDateString(loc, {
          weekday: "long",
          day: "numeric",
          month: "long",
        }),
    };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}

/** 90 → "1h 30m" / "1 ชม. 30 นาที" */
export function formatMinutes(min: number, lang: Lang) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (lang === "th")
    return [h ? `${h} ชม.` : "", m || !h ? `${m} นาที` : ""]
      .filter(Boolean)
      .join(" ");
  return [h ? `${h}h` : "", m || !h ? `${m}m` : ""].filter(Boolean).join(" ");
}
