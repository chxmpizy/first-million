# First Million

แอปติดตามแผน "ล้านแรกก่อน 24" สำหรับใช้คนเดียว ข้อมูลเก็บบน Supabase ทำให้เปิดจากเครื่องไหนก็เห็นข้อมูลชุดเดียวกัน

- **วันนี้:** เช็กลิสต์กิจวัตร 9 ข้อ, จำนวนวันที่ทำติดกัน และตารางย้อนหลัง 21 วัน
- **สัปดาห์:** แผน 12 สัปดาห์แรก ติ๊กงานได้ทีละข้อ และสัปดาห์ปัจจุบันจะเปิดไว้ให้อัตโนมัติ
- **เป้าหมาย:** ยอดเงินเก็บเทียบกับ 1,000,000 และเป้าย่อย 12 ขั้น แถบความคืบหน้าคำนวณจากบันทึกเงิน
- **เงิน:** บันทึกรายได้ธุรกิจ เงินเดือน และยอดเงินเก็บรวม
- **แผน:** 5 เฟส, กฎ 8 ข้อ, ตั้งวันเส้นชัย และออกจากระบบ

Stack: Expo SDK 58 · Expo Router (NativeTabs) · TypeScript · Supabase (Auth + Postgres + RLS) · TanStack Query

## โครงสร้าง

```
src/
  app/                 หน้าจอ (Expo Router)
    _layout.tsx        Providers + guard ล็อกอิน
    login.tsx
    (tabs)/            index (วันนี้) · weeks · goals · money · plan
  components/          ui.tsx (AppText, Card, CheckRow, ProgressBar, Button…) · habit-grid.tsx
  constants/theme.ts   สีโหมดสว่าง/มืด, ระยะห่าง
  data/roadmap.ts      เนื้อหา roadmap ทั้งหมด (แก้ข้อความที่นี่)
  lib/                 supabase.ts · auth.tsx · queries.ts · figures.ts · date.ts
supabase/migrations/   SQL สร้างตาราง + RLS
```

## ตั้งค่าครั้งแรก

### 1. Supabase
1. สร้างโปรเจกต์ใหม่ที่ supabase.com
2. ไปที่ **SQL Editor** แล้วรันไฟล์ `supabase/migrations/0001_init.sql` ตามด้วย `0002_tasks.sql` และ `0003_onboarding.sql` (รันซ้ำได้ ไม่เสียหาย)
3. ไปที่ **Authentication → Users → Add user** สร้างบัญชีของคุณด้วยอีเมลและรหัสผ่าน (ติ๊ก Auto Confirm)
4. ไปที่ **Authentication → Sign In / Providers** แล้วปิด **Allow new users to sign up** เพื่อไม่ให้คนอื่นสมัครเข้ามาได้
5. ไปที่ **Project Settings → API** คัดลอก Project URL และ publishable key (หรือ anon key)

### 2. โปรเจกต์
```bash
npm install
```
```bash
cp .env.example .env
```
ใส่ค่าที่ได้จากขั้นที่ 1.5 ลงใน `.env` แล้วรัน
```bash
npx expo start
```
เปิดบนมือถือด้วยแอป Expo Go (สแกน QR) แล้วล็อกอิน

## ติดตั้งเป็นแอปจริงบนมือถือ (ไม่ต้องรัน dev server)

ใช้ EAS Build ซึ่ง build บน cloud ได้เลย ไม่ต้องติดตั้ง Xcode หรือ Android Studio

```bash
npx eas-cli@latest login
```
```bash
npx eas-cli@latest init
```
ก่อน build ให้ใส่ค่าจาก `.env` เป็น environment variables ของ EAS ด้วย ไม่อย่างนั้นแอปที่ build ออกมาจะเชื่อมต่อ Supabase ไม่ได้
```bash
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://..." --environment preview --visibility plaintext
```
```bash
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_KEY --value "sb_publishable_..." --environment preview --visibility plaintext
```

- **Android (ฟรี):** ได้ไฟล์ .apk มาติดตั้งตรงๆ
  ```bash
  npx eas-cli@latest build --platform android --profile preview
  ```
- **iPhone:** ต้องมี Apple Developer Program ($99/ปี) แล้ว build profile `preview` (ลงทะเบียนเครื่องด้วย `eas device:create`) หรือใช้ `production` แล้วส่งขึ้น TestFlight
- **อัปเดตโค้ดภายหลัง** โดยไม่ต้อง build ใหม่: ใช้ `eas update` (ต้องติดตั้ง `expo-updates` ก่อน)

## แก้เนื้อหาแผน
แก้ได้ที่ `src/data/roadmap.ts` แต่ละรายการมี `id` ที่ผูกกับข้อมูลที่ติ๊กไว้ ถ้าเปลี่ยน id ของงานเดิม รายการที่เคยติ๊กไว้จะไม่แสดง

## คำสั่งที่ใช้บ่อย
| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `npx expo start` | เปิด dev server |
| `npm run typecheck` | ตรวจ TypeScript |
| `npx expo lint` | ตรวจ lint (ครั้งแรกจะสร้าง config ให้อัตโนมัติ) |
| `npx expo install <pkg>` | ติดตั้งแพ็กเกจให้ตรงเวอร์ชัน SDK |

## สิ่งที่ทำต่อได้
- แจ้งเตือนรายวันตอน 06:00 และ 18:30 ด้วย `expo-notifications`
- ตัวเลือกวันที่แบบปฏิทินแทนช่องพิมพ์ `YYYY-MM-DD`
- กราฟเส้นทางเงินเก็บเทียบกับแผน (เหมือนหน้าเว็บ)
- Widget หน้าจอหลักที่แสดงยอดเงินเก็บ

## To-do list และภาษา
- รายการงานเริ่มต้นมาจาก "task packs" ที่เลือกตอน setup (`src/data/default-tasks.ts`) หลังจากนั้นเพิ่ม/แก้/ลบได้อิสระ
- เพิ่มงาน: ปุ่ม + · แก้ไข: แตะงานแล้วกด Edit หรือกดค้าง · ลบ: แตะงานแล้วกด Delete
- ภาษาเริ่มต้นเป็นอังกฤษ เปลี่ยนได้ที่หน้า login (มุมขวาบน) หรือ Plan → Settings
- ข้อความแปลอยู่ที่ `src/lib/i18n.tsx` เนื้อหา roadmap ภาษาอังกฤษอยู่ที่ `src/data/roadmap.en.ts`

## Onboarding
- **Intro** (3 สไลด์ ก่อนหน้า login) แสดงครั้งเดียวต่อเครื่อง กด Skip ได้ — `src/components/intro.tsx`
- **Setup** (6 ขั้น หลัง login ครั้งแรก) — `src/app/onboarding.tsx`
  1. ภาษา 2. เส้นชัย (วันเกิด + อายุเป้าหมาย ค่าเริ่มต้น 24 หรือเลือกวันที่เอง) 3. เงินเก็บเริ่มต้น (ข้ามได้)
  4. เลือก task packs 5. เหตุผลที่ทำ ("why" แสดงบนหน้า Today) 6. คำสัญญา 3 ข้อ
- เล่นซ้ำได้ที่ Plan → Replay setup (packs จะไม่ถูกเลือกไว้ เพื่อไม่ให้งานซ้ำ)
- ต้องรัน `0003_onboarding.sql` ก่อน ถ้ายังไม่รัน แอปจะข้าม setup และปุ่ม Replay จะกดไม่ได้

## โค้ช AI ประจำสัปดาห์

หน้า "วันนี้" มีการ์ด **สรุปสัปดาห์** กดแล้วโค้ช (Claude Haiku 5.5) จะอ่านเงินเก็บ รายได้ และงานที่ติ๊กใน 7 วันล่าสุด บอกว่ายังทันเป้า 1 ล้านไหม แล้วแนะนำ 3 งานที่กดเพิ่มเข้า to-do ได้ทันที

- โค้ดฝั่งเซิร์ฟเวอร์: `supabase/functions/weekly-coach/index.ts` (API key ของ Anthropic อยู่ใน Supabase secrets เท่านั้น ไม่อยู่ในแอป)
- ตาราง: `supabase/migrations/0004_coach.sql` (แอปอ่านได้อย่างเดียว เฉพาะ Edge Function ที่เขียนได้)
- จำกัด 3 ครั้งต่อ 7 วันต่อคน เปลี่ยนได้ด้วย secret `COACH_WEEKLY_LIMIT` (แก้ `COACH_WEEKLY_LIMIT` ใน `src/lib/queries.ts` ให้ตรงกันด้วย)

ติดตั้ง:

```bash
# 1) รัน supabase/migrations/0004_coach.sql ใน Supabase → SQL Editor
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
npx supabase functions deploy weekly-coach
```
