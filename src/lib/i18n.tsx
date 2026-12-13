import './storage-polyfill';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'th';
const STORAGE_KEY = 'fm.lang';

const en = {
  // tabs
  tab_today: 'Today',
  tab_weeks: 'Weeks',
  tab_goals: 'Goals',
  tab_money: 'Money',
  tab_plan: 'Plan',

  // login
  login_title1: 'First million',
  login_title2: 'before 24.',
  login_sub: 'One day, one week at a time. Track tasks, see progress, log every baht.',
  email: 'Email',
  password: 'Password',
  sign_in: 'Sign in',
  wrong_credentials: 'Wrong email or password',
  login_hint: 'Use the email and password you created in Supabase → Authentication → Users',
  setup_title: 'Supabase is not set up yet',
  setup_body:
    'Copy .env.example to .env, fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY, then restart with npx expo start -c (see README.md)',
  preview_1: 'DM 5 clients',
  preview_2: 'Deep work 90 min',
  preview_3: 'First ฿10,000',
  preview_3_sub: 'Milestone',

  // today
  greet_morning: 'Good morning',
  greet_afternoon: 'Good afternoon',
  greet_evening: 'Good evening',
  tagline: 'First million before 24',
  headline_1: 'Win today,',
  headline_2: 'one task at a time.',
  done_today: 'Done today',
  done_on: 'Done · {date}',
  streak: 'Client + work streak',
  days_unit: 'days',
  focus_time: 'Focus time',
  overview: 'Last {n} days',
  overview_sub: '{p}% of planned tasks done',
  tasks_today: "Today's tasks",
  tasks_on: 'Tasks · {date}',
  add_task: 'Add task',
  all: 'All',
  part_morning: 'Morning',
  part_afternoon: 'Afternoon',
  part_evening: 'Evening',
  part_anytime: 'Anytime',
  now: 'Now',
  up_next: 'Up next',
  no_tasks: 'Nothing planned for this day. Tap + to add a task.',
  no_tasks_filter: 'No tasks in this category for this day.',
  min_title: 'Bad day? Do the minimum',
  min_body: 'DM 1 client and work 25 minutes. Miss 1 day, never 2 in a row.',
  steps: '{n} steps',
  hide: 'Hide',
  show: 'Details',
  setting_up: 'Setting up your starter list…',

  // categories
  cat_deep: 'Deep work',
  cat_client: 'Clients',
  cat_work: 'Work',
  cat_study: 'Class',
  cat_health: 'Health',
  cat_life: 'Life',

  // task editor
  new_task: 'New task',
  edit_task: 'Edit task',
  f_title: 'Title',
  f_title_ph: 'What needs doing?',
  f_note: 'Details',
  f_note_ph: 'Steps or notes, one per line',
  f_time: 'Time',
  f_start: 'Start',
  f_end: 'End',
  f_time_hint: '24-hour, e.g. 06:15. Leave empty for anytime.',
  f_category: 'Category',
  f_repeat: 'Repeat',
  repeat_weekly: 'Weekly',
  repeat_once: 'One day only',
  every_day: 'Every day',
  weekdays: 'Weekdays',
  f_date: 'Date',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  delete_task: 'Delete task',
  delete_task_q: 'Delete this task?',
  delete_task_body: 'It will disappear from every day it repeats on.',
  err_title: 'Add a title',
  err_time: 'Use HH:MM (24-hour)',
  err_end: 'End must be after start',
  err_end_only: 'Add a start time too',
  err_days: 'Pick at least one day',
  err_date: 'Date must be YYYY-MM-DD',
  save_failed: "Couldn't save",
  task_missing: 'This task no longer exists.',

  // weeks
  weeks_title: '12-week sprint',
  weeks_sub: 'From zero to your first ฿10,000',
  starts_on: 'Starts {date}',
  week_n: 'Week {n}',
  this_week: 'This week',
  all_12: 'All 12 weeks',
  all_weeks: 'All weeks',
  tap_to_open: 'Tap to open',
  target: 'Target: {t}',

  // goals
  goals_title: 'Goals',
  goals_sub: '฿1,000,000 before turning 24',
  savings_now: 'Savings now',
  starting_value: ' (starting value)',
  of_goal: 'of {goal}',
  days_left: 'Days left',
  biz_total: 'Business total',
  this_month: 'This month',
  milestones: '12 milestones',
  reached: '{n}/{t} reached',
  manual_done: 'Done · tap to undo',
  manual_tap: 'Tap when done',
  best_month_note: ' (best month)',

  // money
  money_title: 'Money',
  money_sub: 'Log every payment. Update savings once a month.',
  income_month: 'Income this month',
  best_month: 'Best month',
  savings: 'Savings',
  new_entry: 'New entry',
  kind_biz: 'Business',
  kind_job: 'Salary',
  kind_nw: 'Savings balance',
  note: 'Note',
  date_format: 'Date must be YYYY-MM-DD',
  split_title: 'Money split',
  split_body:
    'While studying: save 80% · spend 20%\nAfter graduating: save 60% · tax & tools 10% · spend 30%\nMoney needed within 2 years goes in money market funds or high-interest deposits',
  recent: 'Recent',
  hold_delete: 'Hold to delete',
  empty_money: 'No entries yet. Start with "Savings balance" and enter what you have now (about ฿8,000).',
  delete_entry_q: 'Delete this entry?',

  // plan
  plan_title: '25-month plan',
  plan_sub: '5 phases and rules built from past failures',
  phase_n: 'Phase {n}',
  our_rules: 'Our rules',
  settings: 'Settings',
  deadline: '24th birthday (finish line)',
  language: 'Language',
  sign_out: 'Sign out',
  sign_out_q: 'Sign out?',

  // intro
  skip: 'Skip',
  next: 'Next',
  get_started: 'Get started',
  intro1_a: 'Your first million,',
  intro1_b: 'on a deadline.',
  intro1_body: 'Set a finish line. The app breaks it into weeks, days and tasks.',
  intro1_days: 'days left',
  intro1_goal: 'Goal',
  intro2_a: 'Plan every day,',
  intro2_b: 'down to the hour.',
  intro2_body: 'A detailed to-do list with times, steps, and what to do right now.',
  intro3_a: 'Watch three numbers.',
  intro3_b: 'Ignore the rest.',
  intro3_body: "Clients contacted, income and savings. Views and followers don't count.",
  intro3_dms: 'DMs this week',

  // setup
  step_of: 'Step {n} of {t}',
  back: 'Back',
  continue: 'Continue',
  ob_lang_title: 'Pick your language',
  ob_lang_body: 'Starter tasks will be written in this language. You can switch any time in Plan → Settings.',
  ob_finish_title: 'Set your finish line',
  ob_finish_body: 'When do you want to reach ฿1,000,000?',
  finish_age: 'By an age',
  finish_date: 'By a date',
  birthday: 'Your birthday',
  target_age: 'Target age',
  finish_date_label: 'Finish line date',
  finish_result: '{date} · {n} days from today',
  err_birthday: 'Enter a date as YYYY-MM-DD',
  err_future: 'The finish line must be in the future',
  ob_savings_title: 'Where are you starting?',
  ob_savings_body: 'Your total savings right now. It becomes your first entry in Money. Leave empty to skip.',
  ob_savings_same: 'Matches your latest savings entry, nothing new will be added.',
  ob_packs_title: 'Build your daily plan',
  ob_packs_body: 'Switch on the routines you want. Every task can be edited or deleted later.',
  ob_packs_existing: 'You already have {n} tasks. Packs you switch on are added to them.',
  packs_total: '{n} tasks will be added',
  pack_tasks: '{n} tasks',
  pack_morning: 'Morning routine',
  pack_morning_d: 'Wake at 06:00, phone outside, top 3 for the day',
  pack_deep: 'Focused work',
  pack_deep_d: 'Deep work sessions and evening work blocks',
  pack_client: 'Client outreach',
  pack_client_d: '5 DMs on weekdays, prepare the list on Saturday',
  pack_classes: 'Classes',
  pack_classes_d: 'Mon 09:30, Thu 13:30, Fri 08:00 (edit to match yours)',
  pack_health: 'Health',
  pack_health_d: 'Weight training 3×/week, daily walks',
  pack_evening: 'Evening wind-down',
  pack_evening_d: 'Cook, close the day, limit clips, read before bed',
  pack_weekend: 'Weekend reset',
  pack_weekend_d: 'Chores, weekly review, meal prep',
  ob_why_title: "What's your why?",
  ob_why_body: 'Pick what drives you. It shows up on the hard days.',
  why_family: 'Comfort for my family',
  why_independence: 'Standing on my own',
  why_freedom: 'Freedom of time',
  why_security: 'Financial security',
  why_note_ph: 'In your own words (optional)',
  ob_commit_title: 'One last promise',
  ob_commit_body: 'Bad days will happen. On those days, do just the minimum:',
  commit_1: 'Reach out to 1 client',
  commit_2: 'Work 25 focused minutes',
  commit_3: 'Miss 1 day, never 2 in a row',
  commit_btn: 'I commit',
  remember_why: 'Remember why',
  replay: 'Replay setup',
  replay_body: 'Walk through the setup again. Nothing gets deleted.',
  close: 'Close',
  err_amount: 'Enter a number, e.g. 8000',
  need_migration: 'Run supabase/migrations/0003_onboarding.sql in Supabase first.',

  // AI weekly coach
  coach: 'Weekly coach',
  coach_card_title: 'Weekly review',
  coach_card_body: 'Your AI coach reads your week and tells you if you are on pace for 1M.',
  coach_card_last: 'Last review {date}',
  coach_intro: 'Once a week, the coach reads your savings, income and to-dos, tells you if you are on pace for 1,000,000 baht, and suggests 3 tasks for next week.',
  coach_get: 'Get my weekly review',
  coach_new: 'New review',
  coach_thinking: 'Reading your week…',
  coach_left: '{n} of {t} reviews left this week',
  coach_none_left: 'You have used this week\'s reviews. Next one {date}.',
  coach_reviewed: 'Reviewed {date}',
  pace_on_track: 'On track',
  pace_close: 'Close',
  pace_behind: 'Behind',
  pace_not_enough_data: 'Need more data',
  coach_saved: 'Saved',
  coach_need: 'Needed / month',
  coach_actual: 'Saving / month',
  coach_done: 'Tasks done',
  coach_wins: 'What went well',
  coach_focus: 'Focus next week',
  coach_suggestions: 'Suggested tasks',
  coach_add: 'Add to my list',
  coach_added: 'Added',
  coach_once: 'One-off · today',
  coach_disclaimer: 'The coach helps with habits and business planning. It is not financial or investment advice.',
  coach_err_limit: 'You have used this week\'s reviews. Try again {date}.',
  coach_err_setup: 'The coach is not set up yet: {e}',
  coach_err_busy: 'The coach is busy. Try again in a minute.',
  coach_err_refused: 'The coach could not answer this one. Try again later.',
  coach_err: 'Could not get a review: {e}',
  coach_old_lang: 'This review is in the other language. Tap New review to get one in this language.',

  load_failed: "Couldn't load: {e}",
};

export type TKey = keyof typeof en;

const th: Record<TKey, string> = {
  tab_today: 'วันนี้',
  tab_weeks: 'สัปดาห์',
  tab_goals: 'เป้าหมาย',
  tab_money: 'เงิน',
  tab_plan: 'แผน',

  login_title1: 'ล้านแรก',
  login_title2: 'ก่อนอายุ 24',
  login_sub: 'ทีละวัน ทีละสัปดาห์ · ติ๊กงาน ดูความคืบหน้า และบันทึกเงินที่เข้ามา',
  email: 'อีเมล',
  password: 'รหัสผ่าน',
  sign_in: 'เข้าสู่ระบบ',
  wrong_credentials: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  login_hint: 'ใช้อีเมลและรหัสผ่านที่สร้างไว้ใน Supabase → Authentication → Users',
  setup_title: 'ยังไม่ได้ตั้งค่า Supabase',
  setup_body:
    'คัดลอก .env.example เป็น .env แล้วใส่ EXPO_PUBLIC_SUPABASE_URL กับ EXPO_PUBLIC_SUPABASE_KEY จากนั้นรีสตาร์ตด้วย npx expo start -c (ดู README.md)',
  preview_1: 'ทักลูกค้า 5 คน',
  preview_2: 'Deep work 90 นาที',
  preview_3: '10,000 บาทแรก',
  preview_3_sub: 'เป้าย่อย',

  greet_morning: 'อรุณสวัสดิ์',
  greet_afternoon: 'สวัสดีตอนบ่าย',
  greet_evening: 'สวัสดีตอนเย็น',
  tagline: 'ล้านแรกก่อน 24',
  headline_1: 'ทำวันนี้ให้ดี',
  headline_2: 'ทีละอย่าง',
  done_today: 'ทำแล้ววันนี้',
  done_on: 'ทำแล้ว · {date}',
  streak: 'ทักลูกค้า+ทำงาน ติดกัน',
  days_unit: 'วัน',
  focus_time: 'เวลาโฟกัส',
  overview: '{n} วันล่าสุด',
  overview_sub: 'ทำครบ {p}% ของงานที่วางไว้',
  tasks_today: 'งานวันนี้',
  tasks_on: 'งาน · {date}',
  add_task: 'เพิ่มงาน',
  all: 'ทั้งหมด',
  part_morning: 'เช้า',
  part_afternoon: 'บ่าย',
  part_evening: 'เย็น',
  part_anytime: 'เวลาไหนก็ได้',
  now: 'ตอนนี้',
  up_next: 'ถัดไป',
  no_tasks: 'วันนี้ยังไม่มีงาน แตะ + เพื่อเพิ่ม',
  no_tasks_filter: 'ไม่มีงานหมวดนี้ในวันนี้',
  min_title: 'วันที่แย่ก็ยังทำขั้นต่ำ',
  min_body: 'ทักลูกค้า 1 คน และทำงาน 25 นาที · ขาดได้ 1 วัน ห้ามขาด 2 วันติด',
  steps: '{n} ขั้นตอน',
  hide: 'ซ่อน',
  show: 'รายละเอียด',
  setting_up: 'กำลังเตรียมรายการเริ่มต้น…',

  cat_deep: 'Deep work',
  cat_client: 'ลูกค้า',
  cat_work: 'งาน',
  cat_study: 'เรียน',
  cat_health: 'สุขภาพ',
  cat_life: 'ชีวิต',

  new_task: 'เพิ่มงาน',
  edit_task: 'แก้ไขงาน',
  f_title: 'ชื่องาน',
  f_title_ph: 'ต้องทำอะไร',
  f_note: 'รายละเอียด',
  f_note_ph: 'ขั้นตอนหรือโน้ต บรรทัดละข้อ',
  f_time: 'เวลา',
  f_start: 'เริ่ม',
  f_end: 'จบ',
  f_time_hint: 'แบบ 24 ชม. เช่น 06:15 · เว้นว่างได้ถ้าทำเวลาไหนก็ได้',
  f_category: 'หมวด',
  f_repeat: 'ทำซ้ำ',
  repeat_weekly: 'ทุกสัปดาห์',
  repeat_once: 'วันเดียว',
  every_day: 'ทุกวัน',
  weekdays: 'จันทร์–ศุกร์',
  f_date: 'วันที่',
  save: 'บันทึก',
  cancel: 'ยกเลิก',
  delete: 'ลบ',
  delete_task: 'ลบงานนี้',
  delete_task_q: 'ลบงานนี้?',
  delete_task_body: 'งานนี้จะหายไปจากทุกวันที่ตั้งให้ทำซ้ำ',
  err_title: 'ใส่ชื่องาน',
  err_time: 'ใช้รูปแบบ HH:MM (24 ชม.)',
  err_end: 'เวลาจบต้องหลังเวลาเริ่ม',
  err_end_only: 'ใส่เวลาเริ่มด้วย',
  err_days: 'เลือกอย่างน้อย 1 วัน',
  err_date: 'วันที่ต้องเป็นรูปแบบ YYYY-MM-DD',
  save_failed: 'บันทึกไม่สำเร็จ',
  task_missing: 'ไม่พบงานนี้แล้ว',

  weeks_title: '12 สัปดาห์แรก',
  weeks_sub: 'จาก 0 สู่ 10,000 บาทแรก',
  starts_on: 'เริ่ม {date}',
  week_n: 'สัปดาห์ที่ {n}',
  this_week: 'สัปดาห์นี้',
  all_12: 'ทั้ง 12 สัปดาห์',
  all_weeks: 'ทุกสัปดาห์',
  tap_to_open: 'แตะเพื่อเปิดดูงาน',
  target: 'เป้า: {t}',

  goals_title: 'เป้าหมาย',
  goals_sub: '1,000,000 บาทก่อนวันเกิดปีที่ 24',
  savings_now: 'เงินเก็บตอนนี้',
  starting_value: ' (ยอดเริ่มต้น)',
  of_goal: 'จากเป้า {goal}',
  days_left: 'วันที่เหลือ',
  biz_total: 'ธุรกิจสะสม',
  this_month: 'เดือนนี้',
  milestones: 'เป้าย่อย 12 ขั้น',
  reached: 'ถึงแล้ว {n}/{t}',
  manual_done: 'ทำได้แล้ว · แตะเพื่อยกเลิก',
  manual_tap: 'แตะเมื่อทำได้แล้ว',
  best_month_note: ' (เดือนที่ดีที่สุด)',

  money_title: 'เงิน',
  money_sub: 'บันทึกทุกครั้งที่เงินเข้า อัปเดตยอดเงินเก็บเดือนละครั้ง',
  income_month: 'รายได้เดือนนี้',
  best_month: 'เดือนที่ดีที่สุด',
  savings: 'เงินเก็บ',
  new_entry: 'บันทึกรายการ',
  kind_biz: 'ธุรกิจ',
  kind_job: 'เงินเดือน',
  kind_nw: 'ยอดเงินเก็บ',
  note: 'โน้ต',
  date_format: 'วันที่ต้องเป็นรูปแบบ YYYY-MM-DD',
  split_title: 'กติกาแบ่งเงิน',
  split_body:
    'ตอนยังเรียน: เก็บ 80% · ใช้ 20%\nหลังเรียนจบ: เก็บ 60% · ภาษีและเครื่องมือ 10% · ใช้จ่าย 30%\nเงินที่ต้องใช้ภายใน 2 ปี เก็บในกองทุนตลาดเงินหรือเงินฝากดอกสูง',
  recent: 'รายการล่าสุด',
  hold_delete: 'กดค้างเพื่อลบ',
  empty_money: 'ยังไม่มีรายการ เริ่มจากเลือก "ยอดเงินเก็บ" แล้วใส่ยอดปัจจุบัน (ประมาณ 8,000 บาท)',
  delete_entry_q: 'ลบรายการนี้?',

  plan_title: 'แผน 25 เดือน',
  plan_sub: '5 เฟส และกฎที่ตั้งจากสาเหตุที่เคยล้ม',
  phase_n: 'เฟส {n}',
  our_rules: 'กฎของเรา',
  settings: 'ตั้งค่า',
  deadline: 'วันเกิดครบ 24 ปี (เส้นชัย)',
  language: 'ภาษา',
  sign_out: 'ออกจากระบบ',
  sign_out_q: 'ออกจากระบบ?',

  skip: 'ข้าม',
  next: 'ถัดไป',
  get_started: 'เริ่มเลย',
  intro1_a: 'ล้านแรกของคุณ',
  intro1_b: 'มีเส้นชัยชัดเจน',
  intro1_body: 'ตั้งวันเส้นชัย แล้วแอปจะแบ่งเป็นสัปดาห์ วัน และงานให้',
  intro1_days: 'วันที่เหลือ',
  intro1_goal: 'เป้าหมาย',
  intro2_a: 'วางแผนทุกวัน',
  intro2_b: 'ละเอียดถึงรายชั่วโมง',
  intro2_body: 'To-do list ที่มีเวลา ขั้นตอน และบอกว่าตอนนี้ต้องทำอะไร',
  intro3_a: 'ดูแค่ 3 ตัวเลข',
  intro3_b: 'ที่เหลือไม่ต้องสน',
  intro3_body: 'จำนวนลูกค้าที่ทัก รายได้ และเงินเก็บ ยอดวิวกับฟอลโลเวอร์ไม่นับ',
  intro3_dms: 'DM สัปดาห์นี้',

  step_of: 'ขั้นที่ {n} จาก {t}',
  back: 'ย้อนกลับ',
  continue: 'ต่อไป',
  ob_lang_title: 'เลือกภาษา',
  ob_lang_body: 'งานเริ่มต้นจะเขียนเป็นภาษานี้ เปลี่ยนได้ตลอดที่ แผน → ตั้งค่า',
  ob_finish_title: 'ตั้งเส้นชัย',
  ob_finish_body: 'อยากมี 1,000,000 บาทเมื่อไหร่',
  finish_age: 'ตามอายุ',
  finish_date: 'ตามวันที่',
  birthday: 'วันเกิด',
  target_age: 'อายุเป้าหมาย',
  finish_date_label: 'วันเส้นชัย',
  finish_result: '{date} · อีก {n} วัน',
  err_birthday: 'ใส่วันที่รูปแบบ YYYY-MM-DD',
  err_future: 'เส้นชัยต้องเป็นวันในอนาคต',
  ob_savings_title: 'ตอนนี้เริ่มจากตรงไหน',
  ob_savings_body: 'ยอดเงินเก็บทั้งหมดตอนนี้ จะเป็นรายการแรกในหน้าเงิน เว้นว่างได้ถ้ายังไม่อยากใส่',
  ob_savings_same: 'ตรงกับยอดเงินเก็บล่าสุดแล้ว จะไม่เพิ่มรายการใหม่',
  ob_packs_title: 'สร้างแผนรายวัน',
  ob_packs_body: 'เปิดชุดกิจวัตรที่อยากได้ ทุกงานแก้ไขหรือลบได้ภายหลัง',
  ob_packs_existing: 'ตอนนี้มีงานอยู่แล้ว {n} งาน ชุดที่เปิดจะถูกเพิ่มเข้าไป',
  packs_total: 'จะเพิ่ม {n} งาน',
  pack_tasks: '{n} งาน',
  pack_morning: 'กิจวัตรตอนเช้า',
  pack_morning_d: 'ตื่น 06:00 มือถืออยู่นอกห้อง เขียน 3 งานสำคัญ',
  pack_deep: 'งานที่ต้องโฟกัส',
  pack_deep_d: 'Deep work และบล็อกงานตอนเย็น',
  pack_client: 'ทักลูกค้า',
  pack_client_d: 'DM วันละ 5 คนวันธรรมดา เตรียมรายชื่อวันเสาร์',
  pack_classes: 'ตารางเรียน',
  pack_classes_d: 'จ. 09:30 · พฤ. 13:30 · ศ. 08:00 (แก้ให้ตรงของตัวเองได้)',
  pack_health: 'สุขภาพ',
  pack_health_d: 'Weight training สัปดาห์ละ 3 วัน เดินทุกวัน',
  pack_evening: 'ช่วงเย็นก่อนนอน',
  pack_evening_d: 'ทำกับข้าว ปิดวัน จำกัดคลิป อ่านหนังสือก่อนนอน',
  pack_weekend: 'รีเซ็ตวันหยุด',
  pack_weekend_d: 'งานบ้าน ทบทวนสัปดาห์ เตรียมอาหาร',
  ob_why_title: 'ทำไปเพื่ออะไร',
  ob_why_body: 'เลือกสิ่งที่ผลักดันคุณ จะแสดงให้เห็นในวันที่ยาก',
  why_family: 'ให้ที่บ้านสบาย',
  why_independence: 'ยืนได้ด้วยตัวเอง',
  why_freedom: 'อิสระเรื่องเวลา',
  why_security: 'ความมั่นคงทางการเงิน',
  why_note_ph: 'เขียนด้วยคำของตัวเอง (ไม่บังคับ)',
  ob_commit_title: 'สัญญาข้อสุดท้าย',
  ob_commit_body: 'วันที่แย่ต้องมีแน่ วันแบบนั้นทำแค่ขั้นต่ำ:',
  commit_1: 'ทักลูกค้า 1 คน',
  commit_2: 'ทำงานแบบโฟกัส 25 นาที',
  commit_3: 'ขาดได้ 1 วัน ห้ามขาด 2 วันติด',
  commit_btn: 'สัญญา',
  remember_why: 'อย่าลืมว่าทำไปเพื่ออะไร',
  replay: 'ตั้งค่าเริ่มต้นใหม่',
  replay_body: 'ทำขั้นตอนตั้งค่าอีกรอบ ข้อมูลเดิมไม่หาย',
  close: 'ปิด',
  err_amount: 'ใส่เป็นตัวเลข เช่น 8000',
  need_migration: 'รัน supabase/migrations/0003_onboarding.sql ใน Supabase ก่อน',

  // AI weekly coach
  coach: 'โค้ชประจำสัปดาห์',
  coach_card_title: 'สรุปสัปดาห์',
  coach_card_body: 'โค้ช AI อ่านสัปดาห์ของคุณ แล้วบอกว่ายังไปทันเป้า 1 ล้านไหม',
  coach_card_last: 'สรุปล่าสุด {date}',
  coach_intro: 'สัปดาห์ละครั้ง โค้ชจะอ่านเงินเก็บ รายได้ และงานที่ทำ บอกว่ายังไปทันเป้า 1,000,000 บาทไหม แล้วแนะนำ 3 งานสำหรับสัปดาห์หน้า',
  coach_get: 'ขอสรุปสัปดาห์นี้',
  coach_new: 'สรุปใหม่',
  coach_thinking: 'กำลังอ่านสัปดาห์ของคุณ…',
  coach_left: 'เหลือ {n} จาก {t} ครั้งในสัปดาห์นี้',
  coach_none_left: 'ใช้ครบแล้วสำหรับสัปดาห์นี้ ขอใหม่ได้ {date}',
  coach_reviewed: 'สรุปเมื่อ {date}',
  pace_on_track: 'ทันเป้า',
  pace_close: 'เกือบทัน',
  pace_behind: 'ช้ากว่าเป้า',
  pace_not_enough_data: 'ข้อมูลยังไม่พอ',
  coach_saved: 'เงินเก็บ',
  coach_need: 'ต้องเก็บ / เดือน',
  coach_actual: 'เก็บได้ / เดือน',
  coach_done: 'งานที่ทำ',
  coach_wins: 'สิ่งที่ทำได้ดี',
  coach_focus: 'โฟกัสสัปดาห์หน้า',
  coach_suggestions: 'งานที่แนะนำ',
  coach_add: 'เพิ่มในรายการ',
  coach_added: 'เพิ่มแล้ว',
  coach_once: 'ครั้งเดียว · วันนี้',
  coach_disclaimer: 'โค้ชช่วยเรื่องนิสัยและการวางแผนธุรกิจ ไม่ใช่คำแนะนำด้านการเงินหรือการลงทุน',
  coach_err_limit: 'ใช้ครบแล้วสำหรับสัปดาห์นี้ ลองใหม่ได้ {date}',
  coach_err_setup: 'ยังไม่ได้ตั้งค่าโค้ช: {e}',
  coach_err_busy: 'โค้ชไม่ว่าง ลองใหม่ในอีกสักครู่',
  coach_err_refused: 'โค้ชตอบเรื่องนี้ไม่ได้ ลองใหม่ภายหลัง',
  coach_err: 'ขอสรุปไม่สำเร็จ: {e}',
  coach_old_lang: 'สรุปนี้เป็นอีกภาษา กด สรุปใหม่ เพื่อรับสรุปเป็นภาษานี้',

  load_failed: 'โหลดข้อมูลไม่สำเร็จ: {e}',
};

const DICTS: Record<Lang, Record<TKey, string>> = { en, th };
const LOCALE: Record<Lang, string> = { en: 'en-US', th: 'th-TH-u-ca-gregory' };

/** Minimal sans fonts: Inter for English, IBM Plex Sans Thai for Thai */
export const FONTS: Record<Lang, { regular: string; medium: string; semibold: string }> = {
  en: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold' },
  th: {
    regular: 'IBMPlexSansThai_400Regular',
    medium: 'IBMPlexSansThai_500Medium',
    semibold: 'IBMPlexSansThai_600SemiBold',
  },
};

function readLang(): Lang {
  try {
    const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY);
    return v === 'th' ? 'th' : 'en';
  } catch {
    return 'en';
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
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
        return s;
      },
      short: (d) => d.toLocaleDateString(loc, { day: 'numeric', month: 'short' }),
      weekday: (d) => d.toLocaleDateString(loc, { weekday: 'short' }),
      long: (d) => d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }),
    };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n must be used inside I18nProvider');
  return v;
}

/** 90 → "1h 30m" / "1 ชม. 30 นาที" */
export function formatMinutes(min: number, lang: Lang) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (lang === 'th') return [h ? `${h} ชม.` : '', m || !h ? `${m} นาที` : ''].filter(Boolean).join(' ');
  return [h ? `${h}h` : '', m || !h ? `${m}m` : ''].filter(Boolean).join(' ');
}
