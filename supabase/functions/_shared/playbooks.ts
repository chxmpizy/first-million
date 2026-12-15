/**
 * Playbooks: founder-curated paths, one per skill, that the AI fits to each user's time and money.
 * The playbook fallback places these tasks as-is when the AI fails, so content must be usable directly.
 *
 * Draft content: founder to review before launch.
 *
 * Rules for content: en + th for every Text. No promised income, no investment / trading / crypto
 * advice, no real people's names, likenesses or brands. Money targets are shares of the user's own goal.
 *
 * Import-free on purpose: Deno, Jest and the app all import this file.
 */

export type Skill = 'ai' | 'coding' | 'content' | 'writing' | 'design' | 'sales' | 'other';
export type Habit = 'dopamine' | 'distraction' | 'excuses' | 'procrastination' | 'lazy' | 'confidence';
/** Single source for task categories (re-exported by src/lib/tasks.ts) */
export type Category = 'deep' | 'client' | 'work' | 'study' | 'health' | 'life';

export type Text = { en: string; th: string };
export type Minutes = 30 | 60 | 90 | 120;
/** No fixed time: placement picks the slot. `days` are weekdays, 0 = Sunday. */
export type TaskTemplate = { title: Text; note: Text; category: Category; days: number[]; minutes: Minutes };
export type PeriodTemplate = {
  title: Text;
  /** Typical length in days */
  days: number;
  /** Money target for this period as a share of the user's goal */
  moneyShare: number;
  goals: { title: Text; target: number }[];
  /** `goal` is an index into `goals`, or null */
  tasks: (TaskTemplate & { goal: number | null })[];
};
export type PlaybookId = 'dev_services' | 'ai_services' | 'content' | 'writing' | 'service_first';
export type Playbook = {
  id: PlaybookId;
  version: number;
  skills: Skill[];
  title: Text;
  principles: Text[];
  periods: PeriodTemplate[];
  guardrails: Record<Habit, TaskTemplate[]>;
  routines: TaskTemplate[];
};

// ---------------------------------------------------------------- helpers

const x = (en: string, th: string): Text => ({ en, th });

function task(category: Category, days: number[], minutes: Minutes, title: Text, note: Text): TaskTemplate {
  return { title, note, category, days, minutes };
}

function pt(
  goal: number | null,
  category: Category,
  days: number[],
  minutes: Minutes,
  title: Text,
  note: Text,
): TaskTemplate & { goal: number | null } {
  return { ...task(category, days, minutes, title, note), goal };
}

const goal = (target: number, en: string, th: string) => ({ title: x(en, th), target });

const WEEKDAYS = [1, 2, 3, 4, 5];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

// ---------------------------------------------------------------- shared guardrails + routines

/** Small tasks added for each bad habit the user picked */
const GUARDRAILS: Record<Habit, TaskTemplate[]> = {
  dopamine: [
    task('life', WEEKDAYS, 30,
      x('Put your phone outside the room during deep work', 'วางมือถือไว้นอกห้องระหว่าง deep work'),
      x('Put the phone in another room before your first focus block. Turn on Do Not Disturb.',
        'ก่อนเริ่มบล็อกงานแรก เอามือถือไปไว้อีกห้อง และเปิดโหมดห้ามรบกวน')),
    task('life', EVERY_DAY, 30,
      x('Cap short videos at 30 minutes today', 'ดูคลิปสั้นวันนี้ไม่เกิน 30 นาที'),
      x('Watch only after your client work is done. Set a timer. Tick it if you stayed under or skipped.',
        'ดูได้หลังทำงานลูกค้าเสร็จเท่านั้น ตั้งเวลาไว้ ติ๊กถ้าไม่เกินเวลาหรือไม่ได้ดูเลย')),
  ],
  distraction: [
    task('deep', WEEKDAYS, 30,
      x('Close chats and tabs before you start work', 'ปิดแชตและแท็บที่ไม่ใช้ก่อนเริ่มงาน'),
      x('Keep only the one window you need. Write any stray thought on paper and come back to it later.',
        'เปิดไว้แค่หน้าต่างเดียวที่ต้องใช้ ถ้านึกเรื่องอื่นได้ให้จดลงกระดาษไว้ก่อน แล้วค่อยกลับมาดู')),
    task('deep', [6], 120,
      x('Work from a café or library for one block', 'ไปทำงานที่ร้านกาแฟหรือห้องสมุด 1 บล็อก'),
      x('A new place with people around makes focus easier than working alone in your room.',
        'ที่ใหม่ที่มีคนอื่นนั่งทำงานอยู่ด้วย ช่วยให้โฟกัสง่ายกว่านั่งทำคนเดียวในห้อง')),
  ],
  excuses: [
    task('client', EVERY_DAY, 30,
      x('Do the minimum: 1 message and 25 minutes of work', 'ทำขั้นต่ำ: ทักลูกค้า 1 คน และทำงาน 25 นาที'),
      x('Miss one day, never two in a row. On bad days the minimum still counts.',
        'ขาดได้ 1 วัน ห้ามขาด 2 วันติด วันที่แย่ทำแค่ขั้นต่ำก็นับแล้ว')),
    task('life', [0], 30,
      x('Write down what you skipped this week and one fix', 'เขียนสิ่งที่ข้ามไปสัปดาห์นี้ และวิธีแก้ 1 ข้อ'),
      x('No blame. Name the real reason, then pick one small change for next week.',
        'ไม่ต้องโทษตัวเอง เขียนเหตุผลจริงๆ แล้วเลือกเปลี่ยน 1 อย่างเล็กๆ สำหรับสัปดาห์หน้า')),
  ],
  procrastination: [
    task('deep', WEEKDAYS, 30,
      x('Just start: 25 minutes on the first goal task', 'แค่เริ่ม: ทำงานแรกของเป้าหมาย 25 นาที'),
      x('Set a 25-minute timer and open the task. You can stop when it rings. Most days you will keep going.',
        'ตั้งเวลา 25 นาที แล้วเปิดงานขึ้นมา หมดเวลาจะหยุดก็ได้ ส่วนใหญ่จะทำต่อเอง')),
    task('work', [1], 30,
      x('Break the biggest task into 30-minute steps', 'แบ่งงานที่ใหญ่ที่สุดเป็นขั้นละ 30 นาที'),
      x('Write each step so small that you know exactly what to do first.',
        'เขียนแต่ละขั้นให้เล็กพอที่รู้ทันทีว่าต้องเริ่มทำอะไรก่อน')),
  ],
  lazy: [
    task('health', EVERY_DAY, 30,
      x('Walk or exercise for 20 minutes', 'เดินหรือออกกำลังกาย 20 นาที'),
      x('Energy for evening work comes from moving during the day.',
        'แรงสำหรับทำงานตอนเย็นมาจากการได้ขยับตัวระหว่างวัน')),
    task('life', EVERY_DAY, 30,
      x('Set up tomorrow’s first task before bed', 'เตรียมงานแรกของพรุ่งนี้ก่อนนอน'),
      x('Open the file or write the first line now, so tomorrow starts with no decision to make.',
        'เปิดไฟล์หรือเขียนบรรทัดแรกไว้เลย พรุ่งนี้จะได้เริ่มทันทีโดยไม่ต้องคิด')),
  ],
  confidence: [
    task('life', EVERY_DAY, 30,
      x('Write down one small win from today', 'เขียนเรื่องที่ทำได้ดีวันนี้ 1 เรื่อง'),
      x('Small counts: a message sent, a sample finished, a reply received. Read the list when you doubt yourself.',
        'เรื่องเล็กก็นับ: ส่งข้อความไป 1 คน ทำตัวอย่างงานเสร็จ ได้คำตอบกลับ อ่านลิสต์นี้ตอนที่ไม่มั่นใจ')),
    task('client', WEEKDAYS, 30,
      x('Send the one message you have been avoiding', 'ส่งข้อความที่เลื่อนมานาน 1 ข้อความ'),
      x('Keep it short and friendly. A "no" is information, not a judgment of you.',
        'เขียนสั้นๆ และเป็นมิตร คำตอบว่า "ไม่" คือข้อมูล ไม่ได้ตัดสินตัวคุณ')),
  ],
};

/** Daily structure that replaces the old task packs: morning, evening, health, weekend */
const ROUTINES: TaskTemplate[] = [
  task('life', EVERY_DAY, 30,
    x('Plan your top 3 tasks for today', 'เขียน 3 งานสำคัญของวันนี้'),
    x('The first one should be work that brings money closer. No phone for the first 30 minutes.',
      'ข้อแรกต้องเป็นงานที่ทำให้มีเงินเข้า 30 นาทีแรกหลังตื่นไม่แตะมือถือ')),
  task('life', EVERY_DAY, 30,
    x('Log today’s money and tick your tasks', 'บันทึกเงินวันนี้ และติ๊กงานในแอป'),
    x('Two minutes is enough. Then screens off and get ready for bed.',
      'ใช้เวลาแค่ 2 นาที แล้วปิดจอ เตรียมตัวนอน')),
  task('health', [1, 3, 5], 30,
    x('Exercise for 30 minutes', 'ออกกำลังกาย 30 นาที'),
    x('Walk, run, cycle or work out. Anything that gets your heart rate up.',
      'เดิน วิ่ง ปั่นจักรยาน หรือเล่นเวท อะไรก็ได้ที่ทำให้หัวใจเต้นแรงขึ้น')),
  task('life', [0], 60,
    x('Review the week and plan the next one', 'ทบทวนสัปดาห์นี้ และวางแผนสัปดาห์หน้า'),
    x('Check three numbers: messages sent, income, savings. Pick the one thing that matters most next week.',
      'ดู 3 ตัวเลข: ข้อความที่ส่ง · รายได้ · เงินเก็บ แล้วเลือก 1 เรื่องที่สำคัญที่สุดของสัปดาห์หน้า')),
  task('life', [6], 120,
    x('Rest: time with friends or family, no work', 'พักจริงๆ: ใช้เวลากับเพื่อนหรือครอบครัว ไม่ทำงาน'),
    x('Rest is part of the plan. You will work better next week.',
      'การพักเป็นส่วนหนึ่งของแผน สัปดาห์หน้าจะทำงานได้ดีขึ้น')),
];

// ---------------------------------------------------------------- shared task text

const NOTE_SHOW_WORK = x(
  'Show work, do not pitch: include something made from their own content or business.',
  'ส่งตัวอย่างงานให้ดู ไม่ต้องขายของ: แนบงานที่ทำจากคอนเทนต์หรือธุรกิจของเขาเอง',
);
const NOTE_FOLLOW_UP = x(
  'One friendly line is enough, e.g. "Did you get a chance to look at the sample?"',
  'ข้อความสั้นบรรทัดเดียวพอ เช่น "ได้ลองดูตัวอย่างที่ส่งไปหรือยังครับ/คะ"',
);
const NOTE_INTERVIEW = x(
  'Ask how they handle it today and where they lose time or money. Do not sell. Write down their exact words.',
  'ถามว่าตอนนี้เขาจัดการเรื่องนี้ยังไง และเสียเวลาหรือเงินตรงไหน ห้ามขายของ จดคำพูดของเขาแบบคำต่อคำ',
);
const NOTE_REVIEW = x(
  'Ask for two or three sentences about the result, and permission to show the work in your portfolio.',
  'ขอความเห็นสั้นๆ 2–3 ประโยคเกี่ยวกับผลงาน และขออนุญาตใช้งานชิ้นนี้เป็นพอร์ต',
);
const NOTE_DEPOSIT = x(
  'Always take a 50% deposit before you start, and confirm the scope as a written list.',
  'ขอมัดจำ 50% ก่อนเริ่มงานทุกครั้ง และให้ลูกค้ายืนยันขอบเขตงานที่เขียนเป็นข้อๆ',
);
const NOTE_SAVE = x(
  'Move your savings share to a separate account the day money arrives. No speculation.',
  'เงินเข้าวันไหน โอนส่วนที่จะเก็บเข้าบัญชีแยกวันนั้นเลย ห้ามเอาไปเก็งกำไร',
);

const listProspects = (g: number, en: string, th: string) =>
  pt(g, 'client', WEEKDAYS, 30, x(en, th),
    x('Look for people who clearly need your skill and can pay. Write one line on why each one fits.',
      'หาคนที่เห็นชัดว่าต้องการทักษะของคุณและมีกำลังจ่าย จดไว้ 1 บรรทัดว่าทำไมแต่ละคนถึงเหมาะ'));
const followUp = (g: number | null, days: number[]) =>
  pt(g, 'client', days, 30, x('Follow up with a one-line message', 'ติดตามคนที่ยังไม่ตอบ ด้วยข้อความบรรทัดเดียว'), NOTE_FOLLOW_UP);
const askReview = (g: number | null) =>
  pt(g, 'client', [5], 30, x('Ask for a short review and portfolio permission', 'ขอรีวิวสั้นๆ และขออนุญาตใช้งานเป็นพอร์ต'), NOTE_REVIEW);
const saveIncome = () =>
  pt(null, 'life', [0], 30, x('Move this week’s income to savings', 'โอนรายได้สัปดาห์นี้เข้าบัญชีเงินเก็บ'), NOTE_SAVE);
const setLimits = () =>
  pt(null, 'life', [1], 30,
    x('Set app limits and move distracting apps', 'ตั้งเวลาจำกัดแอป และย้ายแอปที่ดึงความสนใจ'),
    x('Cap short-video apps at 30 minutes a day and move them off your home screen. Charge your phone outside the bedroom.',
      'ตั้งให้แอปคลิปสั้นรวมไม่เกิน 30 นาทีต่อวัน ย้ายออกจากหน้าแรก และชาร์จมือถือนอกห้องนอน'));
const writeWhy = () =>
  pt(null, 'life', [2], 30,
    x('Write your why and put it by your desk', 'เขียน "ทำไม" ของตัวเอง แปะไว้ข้างโต๊ะ'),
    x('Three short reasons you want this, e.g. family, standing on your own, freedom.',
      'เหตุผลสั้นๆ 3 ข้อว่าทำไมอยากได้สิ่งนี้ เช่น ให้ที่บ้านสบาย · ยืนด้วยตัวเอง · อิสระ'));
const reviewQuarter = (g0: number, g1: number) => [
  pt(g0, 'life', [6], 60,
    x('Check your numbers for the last 90 days', 'ดูตัวเลขย้อนหลัง 90 วัน'),
    x('Messages sent · clients · income · baht per hour for each kind of work.',
      'ข้อความที่ส่ง · จำนวนลูกค้า · รายได้ · ได้กี่บาทต่อชั่วโมงในงานแต่ละแบบ')),
  pt(g1, 'deep', [0], 60,
    x('Pick the work with the best baht per hour', 'เลือกงานที่ได้บาทต่อชั่วโมงสูงที่สุด'),
    x('Make it your main work and give it 70% of your working time next quarter.',
      'ให้เป็นงานหลัก และใช้เวลาทำงาน 70% กับงานนี้ในไตรมาสหน้า')),
];

// ---------------------------------------------------------------- playbooks

const SERVICE_FIRST: Playbook = {
  id: 'service_first',
  version: 1,
  skills: [],
  title: x('Service first', 'เริ่มจากขายบริการ'),
  principles: [
    x('Sell a service before you build a product', 'ขายบริการก่อน แล้วค่อยสร้างสินค้า'),
    x('Talk to customers before you build anything', 'คุยกับลูกค้าก่อนลงมือสร้างอะไรทุกครั้ง'),
    x('Show work, do not pitch', 'ส่งตัวอย่างงานให้ดู ไม่ต้องขายของ'),
    x('Reach out to someone every day', 'ทักลูกค้าทุกวัน'),
    x('Miss one day, never two in a row', 'ขาดได้ 1 วัน ห้ามขาด 2 วันติด'),
    x('Watch only three numbers: outreach, income, savings', 'ดูแค่ 3 ตัวเลข: การทักลูกค้า · รายได้ · เงินเก็บ'),
    x('Save money the day it arrives', 'เงินเข้าเมื่อไหร่ โอนเข้าบัญชีเก็บทันที'),
    x('No shortcuts and no get-rich-quick schemes', 'ไม่มีทางลัด ไม่หลงเชื่อวิธีรวยเร็ว'),
  ],
  periods: [
    {
      title: x('Set up your system and pick a service', 'ตั้งระบบ + เลือกบริการที่จะขาย'),
      days: 7,
      moneyShare: 0,
      goals: [goal(3, 'Make 3 work samples', 'ทำตัวอย่างงาน 3 ชิ้น'), goal(30, 'List 30 people who could pay you', 'ลิสต์คนที่อาจจ้างคุณ 30 ราย')],
      tasks: [
        setLimits(),
        writeWhy(),
        listProspects(1, 'Add 6 potential clients to your list', 'เพิ่มลูกค้าที่เป็นไปได้ลงลิสต์ 6 ราย'),
        pt(0, 'deep', [1, 3, 5], 60,
          x('Make one work sample', 'ทำตัวอย่างงาน 1 ชิ้น'),
          x('Make it for a real person on your list, using their own material where you can.',
            'ทำให้คนจริงในลิสต์ ใช้ข้อมูลหรือคอนเทนต์ของเขาเองถ้าทำได้')),
      ],
    },
    {
      title: x('Reach out to 30 prospects', 'ทักลูกค้า 30 ราย'),
      days: 14,
      moneyShare: 0,
      goals: [goal(30, 'Send 30 client DMs', 'ส่ง DM หาลูกค้า 30 คน'), goal(3, 'Get 3 replies', 'ได้คำตอบกลับ 3 คน')],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 3 DMs, each with a sample for them', 'ส่ง DM 3 คน แนบตัวอย่างงานที่ทำให้เขา'), NOTE_SHOW_WORK),
        pt(null, 'work', [1], 30,
          x('Set a trial price and a monthly package', 'ตั้งราคางานทดลอง และแพ็กรายเดือน'),
          x('A small paid trial makes it easy to say yes. The monthly package is where steady income comes from.',
            'งานทดลองราคาเล็กทำให้ตอบตกลงง่าย ส่วนแพ็กรายเดือนคือที่มาของรายได้ที่สม่ำเสมอ')),
        pt(null, 'client', [3], 30,
          x('Post your portfolio in 2 online communities', 'โพสต์พอร์ตในกลุ่มออนไลน์ 2 กลุ่ม'),
          x('Pick groups where people hire for your skill. Follow each group’s rules.',
            'เลือกกลุ่มที่มีคนหาจ้างงานแบบที่คุณทำ และทำตามกฎของแต่ละกลุ่ม')),
        followUp(1, [5]),
      ],
    },
    {
      title: x('Land your first paying client', 'ลูกค้าคนแรกที่จ่ายเงิน'),
      days: 14,
      moneyShare: 0.001,
      goals: [goal(1, 'Land 1 paying client', 'ได้ลูกค้าที่จ่ายเงิน 1 ราย'), goal(10, 'Follow up with 10 prospects', 'ติดตามลูกค้า 10 ราย')],
      tasks: [
        followUp(1, WEEKDAYS),
        pt(0, 'client', [2, 4], 30,
          x('Offer a paid trial to anyone interested', 'เสนองานทดลองแบบเสียเงินให้คนที่สนใจ'),
          x('Keep the first job small and fast, then close it as paid work.',
            'ทำงานแรกให้เล็กและเร็ว แล้วปิดเป็นงานที่ได้เงิน')),
        pt(null, 'life', [6], 30,
          x('Plan how to keep this project going', 'วางแผนให้โปรเจกต์นี้ไปต่อได้'),
          x('Write the two things most likely to stall you this month and one rule that handles each.',
            'เขียน 2 อย่างที่อาจทำให้หยุดกลางทางในเดือนนี้ และกฎ 1 ข้อที่รับมือแต่ละอย่าง')),
        pt(null, 'life', [0], 30,
          x('Open a separate savings account', 'เปิดบัญชีเงินเก็บแยก'),
          x('Keep savings away from spending money so your progress is easy to see.',
            'แยกเงินเก็บออกจากเงินใช้ จะได้เห็นความคืบหน้าชัดเจน')),
      ],
    },
    {
      title: x('Deliver fast and collect reviews', 'ส่งงานไว + เก็บรีวิว'),
      days: 14,
      moneyShare: 0.002,
      goals: [goal(3, 'Deliver 3 jobs within 48 hours', 'ส่งงาน 3 ชิ้นภายใน 48 ชั่วโมง'), goal(2, 'Collect 2 reviews', 'ได้รีวิว 2 อัน')],
      tasks: [
        pt(0, 'deep', WEEKDAYS, 60,
          x('Do client work in one focused block', 'ทำงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Deliver every job within 48 hours. Fast delivery is the easiest way to stand out.',
            'ส่งงานทุกชิ้นภายใน 48 ชั่วโมง การส่งงานไวคือวิธีที่ง่ายที่สุดที่จะโดดเด่น')),
        askReview(1),
        pt(null, 'client', [3], 30,
          x('Offer the monthly package to paying clients', 'เสนอแพ็กรายเดือนให้ลูกค้าที่จ่ายเงินแล้ว'),
          x('People who already paid are the easiest to keep. Offer it right after a good delivery.',
            'คนที่เคยจ่ายแล้วคือคนที่รักษาไว้ง่ายที่สุด เสนอทันทีหลังส่งงานที่ดี')),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs to new prospects', 'ส่ง DM หาลูกค้าใหม่ 3 คน'), NOTE_SHOW_WORK),
      ],
    },
    {
      title: x('Talk to 10 customers about their problems', 'คุยกับลูกค้า 10 รายเรื่องปัญหาของเขา'),
      days: 14,
      moneyShare: 0.003,
      goals: [goal(10, 'Talk to 10 potential customers', 'คุยกับลูกค้าที่เป็นไปได้ 10 ราย'), goal(3, 'Find 3 repeated problems', 'เจอปัญหาที่ได้ยินซ้ำ 3 เรื่อง')],
      tasks: [
        pt(null, 'work', [1], 30,
          x('Pick one group of customers to focus on', 'เลือกกลุ่มลูกค้า 1 กลุ่มที่จะโฟกัส'),
          x('For example small shops that take bookings by chat, or creators with long videos.',
            'เช่น ร้านเล็กๆ ที่รับนัดผ่านแชต หรือครีเอเตอร์ที่มีคลิปยาว')),
        pt(0, 'client', WEEKDAYS, 30, x('Talk to one customer: ask, do not sell', 'คุยกับลูกค้า 1 ราย: ถาม ห้ามขาย'), NOTE_INTERVIEW),
        pt(1, 'deep', [5], 60,
          x('Sort your notes into repeated problems', 'จัดกลุ่มโน้ตตามปัญหาที่ได้ยินซ้ำ'),
          x('Count how often you heard each problem. Three or more times is worth solving.',
            'นับว่าได้ยินแต่ละปัญหากี่ครั้ง ตั้งแต่ 3 ครั้งขึ้นไปคือปัญหาที่ควรแก้')),
      ],
    },
    {
      title: x('Design and price your offer', 'ออกแบบ offer และตั้งราคา'),
      days: 14,
      moneyShare: 0.004,
      goals: [goal(1, 'Write a one-page offer', 'เขียน offer 1 หน้า'), goal(10, 'Send the offer to 10 people', 'ส่ง offer ให้ 10 คน')],
      tasks: [
        pt(0, 'deep', [1, 2], 60,
          x('Write a one-page offer', 'เขียน offer 1 หน้า'),
          x('Problem · outcome · price · delivery time. Use the customer’s own words.',
            'ปัญหา · สิ่งที่ลูกค้าจะได้ · ราคา · เวลาส่งมอบ ใช้คำพูดของลูกค้าเอง')),
        pt(null, 'work', [3], 30,
          x('Set a pilot price for your first 2 clients', 'ตั้งราคานำร่องสำหรับลูกค้า 2 รายแรก'),
          x('A lower price in return for a review and a case study. Say clearly that it is a pilot price.',
            'ราคาต่ำกว่าปกติ แลกกับรีวิวและ case study บอกให้ชัดว่าเป็นราคานำร่อง')),
        pt(1, 'client', WEEKDAYS, 30, x('Send the offer to 1 person you talked to', 'ส่ง offer ให้คนที่เคยคุยด้วย 1 คน'), NOTE_SHOW_WORK),
      ],
    },
    {
      title: x('Build a base of paying clients', 'สร้างฐานลูกค้าที่จ่ายเงิน'),
      days: 30,
      moneyShare: 0.01,
      goals: [goal(3, 'Have 3 paying clients', 'มีลูกค้าที่จ่ายเงิน 3 ราย'), goal(1, 'Write 1 before/after case study', 'เขียน case study ก่อน/หลัง 1 ชิ้น')],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 5 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 5 คน'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 90,
          x('Do client work in one focused block', 'ทำงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Take a 50% deposit before starting new work.', 'ขอมัดจำ 50% ก่อนเริ่มงานใหม่ทุกครั้ง')),
        pt(1, 'work', [6], 60,
          x('Write a before/after case study', 'เขียน case study ก่อน/หลัง'),
          x('What changed for the client, in numbers if you can: time saved, sales, replies.',
            'ลูกค้าดีขึ้นยังไง ใส่ตัวเลขถ้าทำได้: ประหยัดเวลา ยอดขาย หรือจำนวนคนตอบกลับ')),
        saveIncome(),
      ],
    },
    {
      title: x('Build recurring income', 'สร้างรายได้ประจำ'),
      days: 60,
      moneyShare: 0.03,
      goals: [goal(2, 'Sign 2 monthly clients', 'ได้ลูกค้ารายเดือน 2 ราย'), goal(5, 'Ask 5 clients for a referral', 'ขอให้ลูกค้า 5 รายแนะนำคนอื่นต่อ')],
      tasks: [
        pt(0, 'client', [2], 30,
          x('Invite a client to your monthly package', 'ชวนลูกค้าเข้าแพ็กรายเดือน'),
          x('Show what they get each month and what it saves them.', 'บอกให้ชัดว่าแต่ละเดือนจะได้อะไร และช่วยเขาประหยัดอะไร')),
        pt(1, 'client', [4], 30,
          x('Ask a happy client for a referral', 'ขอให้ลูกค้าที่พอใจแนะนำคนอื่นต่อ'),
          x('Ask for one name of someone with the same problem.', 'ขอชื่อคน 1 คนที่มีปัญหาแบบเดียวกัน')),
        pt(null, 'client', [1, 3, 5], 30, x('Send the offer to 2 new people', 'ส่ง offer ให้คนใหม่ 2 คน'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Do client work in one focused block', 'ทำงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Phone away, one task at a time.', 'วางมือถือไว้ไกลๆ ทำทีละงาน')),
        saveIncome(),
      ],
    },
    {
      title: x('Review 90 days and double down', 'รีวิว 90 วัน แล้วเลือกทางหลัก'),
      days: 14,
      moneyShare: 0.01,
      goals: [goal(1, 'Check your numbers', 'ดูตัวเลขของตัวเอง'), goal(1, 'Pick your main work', 'เลือกงานหลัก')],
      tasks: [
        ...reviewQuarter(0, 1),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 3 คน'), NOTE_SHOW_WORK),
      ],
    },
    {
      title: x('Grow toward your goal', 'โตต่อไปจนถึงเป้า'),
      days: 365,
      moneyShare: 0.94,
      goals: [
        goal(10, 'Reach 10 monthly clients', 'มีลูกค้ารายเดือน 10 ราย'),
        goal(2, 'Raise your prices 2 times', 'ขึ้นราคา 2 ครั้ง'),
        goal(1, 'Build 1 reusable template or process', 'ทำ template หรือขั้นตอนที่ใช้ซ้ำได้ 1 อย่าง'),
      ],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 5 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 5 คน'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Do client work in one focused block', 'ทำงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Spend most of your time on the work with the best baht per hour.', 'ใช้เวลาส่วนใหญ่กับงานที่ได้บาทต่อชั่วโมงสูงที่สุด')),
        pt(2, 'work', [6], 90,
          x('Improve one reusable template or process', 'ปรับ template หรือขั้นตอนที่ใช้ซ้ำ 1 อย่าง'),
          x('Anything you do for every client can be made faster once.', 'งานไหนที่ทำให้ลูกค้าทุกราย ทำให้เร็วขึ้นครั้งเดียวได้ผลทุกครั้ง')),
        pt(1, 'work', [0], 30,
          x('Review prices; raise them if you are fully booked', 'ทบทวนราคา ถ้างานเต็มให้ขึ้นราคา'),
          x('Being fully booked for a month is the signal to raise prices for new clients.', 'งานเต็มติดกัน 1 เดือนคือสัญญาณให้ขึ้นราคาสำหรับลูกค้าใหม่')),
        saveIncome(),
      ],
    },
  ],
  guardrails: GUARDRAILS,
  routines: ROUTINES,
};

const DEV_SERVICES: Playbook = {
  id: 'dev_services',
  version: 1,
  skills: ['coding'],
  title: x('Build systems for small businesses', 'ทำระบบให้ธุรกิจเล็กๆ'),
  principles: [
    x('No code before someone says they will pay', 'ห้ามเขียนโค้ดก่อนมีคนบอกว่าจะจ่าย'),
    x('Talk to 10 business owners before you build', 'คุยกับเจ้าของธุรกิจ 10 รายก่อนเริ่มสร้าง'),
    x('One demo: max 7 days and 3 features', 'หนึ่ง demo ไม่เกิน 7 วัน และไม่เกิน 3 ฟีเจอร์'),
    x('Build only what a client asked for', 'ทำเฉพาะฟีเจอร์ที่ลูกค้าขอ'),
    x('Take a 50% deposit and a written scope', 'ขอมัดจำ 50% และขอบเขตงานที่เขียนชัด'),
    x('Turn projects into monthly maintenance', 'เปลี่ยนงานโปรเจกต์ให้เป็นค่าดูแลรายเดือน'),
    x('Reach out to someone every day', 'ทักลูกค้าทุกวัน'),
  ],
  periods: [
    {
      title: x('Pick a niche and set up', 'เลือกกลุ่มลูกค้า + ตั้งระบบ'),
      days: 7,
      moneyShare: 0,
      goals: [goal(30, 'List 30 businesses in one niche', 'ลิสต์ธุรกิจในกลุ่มเดียวกัน 30 ราย'), goal(2, 'Polish 2 portfolio projects', 'เกลาโปรเจกต์ในพอร์ต 2 ชิ้น')],
      tasks: [
        setLimits(),
        pt(null, 'work', [2], 30,
          x('Pick one niche of businesses with a clear pain', 'เลือกธุรกิจ 1 กลุ่มที่มีปัญหาชัด'),
          x('For example service shops that take bookings by chat: clinics, salons, gyms, tutors.',
            'เช่น ร้านบริการที่รับนัดผ่านแชต: คลินิก ร้านเสริมสวย ฟิตเนส ติวเตอร์')),
        listProspects(0, 'Add 6 businesses in your niche to your list', 'เพิ่มธุรกิจในกลุ่มที่เลือกลงลิสต์ 6 ราย'),
        pt(1, 'deep', [1, 3, 5], 60,
          x('Polish a past project for your portfolio', 'เกลาโปรเจกต์เก่าให้พร้อมใส่พอร์ต'),
          x('Add a short write-up and screenshots. A working link beats a long description.',
            'ใส่คำอธิบายสั้นๆ และภาพหน้าจอ ลิงก์ที่ใช้ได้จริงดีกว่าคำอธิบายยาวๆ')),
      ],
    },
    {
      title: x('Talk to 10 business owners', 'คุยกับเจ้าของธุรกิจ 10 ราย'),
      days: 14,
      moneyShare: 0,
      goals: [goal(10, 'Talk to 10 owners', 'คุยกับเจ้าของธุรกิจ 10 ราย'), goal(3, 'Find 3 repeated problems', 'เจอปัญหาที่ได้ยินซ้ำ 3 เรื่อง')],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Talk to one owner: ask, do not sell', 'คุยกับเจ้าของร้าน 1 ราย: ถาม ห้ามขาย'), NOTE_INTERVIEW),
        pt(1, 'deep', [5], 60,
          x('Sort your notes into repeated problems', 'จัดกลุ่มโน้ตตามปัญหาที่ได้ยินซ้ำ'),
          x('Pick a problem you heard 3 or more times.', 'เลือกปัญหาที่ได้ยินซ้ำตั้งแต่ 3 ครั้งขึ้นไป')),
        pt(null, 'work', [3], 30,
          x('Apply to 2 paid freelance or part-time roles', 'สมัครงานฟรีแลนซ์หรือพาร์ตไทม์ที่มีค่าตอบแทน 2 ที่'),
          x('A backup income path while the business grows.', 'เป็นทางรายได้สำรองระหว่างที่ธุรกิจยังโต')),
      ],
    },
    {
      title: x('Design a one-page offer', 'ออกแบบ offer 1 หน้า'),
      days: 7,
      moneyShare: 0,
      goals: [goal(1, 'Write a one-page offer', 'เขียน offer 1 หน้า'), goal(5, 'Get feedback from 5 owners', 'ได้ความเห็นจากเจ้าของร้าน 5 ราย')],
      tasks: [
        pt(0, 'deep', [1, 2], 60,
          x('Write the offer: problem, result, price, timeline', 'เขียน offer: ปัญหา ผลลัพธ์ ราคา เวลาส่งมอบ'),
          x('Add a pilot price for the first 2 clients plus a small monthly maintenance fee.',
            'ใส่ราคานำร่องสำหรับ 2 รายแรก บวกค่าดูแลรายเดือนเล็กๆ')),
        pt(1, 'client', WEEKDAYS, 30,
          x('Show the offer to an owner and ask for feedback', 'ให้เจ้าของร้านดู offer และขอความเห็น'),
          x('Ask: "Would this be worth paying for? What is missing?"', 'ถามว่า "แบบนี้คุ้มที่จะจ่ายไหม ยังขาดอะไร"')),
      ],
    },
    {
      title: x('Ship a demo in 7 days', 'ทำ demo ให้เสร็จใน 7 วัน'),
      days: 7,
      moneyShare: 0,
      goals: [goal(3, 'Build 3 demo features', 'ทำฟีเจอร์ใน demo 3 อย่าง'), goal(1, 'Record a 90-second demo video', 'อัดวิดีโอ demo ยาว 90 วินาที')],
      tasks: [
        pt(0, 'deep', WEEKDAYS, 120,
          x('Build one demo feature', 'ทำฟีเจอร์ demo 1 อย่าง'),
          x('Only 3 features, e.g. booking · chat notifications · admin page. Park every other idea in a list.',
            'แค่ 3 ฟีเจอร์ เช่น จองคิว · แจ้งเตือนผ่านแชต · หน้าแอดมิน ไอเดียอื่นจดใส่ลิสต์ไว้ก่อน')),
        pt(0, 'deep', [6], 60,
          x('Deploy the demo and test it on a phone', 'deploy demo และลองใช้บนมือถือ'),
          x('Owners will open it on their phones. Make sure it works there.', 'เจ้าของร้านจะเปิดดูบนมือถือ ต้องใช้งานได้บนมือถือ')),
        pt(1, 'work', [0], 60,
          x('Record a 90-second demo video', 'อัดวิดีโอ demo ยาว 90 วินาที'),
          x('Show the problem, then the fix, in the owner’s own words.', 'เล่าปัญหาก่อน แล้วค่อยโชว์วิธีแก้ ใช้คำพูดของเจ้าของร้านเอง')),
      ],
    },
    {
      title: x('Sell your first project', 'ขายงานชิ้นแรก'),
      days: 14,
      moneyShare: 0.005,
      goals: [
        goal(10, 'Send the demo to 10 owners', 'ส่ง demo ให้เจ้าของร้าน 10 ราย'),
        goal(3, 'Book 3 meetings', 'นัดคุย 3 ราย'),
        goal(1, 'Get 1 deposit', 'ได้มัดจำ 1 ราย'),
      ],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30,
          x('Send the demo to 1 owner with a short note', 'ส่ง demo ให้เจ้าของร้าน 1 ราย พร้อมข้อความสั้นๆ'),
          x('Start with the owners you already talked to.', 'เริ่มจากร้านที่เคยคุยด้วยแล้ว')),
        pt(1, 'client', WEEKDAYS, 30,
          x('Follow up and book a meeting', 'ติดตามและนัดคุย'),
          x('Face to face or a video call. Bring the demo on your phone.', 'เจอตัวหรือวิดีโอคอลก็ได้ เปิด demo บนมือถือให้ดู')),
        pt(2, 'client', [2, 4], 30, x('Ask for a 50% deposit before you start', 'ขอมัดจำ 50% ก่อนเริ่มงาน'), NOTE_DEPOSIT),
      ],
    },
    {
      title: x('Deliver and write a case study', 'ส่งมอบงาน + เขียน case study'),
      days: 30,
      moneyShare: 0.01,
      goals: [
        goal(1, 'Deliver the first project', 'ส่งมอบงานแรก'),
        goal(1, 'Write 1 before/after case study', 'เขียน case study ก่อน/หลัง 1 ชิ้น'),
        goal(1, 'Get 1 referral', 'ได้ลูกค้าแนะนำต่อ 1 ราย'),
      ],
      tasks: [
        pt(0, 'client', [1], 30,
          x('Confirm the scope as a written list', 'ให้ลูกค้ายืนยันขอบเขตงานที่เขียนเป็นข้อๆ'),
          x('Anything outside the list is a new quote.', 'อะไรที่อยู่นอกลิสต์ถือเป็นงานใหม่ ต้องเสนอราคาใหม่')),
        pt(0, 'deep', WEEKDAYS, 120,
          x('Build the project in one focused block', 'ทำโปรเจกต์ 1 บล็อกแบบโฟกัส'),
          x('Ship small pieces and show progress every week.', 'ส่งงานทีละส่วน และอัปเดตความคืบหน้าทุกสัปดาห์')),
        pt(0, 'client', [5], 60,
          x('Train the client to use the system', 'สอนลูกค้าใช้ระบบ'),
          x('Leave a one-page guide so they do not need to call you for basics.', 'ทิ้งคู่มือ 1 หน้าไว้ ลูกค้าจะได้ไม่ต้องโทรถามเรื่องพื้นฐาน')),
        pt(1, 'work', [6], 60,
          x('Write a case study: hours saved per week', 'เขียน case study: ประหยัดเวลากี่ชั่วโมงต่อสัปดาห์'),
          x('Before and after, with numbers the owner agrees with.', 'ก่อนและหลัง พร้อมตัวเลขที่เจ้าของร้านเห็นด้วย')),
        pt(2, 'client', [4], 30,
          x('Ask the client to refer another business', 'ขอให้ลูกค้าแนะนำร้านอื่นต่อ'),
          x('Ask for one name of a business with the same problem.', 'ขอชื่อร้าน 1 ร้านที่มีปัญหาแบบเดียวกัน')),
      ],
    },
    {
      title: x('Build monthly maintenance income', 'สร้างรายได้ค่าดูแลรายเดือน'),
      days: 60,
      moneyShare: 0.03,
      goals: [goal(3, 'Sign 3 maintenance clients', 'ได้ลูกค้าดูแลรายเดือน 3 ราย'), goal(20, 'Send the offer to 20 more businesses', 'ส่ง offer ให้ธุรกิจอีก 20 ราย')],
      tasks: [
        pt(0, 'client', [2], 30,
          x('Invite a client to monthly maintenance', 'ชวนลูกค้าเข้าแพ็กดูแลรายเดือน'),
          x('Updates, fixes and small changes for a fixed monthly fee.', 'อัปเดต แก้บั๊ก และปรับเล็กๆ น้อยๆ ในราคาคงที่ต่อเดือน')),
        pt(1, 'client', [1, 3, 5], 30, x('Send the offer to 2 new businesses', 'ส่ง offer ให้ธุรกิจใหม่ 2 ราย'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Build client projects in one focused block', 'ทำงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Phone away, one task at a time.', 'วางมือถือไว้ไกลๆ ทำทีละงาน')),
        pt(null, 'deep', [6], 90,
          x('Turn repeated code into a reusable template', 'เปลี่ยนโค้ดที่เขียนซ้ำให้เป็น template'),
          x('The second project in the same niche should take half the time.', 'โปรเจกต์ที่ 2 ในกลุ่มเดียวกันควรใช้เวลาแค่ครึ่งเดียว')),
        saveIncome(),
      ],
    },
    {
      title: x('Review 90 days and double down', 'รีวิว 90 วัน แล้วเลือกทางหลัก'),
      days: 14,
      moneyShare: 0.01,
      goals: [goal(1, 'Check your numbers', 'ดูตัวเลขของตัวเอง'), goal(1, 'Pick your main work', 'เลือกงานหลัก')],
      tasks: [
        ...reviewQuarter(0, 1),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 3 คน'), NOTE_SHOW_WORK),
      ],
    },
    {
      title: x('Raise prices and grow toward your goal', 'ขึ้นราคา และโตต่อจนถึงเป้า'),
      days: 365,
      moneyShare: 0.945,
      goals: [
        goal(10, 'Reach 10 maintenance clients', 'มีลูกค้าดูแลรายเดือน 10 ราย'),
        goal(2, 'Raise your project price 2 times', 'ขึ้นราคางานโปรเจกต์ 2 ครั้ง'),
        goal(1, 'Package 1 reusable system', 'ทำระบบสำเร็จรูปที่ขายซ้ำได้ 1 ชุด'),
      ],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 5 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 5 คน'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Build client projects in one focused block', 'ทำงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Phone away, one task at a time.', 'วางมือถือไว้ไกลๆ ทำทีละงาน')),
        pt(2, 'deep', [6], 90,
          x('Improve your reusable system', 'ปรับระบบสำเร็จรูปให้ดีขึ้น'),
          x('Each improvement makes the next sale faster to deliver.', 'ทุกครั้งที่ปรับ งานขายครั้งต่อไปจะส่งมอบได้เร็วขึ้น')),
        pt(1, 'work', [0], 30,
          x('Review prices; raise them if you are fully booked', 'ทบทวนราคา ถ้างานเต็มให้ขึ้นราคา'),
          x('Being fully booked for a month is the signal to raise prices for new clients.', 'งานเต็มติดกัน 1 เดือนคือสัญญาณให้ขึ้นราคาสำหรับลูกค้าใหม่')),
        saveIncome(),
      ],
    },
  ],
  guardrails: GUARDRAILS,
  routines: ROUTINES,
};

const AI_SERVICES: Playbook = {
  id: 'ai_services',
  version: 1,
  skills: ['ai'],
  title: x('AI-powered services', 'บริการที่ใช้ AI ช่วยธุรกิจ'),
  principles: [
    x('Sell outcomes, not AI', 'ขายผลลัพธ์ ไม่ได้ขาย AI'),
    x('Find a task that eats hours every week', 'หางานที่กินเวลาลูกค้าหลายชั่วโมงทุกสัปดาห์'),
    x('Show a working sample made for them', 'โชว์ตัวอย่างที่ใช้ได้จริง ทำมาเพื่อเขาโดยเฉพาะ'),
    x('Start small: one task fixed in one week', 'เริ่มเล็กๆ: แก้งาน 1 อย่างให้เสร็จใน 1 สัปดาห์'),
    x('Check every AI output before you deliver', 'ตรวจทุกผลลัพธ์จาก AI ก่อนส่งงาน'),
    x('Never share client data without permission', 'ห้ามใส่ข้อมูลลูกค้าลงเครื่องมือใดๆ โดยไม่ได้รับอนุญาต'),
    x('Charge for setup plus monthly support', 'คิดค่าติดตั้ง บวกค่าดูแลรายเดือน'),
  ],
  periods: [
    {
      title: x('Master one use case and list prospects', 'เก่งให้ได้ 1 งาน + ลิสต์ลูกค้า'),
      days: 7,
      moneyShare: 0,
      goals: [goal(3, 'Build 3 sample workflows', 'ทำตัวอย่าง workflow 3 ชิ้น'), goal(30, 'List 30 businesses that could use them', 'ลิสต์ธุรกิจที่น่าจะใช้ได้ 30 ราย')],
      tasks: [
        setLimits(),
        pt(null, 'work', [2], 30,
          x('List 10 tasks that eat time in small businesses', 'ลิสต์ 10 งานที่กินเวลาของธุรกิจเล็กๆ'),
          x('E.g. answering the same questions, writing product posts, sorting orders, making reports.',
            'เช่น ตอบคำถามเดิมๆ เขียนโพสต์สินค้า จัดออร์เดอร์ ทำรายงาน')),
        pt(0, 'deep', [1, 3, 5], 60,
          x('Build one sample workflow end to end', 'ทำตัวอย่าง workflow 1 ชิ้นให้จบ'),
          x('Pick one task from your list and show the before and after.', 'เลือกงาน 1 อย่างจากลิสต์ แล้วโชว์ให้เห็นก่อนและหลัง')),
        listProspects(1, 'Add 6 businesses to your list', 'เพิ่มธุรกิจลงลิสต์ 6 ราย'),
      ],
    },
    {
      title: x('Reach out with tailored samples', 'ทักลูกค้าพร้อมตัวอย่างที่ทำให้เขา'),
      days: 14,
      moneyShare: 0,
      goals: [goal(30, 'Send 30 DMs with a tailored sample', 'ส่ง DM พร้อมตัวอย่างงาน 30 คน'), goal(3, 'Book 3 calls', 'นัดคุย 3 ราย')],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 3 DMs, each with a sample for them', 'ส่ง DM 3 คน แนบตัวอย่างงานที่ทำให้เขา'), NOTE_SHOW_WORK),
        pt(null, 'work', [1], 30,
          x('Set a price: setup fee plus monthly support', 'ตั้งราคา: ค่าติดตั้ง + ค่าดูแลรายเดือน'),
          x('Price by hours saved, not by hours you work.', 'ตั้งราคาตามเวลาที่ลูกค้าประหยัดได้ ไม่ใช่ตามชั่วโมงที่คุณทำ')),
        pt(1, 'client', [2, 4], 30,
          x('Follow up and offer a 15-minute call', 'ติดตามและชวนคุย 15 นาที'),
          x('Keep the call about their week, not about AI.', 'ให้คุยเรื่องงานในสัปดาห์ของเขา ไม่ใช่เรื่อง AI')),
      ],
    },
    {
      title: x('Land your first paid setup', 'ได้งานติดตั้งที่จ่ายเงินชิ้นแรก'),
      days: 14,
      moneyShare: 0.002,
      goals: [goal(5, 'Hold 5 discovery calls', 'คุยหาปัญหากับลูกค้า 5 ราย'), goal(1, 'Land 1 paying client', 'ได้ลูกค้าที่จ่ายเงิน 1 ราย')],
      tasks: [
        pt(0, 'client', [1, 3, 5], 30, x('Hold one discovery call', 'คุยหาปัญหากับลูกค้า 1 ราย'), NOTE_INTERVIEW),
        pt(1, 'deep', [2, 4], 60,
          x('Write a one-page proposal for one task', 'เขียนข้อเสนอ 1 หน้าสำหรับงาน 1 อย่าง'),
          x('Problem · what you will set up · hours saved · price · timeline.', 'ปัญหา · สิ่งที่จะทำให้ · ประหยัดเวลาได้กี่ชั่วโมง · ราคา · เวลาส่งมอบ')),
        followUp(null, WEEKDAYS),
      ],
    },
    {
      title: x('Deliver and measure hours saved', 'ส่งมอบงาน + วัดเวลาที่ประหยัดได้'),
      days: 30,
      moneyShare: 0.008,
      goals: [
        goal(2, 'Deliver 2 setups', 'ส่งมอบงานติดตั้ง 2 ชิ้น'),
        goal(1, 'Write 1 case study with hours saved', 'เขียน case study ที่บอกเวลาที่ประหยัดได้ 1 ชิ้น'),
        goal(2, 'Collect 2 reviews', 'ได้รีวิว 2 อัน'),
      ],
      tasks: [
        pt(0, 'deep', WEEKDAYS, 90,
          x('Build and test the client’s setup', 'ทำและทดสอบงานของลูกค้า'),
          x('Test with real examples from the client and check every output by hand before delivery.',
            'ทดสอบด้วยตัวอย่างจริงของลูกค้า และตรวจผลลัพธ์ทุกชิ้นด้วยตัวเองก่อนส่ง')),
        pt(1, 'work', [6], 60,
          x('Write a case study: hours saved per week', 'เขียน case study: ประหยัดเวลากี่ชั่วโมงต่อสัปดาห์'),
          x('Before and after, with numbers the client agrees with.', 'ก่อนและหลัง พร้อมตัวเลขที่ลูกค้าเห็นด้วย')),
        askReview(2),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs to new prospects', 'ส่ง DM หาลูกค้าใหม่ 3 คน'), NOTE_SHOW_WORK),
      ],
    },
    {
      title: x('Turn setups into monthly support', 'เปลี่ยนงานติดตั้งเป็นรายได้รายเดือน'),
      days: 60,
      moneyShare: 0.03,
      goals: [goal(3, 'Sign 3 monthly support clients', 'ได้ลูกค้าดูแลรายเดือน 3 ราย'), goal(20, 'Send 20 new offers', 'ส่ง offer ใหม่ 20 ราย')],
      tasks: [
        pt(0, 'client', [2], 30,
          x('Invite a client to monthly support', 'ชวนลูกค้าเข้าแพ็กดูแลรายเดือน'),
          x('Tools change often. Offer to keep their setup working and improving.', 'เครื่องมือเปลี่ยนบ่อย เสนอดูแลให้ระบบใช้ได้และดีขึ้นเรื่อยๆ')),
        pt(1, 'client', [1, 3, 5], 30, x('Send the offer to 2 new businesses', 'ส่ง offer ให้ธุรกิจใหม่ 2 ราย'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Do client work in one focused block', 'ทำงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Phone away, one task at a time.', 'วางมือถือไว้ไกลๆ ทำทีละงาน')),
        saveIncome(),
      ],
    },
    {
      title: x('Package your best service', 'แพ็กบริการที่ดีที่สุดให้ขายง่าย'),
      days: 30,
      moneyShare: 0.02,
      goals: [goal(1, 'Package 1 fixed-price service', 'ทำบริการราคาตายตัว 1 แพ็ก'), goal(4, 'Test 4 new tools or methods', 'ลองเครื่องมือหรือวิธีใหม่ 4 อย่าง')],
      tasks: [
        pt(0, 'deep', [2, 4], 60,
          x('Write the fixed-price package page', 'เขียนหน้าแพ็กบริการราคาตายตัว'),
          x('What is included, what is not, price, delivery time, one case study.', 'มีอะไรบ้าง ไม่มีอะไร ราคา เวลาส่งมอบ และ case study 1 ชิ้น')),
        pt(1, 'study', [6], 60,
          x('Test one new tool on a real task', 'ลองเครื่องมือใหม่ 1 อย่างกับงานจริง'),
          x('Keep it only if it saves time on client work.', 'เก็บไว้ใช้ก็ต่อเมื่อช่วยประหยัดเวลางานลูกค้าได้จริง')),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 3 คน'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 90,
          x('Do client work in one focused block', 'ทำงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Phone away, one task at a time.', 'วางมือถือไว้ไกลๆ ทำทีละงาน')),
      ],
    },
    {
      title: x('Grow toward your goal', 'โตต่อไปจนถึงเป้า'),
      days: 365,
      moneyShare: 0.94,
      goals: [
        goal(10, 'Reach 10 monthly support clients', 'มีลูกค้าดูแลรายเดือน 10 ราย'),
        goal(2, 'Raise your prices 2 times', 'ขึ้นราคา 2 ครั้ง'),
        goal(4, 'Write 4 case studies', 'เขียน case study 4 ชิ้น'),
      ],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 5 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 5 คน'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Do client work in one focused block', 'ทำงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Spend most of your time on the work with the best baht per hour.', 'ใช้เวลาส่วนใหญ่กับงานที่ได้บาทต่อชั่วโมงสูงที่สุด')),
        pt(2, 'work', [6], 60,
          x('Write a case study from a recent client', 'เขียน case study จากลูกค้ารายล่าสุด'),
          x('Hours saved, before and after, in the client’s words.', 'เวลาที่ประหยัดได้ ก่อนและหลัง ด้วยคำพูดของลูกค้า')),
        pt(1, 'work', [0], 30,
          x('Review prices; raise them if you are fully booked', 'ทบทวนราคา ถ้างานเต็มให้ขึ้นราคา'),
          x('Being fully booked for a month is the signal to raise prices for new clients.', 'งานเต็มติดกัน 1 เดือนคือสัญญาณให้ขึ้นราคาสำหรับลูกค้าใหม่')),
        saveIncome(),
      ],
    },
  ],
  guardrails: GUARDRAILS,
  routines: ROUTINES,
};

const CONTENT: Playbook = {
  id: 'content',
  version: 1,
  skills: ['content', 'design'],
  title: x('Content and video editing', 'คอนเทนต์และตัดต่อวิดีโอ'),
  principles: [
    x('Edit for others before you build your own channel', 'รับตัดต่อให้คนอื่นก่อน แล้วค่อยสร้างช่องของตัวเอง'),
    x('Show work made from their own content', 'ส่งงานที่ทำจากคอนเทนต์ของเขาเองให้ดู'),
    x('Hook viewers in the first 3 seconds', 'ดึงคนดูให้ได้ใน 3 วินาทีแรก'),
    x('Deliver every job within 48 hours', 'ส่งงานทุกชิ้นภายใน 48 ชั่วโมง'),
    x('Sell monthly packages, not single clips', 'ขายแพ็กรายเดือน ไม่ใช่ขายทีละคลิป'),
    x('Raise prices once you have 3 reviews', 'มีรีวิวครบ 3 อันเมื่อไหร่ ขึ้นราคา'),
    x('Watch outreach and income, not views', 'ดูจำนวนการทักลูกค้าและรายได้ ไม่ต้องดูยอดวิว'),
  ],
  periods: [
    {
      title: x('Set up and make samples', 'ตั้งระบบ + ทำตัวอย่างงาน'),
      days: 7,
      moneyShare: 0,
      goals: [goal(3, 'Make 3 sample clips', 'ทำคลิปตัวอย่าง 3 คลิป'), goal(30, 'List 30 creators to work with', 'ลิสต์ครีเอเตอร์ที่อยากร่วมงาน 30 ช่อง')],
      tasks: [
        setLimits(),
        writeWhy(),
        listProspects(1, 'Add 6 creators with long videos but few clips', 'เพิ่มช่องที่มีคลิปยาวแต่คลิปสั้นน้อย 6 ช่อง'),
        pt(0, 'deep', [1, 3, 5], 90,
          x('Cut a sample clip with subtitles and a hook', 'ตัดคลิปตัวอย่าง ใส่ซับ และทำ hook'),
          x('Cut it from a long video on your list. Hook in the first 3 seconds.',
            'ตัดจากคลิปยาวของช่องในลิสต์ ทำ hook ให้ได้ใน 3 วินาทีแรก')),
      ],
    },
    {
      title: x('Reach out to 30 creators', 'ทักครีเอเตอร์ 30 ช่อง'),
      days: 14,
      moneyShare: 0,
      goals: [goal(30, 'Send 30 DMs with a clip from their content', 'ส่ง DM พร้อมคลิปจากคอนเทนต์ของเขา 30 คน'), goal(3, 'Get 3 replies', 'ได้คำตอบกลับ 3 คน')],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 3 DMs, each with a clip from their content', 'ส่ง DM 3 คน แนบคลิปที่ตัดจากคอนเทนต์ของเขา'), NOTE_SHOW_WORK),
        pt(null, 'work', [1], 30,
          x('Set prices: trial clip and monthly package', 'ตั้งราคา: คลิปทดลอง และแพ็กรายเดือน'),
          x('E.g. a low trial price for one clip, and a package of 8 clips a month.', 'เช่น คลิปทดลองราคาเล็ก และแพ็ก 8 คลิปต่อเดือน')),
        pt(null, 'client', [3], 30,
          x('Post your portfolio in 2 online communities', 'โพสต์พอร์ตในกลุ่มออนไลน์ 2 กลุ่ม'),
          x('Pick groups where creators look for editors. Follow each group’s rules.', 'เลือกกลุ่มที่ครีเอเตอร์หาคนตัดต่อ และทำตามกฎของแต่ละกลุ่ม')),
        followUp(1, [5]),
      ],
    },
    {
      title: x('Land your first paying client', 'ลูกค้าคนแรกที่จ่ายเงิน'),
      days: 14,
      moneyShare: 0.001,
      goals: [goal(1, 'Land 1 paying client', 'ได้ลูกค้าที่จ่ายเงิน 1 ราย'), goal(10, 'Follow up with 10 creators', 'ติดตามครีเอเตอร์ 10 ราย')],
      tasks: [
        followUp(1, WEEKDAYS),
        pt(0, 'client', [2, 4], 30,
          x('Offer a trial clip, then close it as paid work', 'เสนอคลิปทดลอง แล้วปิดเป็นงานที่ได้เงิน'),
          x('Keep the first job small and fast.', 'ทำงานแรกให้เล็กและเร็ว')),
        pt(null, 'deep', [1, 3, 5], 90,
          x('Make one more sample clip', 'ทำคลิปตัวอย่างเพิ่ม 1 คลิป'),
          x('A new sample for someone who has not replied yet.', 'ทำตัวอย่างใหม่ให้คนที่ยังไม่ตอบกลับ')),
      ],
    },
    {
      title: x('Deliver fast and collect reviews', 'ส่งงานไว + เก็บรีวิว'),
      days: 14,
      moneyShare: 0.002,
      goals: [goal(5, 'Deliver 5 clips within 48 hours', 'ส่งคลิป 5 คลิปภายใน 48 ชั่วโมง'), goal(3, 'Collect 3 reviews', 'ได้รีวิว 3 อัน')],
      tasks: [
        pt(0, 'deep', WEEKDAYS, 90,
          x('Edit and deliver one client clip', 'ตัดต่อและส่งคลิปลูกค้า 1 คลิป'),
          x('Deliver within 48 hours. Ask for feedback on the first one, then keep the style.',
            'ส่งภายใน 48 ชั่วโมง ขอความเห็นคลิปแรก แล้วใช้สไตล์นั้นต่อ')),
        askReview(1),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs to new creators', 'ส่ง DM หาครีเอเตอร์ใหม่ 3 คน'), NOTE_SHOW_WORK),
      ],
    },
    {
      title: x('Land monthly clients', 'ได้ลูกค้ารายเดือน'),
      days: 30,
      moneyShare: 0.007,
      goals: [goal(2, 'Sign 2 monthly package clients', 'ได้ลูกค้าแพ็กรายเดือน 2 ราย'), goal(1, 'Raise your price after 3 reviews', 'ขึ้นราคาเมื่อมีรีวิวครบ 3 อัน')],
      tasks: [
        pt(0, 'client', [2], 30,
          x('Offer the monthly package to paying clients', 'เสนอแพ็กรายเดือนให้ลูกค้าที่จ่ายเงินแล้ว'),
          x('Offer it right after a good delivery.', 'เสนอทันทีหลังส่งงานที่ลูกค้าพอใจ')),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Edit client clips in one focused block', 'ตัดต่องานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Phone away, one clip at a time.', 'วางมือถือไว้ไกลๆ ทำทีละคลิป')),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 3 คน'), NOTE_SHOW_WORK),
        pt(1, 'work', [0], 30,
          x('Review your prices against your reviews', 'ทบทวนราคาเทียบกับรีวิวที่มี'),
          x('With 3 good reviews, raise the price for new clients.', 'ถ้ามีรีวิวดีครบ 3 อัน ขึ้นราคาสำหรับลูกค้าใหม่')),
        saveIncome(),
      ],
    },
    {
      title: x('Start your own content', 'เริ่มทำคอนเทนต์ของตัวเอง'),
      days: 60,
      moneyShare: 0.02,
      goals: [goal(24, 'Post 24 clips of your own', 'โพสต์คลิปของตัวเอง 24 คลิป'), goal(5, 'Get 5 inbound leads', 'มีลูกค้าทักเข้ามาเอง 5 ราย')],
      tasks: [
        pt(0, 'work', [1, 3, 5], 60,
          x('Make one clip about your editing process', 'ทำคลิป 1 คลิปเล่าเบื้องหลังการตัดต่อ'),
          x('Show a before/after edit. Teach one small trick per clip.', 'โชว์ก่อน/หลังตัดต่อ สอนเทคนิคเล็กๆ คลิปละ 1 อย่าง')),
        pt(1, 'client', [2, 4], 30,
          x('Reply to every comment and DM', 'ตอบทุกคอมเมนต์และ DM'),
          x('Answer questions fully. Some people asking will become clients.', 'ตอบคำถามให้ครบ บางคนที่ถามจะกลายเป็นลูกค้า')),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Edit client clips in one focused block', 'ตัดต่องานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Client work comes before your own content.', 'งานลูกค้ามาก่อนคอนเทนต์ของตัวเอง')),
        saveIncome(),
      ],
    },
    {
      title: x('Review 90 days and double down', 'รีวิว 90 วัน แล้วเลือกทางหลัก'),
      days: 14,
      moneyShare: 0.01,
      goals: [goal(1, 'Check your numbers', 'ดูตัวเลขของตัวเอง'), goal(1, 'Pick your main work', 'เลือกงานหลัก')],
      tasks: [
        ...reviewQuarter(0, 1),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 3 คน'), NOTE_SHOW_WORK),
      ],
    },
    {
      title: x('Grow toward your goal', 'โตต่อไปจนถึงเป้า'),
      days: 365,
      moneyShare: 0.96,
      goals: [
        goal(10, 'Reach 10 monthly clients', 'มีลูกค้ารายเดือน 10 ราย'),
        goal(3, 'Write 3 editing templates or checklists', 'ทำ template หรือเช็กลิสต์การตัดต่อ 3 ชุด'),
        goal(2, 'Raise your prices 2 times', 'ขึ้นราคา 2 ครั้ง'),
      ],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 5 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 5 คน'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Edit client clips in one focused block', 'ตัดต่องานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Spend most of your time on the work with the best baht per hour.', 'ใช้เวลาส่วนใหญ่กับงานที่ได้บาทต่อชั่วโมงสูงที่สุด')),
        pt(1, 'work', [6], 90,
          x('Write one editing template or checklist', 'ทำ template หรือเช็กลิสต์การตัดต่อ 1 ชุด'),
          x('So a helper could edit in your style when you are fully booked.', 'เพื่อให้คนช่วยตัดต่อในสไตล์ของคุณได้ เมื่องานเต็ม')),
        pt(2, 'work', [0], 30,
          x('Review prices; raise them if you are fully booked', 'ทบทวนราคา ถ้างานเต็มให้ขึ้นราคา'),
          x('Being fully booked for a month is the signal to raise prices for new clients.', 'งานเต็มติดกัน 1 เดือนคือสัญญาณให้ขึ้นราคาสำหรับลูกค้าใหม่')),
        saveIncome(),
      ],
    },
  ],
  guardrails: GUARDRAILS,
  routines: ROUTINES,
};

const WRITING: Playbook = {
  id: 'writing',
  version: 1,
  skills: ['writing'],
  title: x('Writing for businesses', 'รับเขียนงานให้ธุรกิจ'),
  principles: [
    x('Write for businesses before you write for yourself', 'เขียนให้ธุรกิจก่อน แล้วค่อยเขียนให้ตัวเอง'),
    x('Show a rewrite of their own text', 'ส่งตัวอย่างที่เขียนใหม่จากข้อความของเขาเองให้ดู'),
    x('Sell results, not word counts', 'ขายผลลัพธ์ ไม่ได้ขายจำนวนคำ'),
    x('Read it out loud before you send', 'อ่านออกเสียงก่อนส่งงานทุกครั้ง'),
    x('Publish something every week', 'เผยแพร่งานเขียนของตัวเองทุกสัปดาห์'),
    x('Sell monthly retainers, not single pieces', 'ขายงานรายเดือน ไม่ใช่ขายทีละชิ้น'),
    x('Reach out to someone every day', 'ทักลูกค้าทุกวัน'),
  ],
  periods: [
    {
      title: x('Pick a niche and write samples', 'เลือกกลุ่มลูกค้า + เขียนตัวอย่างงาน'),
      days: 7,
      moneyShare: 0,
      goals: [goal(3, 'Write 3 samples in one niche', 'เขียนตัวอย่างงานในกลุ่มเดียว 3 ชิ้น'), goal(30, 'List 30 businesses or creators', 'ลิสต์ธุรกิจหรือครีเอเตอร์ 30 ราย')],
      tasks: [
        setLimits(),
        pt(null, 'work', [2], 30,
          x('Pick one niche and one type of writing', 'เลือกกลุ่มลูกค้า 1 กลุ่ม และงานเขียน 1 แบบ'),
          x('E.g. product descriptions for online shops, or posts for small clinics.', 'เช่น คำบรรยายสินค้าให้ร้านออนไลน์ หรือโพสต์ให้คลินิกเล็กๆ')),
        pt(0, 'deep', [1, 3, 5], 60,
          x('Rewrite one real page as a sample', 'เขียนหน้าจริง 1 หน้าใหม่เป็นตัวอย่าง'),
          x('Pick a business on your list and rewrite their page or post to be clearer.', 'เลือกธุรกิจในลิสต์ แล้วเขียนหน้าเว็บหรือโพสต์ของเขาใหม่ให้ชัดขึ้น')),
        listProspects(1, 'Add 6 businesses to your list', 'เพิ่มธุรกิจลงลิสต์ 6 ราย'),
      ],
    },
    {
      title: x('Reach out to 30 prospects', 'ทักลูกค้า 30 ราย'),
      days: 14,
      moneyShare: 0,
      goals: [goal(30, 'Send 30 DMs with a rewrite of their text', 'ส่ง DM พร้อมตัวอย่างที่เขียนใหม่ 30 คน'), goal(3, 'Get 3 replies', 'ได้คำตอบกลับ 3 คน')],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 3 DMs, each with a rewrite for them', 'ส่ง DM 3 คน แนบตัวอย่างที่เขียนใหม่ให้เขา'), NOTE_SHOW_WORK),
        pt(null, 'work', [1], 30,
          x('Set a trial price and a monthly retainer', 'ตั้งราคางานทดลอง และราคารายเดือน'),
          x('Price per piece for trials, a monthly retainer for regular work.', 'งานทดลองคิดราคาต่อชิ้น งานประจำคิดเป็นรายเดือน')),
        followUp(1, [5]),
      ],
    },
    {
      title: x('Land your first paying client', 'ลูกค้าคนแรกที่จ่ายเงิน'),
      days: 14,
      moneyShare: 0.001,
      goals: [goal(1, 'Land 1 paying client', 'ได้ลูกค้าที่จ่ายเงิน 1 ราย'), goal(10, 'Follow up with 10 prospects', 'ติดตามลูกค้า 10 ราย')],
      tasks: [
        followUp(1, WEEKDAYS),
        pt(0, 'client', [2, 4], 30,
          x('Offer a paid trial piece to anyone interested', 'เสนองานทดลองแบบเสียเงินให้คนที่สนใจ'),
          x('Keep the first job small and fast, then close it as paid work.', 'ทำงานแรกให้เล็กและเร็ว แล้วปิดเป็นงานที่ได้เงิน')),
        pt(null, 'deep', [1, 3], 60,
          x('Write one more sample', 'เขียนตัวอย่างงานเพิ่ม 1 ชิ้น'),
          x('For someone who has not replied yet.', 'เขียนให้คนที่ยังไม่ตอบกลับ')),
      ],
    },
    {
      title: x('Deliver and collect reviews', 'ส่งงาน + เก็บรีวิว'),
      days: 14,
      moneyShare: 0.002,
      goals: [goal(4, 'Deliver 4 pieces on time', 'ส่งงาน 4 ชิ้นตรงเวลา'), goal(3, 'Collect 3 reviews', 'ได้รีวิว 3 อัน')],
      tasks: [
        pt(0, 'deep', WEEKDAYS, 90,
          x('Write client work in one focused block', 'เขียนงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Draft, rest, then read it out loud and cut 20% before you send.', 'เขียนร่าง พักก่อน แล้วอ่านออกเสียงและตัดออก 20% ก่อนส่ง')),
        askReview(1),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs to new prospects', 'ส่ง DM หาลูกค้าใหม่ 3 คน'), NOTE_SHOW_WORK),
      ],
    },
    {
      title: x('Publish your own writing', 'เผยแพร่งานเขียนของตัวเอง'),
      days: 30,
      moneyShare: 0.005,
      goals: [goal(8, 'Publish 8 posts', 'โพสต์งานเขียน 8 ชิ้น'), goal(3, 'Get 3 inbound leads', 'มีลูกค้าทักเข้ามาเอง 3 ราย')],
      tasks: [
        pt(0, 'work', [2, 5], 60,
          x('Write and publish one post', 'เขียนและโพสต์ 1 ชิ้น'),
          x('Teach one thing your clients care about, using a before/after example.', 'สอน 1 เรื่องที่ลูกค้าสนใจ พร้อมตัวอย่างก่อน/หลัง')),
        pt(1, 'client', [3], 30,
          x('Reply to every comment and DM', 'ตอบทุกคอมเมนต์และ DM'),
          x('Some people asking questions will become clients.', 'บางคนที่ถามจะกลายเป็นลูกค้า')),
        pt(null, 'deep', WEEKDAYS, 90,
          x('Write client work in one focused block', 'เขียนงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Client work comes before your own posts.', 'งานลูกค้ามาก่อนงานเขียนของตัวเอง')),
        saveIncome(),
      ],
    },
    {
      title: x('Land monthly retainers', 'ได้ลูกค้ารายเดือน'),
      days: 60,
      moneyShare: 0.02,
      goals: [goal(2, 'Sign 2 monthly retainer clients', 'ได้ลูกค้ารายเดือน 2 ราย'), goal(20, 'Send 20 new offers', 'ส่ง offer ใหม่ 20 ราย')],
      tasks: [
        pt(0, 'client', [2], 30,
          x('Offer a monthly retainer to a paying client', 'เสนองานรายเดือนให้ลูกค้าที่จ่ายเงินแล้ว'),
          x('A set number of pieces each month for a fixed price.', 'จำนวนชิ้นที่แน่นอนต่อเดือน ในราคาคงที่')),
        pt(1, 'client', [1, 3, 5], 30, x('Send the offer to 2 new businesses', 'ส่ง offer ให้ธุรกิจใหม่ 2 ราย'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Write client work in one focused block', 'เขียนงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Phone away, one piece at a time.', 'วางมือถือไว้ไกลๆ ทำทีละชิ้น')),
        saveIncome(),
      ],
    },
    {
      title: x('Raise prices and specialise', 'ขึ้นราคา + เชี่ยวชาญเฉพาะทาง'),
      days: 90,
      moneyShare: 0.05,
      goals: [goal(2, 'Write 2 case studies with results', 'เขียน case study ที่มีผลลัพธ์ 2 ชิ้น'), goal(1, 'Raise your price once', 'ขึ้นราคา 1 ครั้ง')],
      tasks: [
        pt(0, 'work', [6], 60,
          x('Write a case study with the client’s results', 'เขียน case study พร้อมผลลัพธ์ของลูกค้า'),
          x('More replies, more sales or time saved. Ask the client for the numbers.', 'คนตอบมากขึ้น ขายได้มากขึ้น หรือประหยัดเวลา ขอตัวเลขจากลูกค้า')),
        pt(1, 'work', [0], 30,
          x('Review prices; raise them if you are fully booked', 'ทบทวนราคา ถ้างานเต็มให้ขึ้นราคา'),
          x('Being fully booked for a month is the signal to raise prices for new clients.', 'งานเต็มติดกัน 1 เดือนคือสัญญาณให้ขึ้นราคาสำหรับลูกค้าใหม่')),
        pt(null, 'client', WEEKDAYS, 30, x('Send 3 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 3 คน'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Write client work in one focused block', 'เขียนงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Phone away, one piece at a time.', 'วางมือถือไว้ไกลๆ ทำทีละชิ้น')),
      ],
    },
    {
      title: x('Grow toward your goal', 'โตต่อไปจนถึงเป้า'),
      days: 365,
      moneyShare: 0.92,
      goals: [
        goal(8, 'Reach 8 monthly retainer clients', 'มีลูกค้ารายเดือน 8 ราย'),
        goal(1, 'Package 1 fixed-price writing service', 'ทำบริการงานเขียนราคาตายตัว 1 แพ็ก'),
      ],
      tasks: [
        pt(0, 'client', WEEKDAYS, 30, x('Send 5 DMs or follow-ups', 'ส่ง DM หรือติดตามลูกค้า 5 คน'), NOTE_SHOW_WORK),
        pt(null, 'deep', WEEKDAYS, 120,
          x('Write client work in one focused block', 'เขียนงานลูกค้า 1 บล็อกแบบโฟกัส'),
          x('Spend most of your time on the work with the best baht per hour.', 'ใช้เวลาส่วนใหญ่กับงานที่ได้บาทต่อชั่วโมงสูงที่สุด')),
        pt(1, 'work', [6], 60,
          x('Improve your fixed-price package', 'ปรับแพ็กบริการราคาตายตัวให้ดีขึ้น'),
          x('Clear scope, clear price, one case study on the page.', 'ขอบเขตชัด ราคาชัด และมี case study 1 ชิ้นในหน้า')),
        pt(null, 'work', [2, 5], 60,
          x('Write and publish one post', 'เขียนและโพสต์ 1 ชิ้น'),
          x('Keep publishing every week so new clients find you.', 'โพสต์ต่อเนื่องทุกสัปดาห์ ลูกค้าใหม่จะได้หาคุณเจอ')),
        saveIncome(),
      ],
    },
  ],
  guardrails: GUARDRAILS,
  routines: ROUTINES,
};

// ---------------------------------------------------------------- lookup

/** In pick order: the first playbook whose skills overlap the user's wins */
export const PLAYBOOKS: Playbook[] = [DEV_SERVICES, AI_SERVICES, CONTENT, WRITING, SERVICE_FIRST];

/** First playbook in order whose skills overlap the user's skills, else service_first */
export function pickPlaybook(skills: Skill[]): Playbook {
  return PLAYBOOKS.find((p) => p.skills.some((s) => skills.includes(s))) ?? SERVICE_FIRST;
}

export function playbookById(id: string): Playbook | undefined {
  return PLAYBOOKS.find((p) => p.id === id);
}
