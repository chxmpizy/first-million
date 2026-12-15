# แผนที่ Components

แต่ละหน้า (ไฟล์ใน `src/app/`) มีโฟลเดอร์ของตัวเองใน `src/components/<หน้า>/`
ไฟล์หน้าทำแค่ 2 อย่าง คือ **โหลดข้อมูล / คำนวณตัวเลข** แล้ว **ประกอบ component ตามลำดับบนลงล่าง**
ส่วน component แต่ละตัวมีหน้าที่แค่ "วาด" ส่วนนั้นของจอ

ด้านบนของไฟล์หน้าทุกไฟล์มี comment บอกว่าหน้านั้นมีส่วนอะไรบ้าง เรียงตามที่เห็นบนจอ

## ของที่ใช้ร่วมกันทุกหน้า

| ไฟล์ | คืออะไร |
| --- | --- |
| `ui.tsx` | ชุด UI พื้นฐาน: `Screen`, `Card`, `AppText`, `Button`, `Field`, `Chip`, `ProgressBar`, `Icon`, `Segmented`, `Stat`, `SectionTitle`, `QueryState` ฯลฯ |
| `task-item.tsx` | แถว to-do หนึ่งรายการ (ติ๊ก/แก้/ลบ) + ไอคอนและชื่อของแต่ละหมวด |
| `lang-toggle.tsx` | ปุ่มสลับ EN / TH แบบเล็ก |

## หน้า → ส่วนประกอบ

### Today — `app/(tabs)/index.tsx` → `today/`
1. `TodayHeader` — avatar, คำทักทาย, ปุ่ม +, หัวข้อใหญ่
2. `WeekDayPicker` — เลือกวัน จันทร์–อาทิตย์
3. `SummaryTiles` — ทำไปกี่งาน + เวลาโฟกัส
4. `HistoryCard` — กราฟ 21 วัน + streak
5. `CoachCard` — การ์ดเปิดโค้ช AI
6. `CategoryFilter` — ชิปกรองตามหมวด
7. `TaskSections` — รายการ to-do แบ่งเช้า/บ่าย/เย็น/เมื่อไหร่ก็ได้
8. `MinimumDayCard` — กติกา "วันขั้นต่ำ" + เหตุผลของเรา

### Weeks — `app/(tabs)/weeks.tsx` → `weeks/`
1. `CurrentWeekCard` — สัปดาห์ปัจจุบัน เป้า และความคืบหน้า
2. `WeekCard` × 12 — แต่ละสัปดาห์ กดเปิดเพื่อติ๊กงาน

### Goals — `app/(tabs)/goals.tsx` → `goals/`
1. `SavingsCard` — เงินเก็บตอนนี้ เทียบเป้า 1 ล้าน, วันที่เหลือ
2. `MilestoneCard` × N — แต่ละ milestone พร้อมแถบความคืบหน้า
- `milestone-progress.ts` — สูตรคำนวณว่า milestone ไปถึงไหนแล้ว

### Money — `app/(tabs)/money.tsx` → `money/`
1. `IncomeSummaryCard` — รายได้เดือนนี้ + ตัวเลขสรุป
2. `NewEntryForm` — ฟอร์มเพิ่มรายการเงิน
3. `SplitTipCard` — ทิปการแบ่งเงิน
4. `MoneyEntryRow` × N — รายการล่าสุด (กดค้างเพื่อลบ)
- `money-kinds.ts` — ประเภทเงิน 3 แบบ (ธุรกิจ / งานประจำ / เงินเก็บ)

### Plan — `app/(tabs)/plan.tsx` → `plan/`
1. `SavingsCard` (จาก `goals/`) — เงินเก็บเทียบเป้า + วันที่เหลือ
2. `PeriodCard` × N — แต่ละช่วงของแผน พร้อม `GoalRow` × N

### Settings — `app/(tabs)/settings.tsx` → `settings/`
1. โปรไฟล์: `SettingsRow` (แก้ไขโปรไฟล์ → `app/profile.tsx`), `GoalDateSetting`
2. แผน: ปรับแผนใหม่ (Plus), `ReviewDaySetting`, `ReplayOnboardingCard`
3. แอป: `LanguageSetting`, `RemindersSetting` (ใช้ `ReminderList` จาก `onboarding/`)
4. การสมัครสมาชิก: สถานะ Plus, จัดการการสมัคร (ลิงก์ไปหน้าสโตร์)
5. Privacy / Terms (ซ่อนจนกว่า `lib/consent.ts` มี URL)
6. ออกจากระบบ, `DeleteAccountCard` (ยืนยัน 2 ขั้น)

### Profile — `app/profile.tsx` (modal)
- ใช้ `YouStep`, `DayStep`, `StrengthsStep`, `HabitsStep` จาก `onboarding/` บนหน้าเดียว แล้วบันทึกลง `settings`

### Coach — `app/coach.tsx` → `coach/`
1. `CoachIntroCard` — ก่อนมีรีวิวแรก
2. `ReviewView` — รีวิวล่าสุด ประกอบด้วย `ReviewSummaryCard` → `WinsCard` → `FocusCard` → `SuggestionCard` × N
3. `AskCoachButton` — ปุ่มขอรีวิวใหม่ + จำนวนครั้งที่เหลือ

### Task (เพิ่ม/แก้ to-do) — `app/task.tsx` → `task/`
- `TaskShell` — กรอบ modal + ปุ่มปิด, `MissingTaskCard` — เมื่อหางานไม่เจอ
1. `DetailsCard` — ชื่องาน + โน้ต
2. `CategoryTimeCard` — หมวด + เวลาเริ่ม–จบ
3. `RepeatCard` — ครั้งเดียว (วันที่) หรือทุกสัปดาห์ (เลือกวัน)
- `form-parts.tsx` — `FieldLabel`, `FieldError`, `QuickPick`

### Onboarding — `app/onboarding.tsx` → `onboarding/`
- `FlowHeader` — ลูกศรย้อนซ้ายบน, ปุ่ม Skip (หรือปิด) ขวาบน
- 14 หน้า: `LangStep` → `ChoiceStep` (สิ่งที่สำคัญที่สุด) → `InterstitialStep` (ก้าวแรก) → `ChoiceStep` (อายุ) → `ChoiceStep` (รายได้) → `InterstitialStep` (แผนที่โตไปด้วยกัน) → `FinishStep` → `SavingsStep` → `PacksStep` → `WhyStep` → `RemindersStep` (+ `TimeWheel`) → `CommitStep` → `FeaturesStep` → `PaywallStep` (UI อย่างเดียว, แสดงเฉพาะรอบแรก)
- ชิ้นส่วนร่วม: `StepBody` (คำถามกลางจอ + คำอธิบายสีเทา), `PillOption` (ตัวเลือกทรงแคปซูล ขาว/ดำ), `PillButton` (ปุ่มดำด้านล่าง), `Footnote`
- `onboarding-config.ts` — ลำดับหน้า, หน้าที่ข้ามได้, ตัวเลือกคำถาม, ราคา Pro (ตัวอย่าง), `SHOW_PAYWALL`, สูตรคำนวณวันเส้นตาย
- ช่วงอายุ รายได้ต่อเดือน และคำตอบโปรไฟล์อื่นๆ (ชื่อ บทบาท เวลาตื่น/นอน ทักษะ นิสัย วันเป้าหมาย) บันทึกในแถว `settings` ของผู้ใช้บน Supabase (`useFinishOnboarding`); ในเครื่องเก็บแค่ค่าที่ใช้เติมฟอร์มตอนเล่นซ้ำ (`lib/profile.ts`: focus, ช่วงอายุ, ช่วงรายได้) และเวลาแจ้งเตือนรายวัน (`lib/reminders.ts`, ตั้งด้วย `expo-notifications`)

### Login — `app/login.tsx` → `login/`
- `Intro` — หน้าต้อนรับ: โลโก้ตัวอักษร ภาพลายเส้น ปุ่ม Begin (แสดงครั้งแรกครั้งเดียว)
- `LoginHero` — ครึ่งบน: สลับภาษา + ตัวอย่างงาน
- `LoginForm` — ครึ่งล่าง: สลับ เข้าสู่ระบบ / สร้างบัญชี, อีเมล รหัสผ่าน (ตรวจด้วย `lib/credentials.ts`)
- `AppleSignIn` — ปุ่ม Sign in with Apple (เฉพาะ iOS ที่รองรับ)

## เพิ่มส่วนใหม่ในหน้า

1. สร้างไฟล์ใน `src/components/<หน้า>/ชื่อ-ส่วน.tsx` (ชื่อไฟล์ kebab-case, ชื่อ component PascalCase)
2. export ใน `src/components/<หน้า>/index.ts`
3. import จาก `@/components/<หน้า>` แล้ววางในไฟล์หน้า และเพิ่มชื่อใน comment ด้านบนของไฟล์หน้า
