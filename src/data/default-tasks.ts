/**
 * Starter to-do list, based on the weekly schedule. It is copied into your account once
 * (in the language you are using at the time). After that, add, edit or delete freely.
 * days: 0 = Sunday … 6 = Saturday
 */
export type Category = 'deep' | 'client' | 'work' | 'study' | 'health' | 'life';
export const CATEGORIES: Category[] = ['deep', 'client', 'work', 'study', 'health', 'life'];

type Text = { en: string; th: string };
export type Pack = 'morning' | 'deep' | 'client' | 'classes' | 'health' | 'evening' | 'weekend';
export const PACKS: Pack[] = ['morning', 'deep', 'client', 'classes', 'health', 'evening', 'weekend'];

export type DefaultTask = {
  pack: Pack;
  title: Text;
  note: Text;
  start: string | null;
  end: string | null;
  category: Category;
  days: number[];
};

const WEEKDAYS = [1, 2, 3, 4, 5];
const DAILY = [0, 1, 2, 3, 4, 5, 6];

export const DEFAULT_TASKS: DefaultTask[] = [
  {
    pack: 'morning',
    title: { en: 'Wake up, phone stays outside the bedroom', th: 'ตื่น มือถืออยู่นอกห้องนอน' },
    note: { en: 'Glass of water\nOpen the curtains\nNo phone for the first 30 minutes', th: 'ดื่มน้ำ 1 แก้ว\nเปิดม่านรับแสง\n30 นาทีแรกไม่แตะมือถือ' },
    start: '06:00', end: '06:10', category: 'health', days: WEEKDAYS,
  },
  {
    pack: 'morning',
    title: { en: "Write today's top 3", th: 'เขียน 3 งานสำคัญของวันนี้' },
    note: { en: 'Task #1 must bring in money\nTask #2 moves a project forward\nTask #3 is life admin', th: 'ข้อ 1 ต้องเป็นงานที่ทำให้มีเงินเข้า\nข้อ 2 งานที่ทำให้โปรเจกต์คืบ\nข้อ 3 เรื่องชีวิต' },
    start: '06:10', end: '06:15', category: 'work', days: WEEKDAYS,
  },
  {
    pack: 'deep',
    title: { en: 'Deep work · round 1', th: 'Deep work รอบที่ 1' },
    note: { en: '45 min → 5 min break → 40 min\nPhone in another room, chats closed\nWork on top-3 task #1 only', th: '45 นาที → พัก 5 → 40 นาที\nมือถืออยู่อีกห้อง ปิดแชต\nทำงานข้อ 1 อย่างเดียว' },
    start: '06:15', end: '07:45', category: 'deep', days: [1, 2, 3, 4],
  },
  {
    pack: 'deep',
    title: { en: 'Deep work · short round', th: 'Deep work รอบสั้น' },
    note: { en: 'Class at 08:00, so keep it to 45 minutes', th: 'มีเรียน 08:00 ทำแค่ 45 นาที' },
    start: '06:15', end: '07:00', category: 'deep', days: [5],
  },
  {
    pack: 'classes',
    title: { en: 'Class', th: 'เรียน' },
    note: { en: 'Walk to campus 20–30 min\nSit in front, phone face down', th: 'เดินไปมหาลัย 20–30 นาที\nนั่งหน้าห้อง คว่ำมือถือ' },
    start: '09:30', end: '12:30', category: 'study', days: [1],
  },
  {
    pack: 'classes',
    title: { en: 'Class', th: 'เรียน' },
    note: { en: 'Leave by 13:00', th: 'ออกจากห้องก่อน 13:00' },
    start: '13:30', end: '16:30', category: 'study', days: [4],
  },
  {
    pack: 'classes',
    title: { en: 'Class', th: 'เรียน' },
    note: { en: 'Leave by 07:30', th: 'ออกจากห้องก่อน 07:30' },
    start: '08:00', end: '11:00', category: 'study', days: [5],
  },
  {
    pack: 'deep',
    title: { en: 'Deep work · round 2', th: 'Deep work รอบที่ 2' },
    note: { en: 'Continue the morning task\nIf finished, start task #2', th: 'ทำงานต่อจากเมื่อเช้า\nถ้าเสร็จแล้ว เริ่มงานข้อ 2' },
    start: '09:30', end: '11:00', category: 'deep', days: [2, 3],
  },
  {
    pack: 'deep',
    title: { en: 'Light work at the co-working space', th: 'งานเบาที่ co-working space' },
    note: { en: 'Low-energy time: small tasks only\nEdit subtitles, reply to clients, find references\nBring water, skip the café', th: 'ช่วงพลังงานต่ำ ทำงานเล็กๆ\nใส่ซับ ตอบลูกค้า หา reference\nพกน้ำไปเอง ไม่ต้องซื้อกาแฟ' },
    start: '13:30', end: '15:00', category: 'work', days: [1, 2, 3, 5],
  },
  {
    pack: 'health',
    title: { en: 'Weight training', th: 'Weight training ในห้อง' },
    note: { en: 'Warm up 5 min\nSquat · push-up · row · plank, 3 sets each\nStretch 5 min', th: 'วอร์ม 5 นาที\nsquat · push-up · row · plank ท่าละ 3 เซ็ต\nยืด 5 นาที' },
    start: '16:30', end: '17:15', category: 'health', days: [1, 3, 6],
  },
  {
    pack: 'health',
    title: { en: 'Walk 20 minutes', th: 'เดิน 20 นาที' },
    note: { en: 'No headphones, or a podcast at most', th: 'ไม่ใส่หูฟัง หรือฟัง podcast ได้' },
    start: '16:30', end: '16:50', category: 'health', days: [0, 2, 4, 5],
  },
  {
    pack: 'evening',
    title: { en: 'Cook dinner', th: 'ทำกับข้าว + กินข้าวเย็น' },
    note: { en: 'Use meal-prep ingredients\nWash up right after eating', th: 'ใช้ของที่เตรียมไว้วันอาทิตย์\nล้างจานทันทีหลังกิน' },
    start: '17:15', end: '18:15', category: 'life', days: DAILY,
  },
  {
    pack: 'client',
    title: { en: 'DM 5 new clients + follow-ups', th: 'ทักลูกค้าใหม่ 5 คน + ติดตามคนเก่า' },
    note: { en: 'Before opening any clips\nAttach a sample made from their content\nLog the count in your list', th: 'ทำก่อนเปิดคลิปใดๆ\nแนบตัวอย่างที่ทำจากคอนเทนต์ของเขา\nจดจำนวนลงลิสต์' },
    start: '18:30', end: '19:00', category: 'client', days: WEEKDAYS,
  },
  {
    pack: 'deep',
    title: { en: 'Work block 1', th: 'บล็อกงาน 1' },
    note: { en: '50 minutes on one task\nIf lonely, go to the library or call a friend to co-work', th: 'งานเดียว 50 นาที\nถ้าเหงา ไปห้องสมุดหรือคอลทำงานกับเพื่อน' },
    start: '19:00', end: '19:50', category: 'work', days: WEEKDAYS,
  },
  {
    pack: 'deep',
    title: { en: 'Work block 2', th: 'บล็อกงาน 2' },
    note: { en: 'Portfolio, dev, or practice a new skill', th: 'งานพอร์ต dev หรือฝึกทักษะใหม่' },
    start: '20:00', end: '20:50', category: 'work', days: [1, 2, 3, 4],
  },
  {
    pack: 'evening',
    title: { en: 'Close the day', th: 'ปิดวัน' },
    note: { en: 'Log any money in the app\nTick what you did\nWrite tomorrow\'s first task', th: 'บันทึกเงินในแอป\nติ๊กสิ่งที่ทำ\nเขียนงานแรกของพรุ่งนี้' },
    start: '21:30', end: '21:40', category: 'work', days: DAILY,
  },
  {
    pack: 'evening',
    title: { en: 'Short videos: 30 min max', th: 'คลิปสั้นไม่เกิน 30 นาที' },
    note: { en: 'Tick if you stayed under the limit or skipped them', th: 'ติ๊กถ้าดูไม่เกินเวลา หรือไม่ได้ดูเลย' },
    start: null, end: null, category: 'life', days: DAILY,
  },
  {
    pack: 'evening',
    title: { en: 'Screens off + read a novel', th: 'ปิดจอ + อ่านนิยาย' },
    note: { en: 'Phone charging outside the bedroom\nRead until 22:45, sleep by 23:00', th: 'ชาร์จมือถือนอกห้องนอน\nอ่านถึง 22:45 นอน 23:00' },
    start: '22:00', end: '22:45', category: 'life', days: DAILY,
  },
  {
    pack: 'deep',
    title: { en: 'Deep work · Saturday', th: 'Deep work วันเสาร์' },
    note: { en: '3 hours with breaks\nBest slot of the week for demos and portfolio', th: '3 ชั่วโมง มีพักเป็นช่วง\nช่วงที่ดีที่สุดของสัปดาห์สำหรับทำ demo และพอร์ต' },
    start: '08:30', end: '11:30', category: 'deep', days: [6],
  },
  {
    pack: 'weekend',
    title: { en: 'Laundry + clean the room', th: 'ซักผ้า + ทำความสะอาดห้อง' },
    note: { en: 'Start the laundry first\nClean the desk last', th: 'เริ่มจากซักผ้าก่อน\nเก็บโต๊ะทำงานเป็นอย่างสุดท้าย' },
    start: '13:00', end: '15:00', category: 'life', days: [6],
  },
  {
    pack: 'client',
    title: { en: 'Prepare next week\'s DM list', th: 'เตรียมรายชื่อลูกค้าที่จะทักสัปดาห์หน้า' },
    note: { en: '25 names with a link and one note each', th: '25 รายชื่อ พร้อมลิงก์และโน้ตคนละบรรทัด' },
    start: '16:00', end: '17:00', category: 'client', days: [6],
  },
  {
    pack: 'weekend',
    title: { en: 'Weekly review', th: 'ทบทวนสัปดาห์' },
    note: { en: 'Check 3 numbers: DMs · income · savings\nTick the week tasks\nPlan next week', th: 'ดู 3 ตัวเลข: DM · รายได้ · เงินเก็บ\nติ๊กงานของสัปดาห์\nวางแผนสัปดาห์หน้า' },
    start: '09:00', end: '10:00', category: 'work', days: [0],
  },
  {
    pack: 'weekend',
    title: { en: 'Meal prep for the week', th: 'เตรียมอาหารทั้งสัปดาห์' },
    note: { en: 'Cook rice + 2 proteins\nWash and cut vegetables', th: 'หุงข้าว + โปรตีน 2 อย่าง\nล้างและหั่นผัก' },
    start: '17:00', end: '18:30', category: 'life', days: [0],
  },
];
