import { bangkokToday, profileFromSettings } from '../profile';

const ROW = {
  user_id: 'u1',
  display_name: 'Somchai',
  email: 'somchai@example.com',
  role: 'student',
  age_range: '18-24',
  wake_time: '06:30',
  bed_time: '00:30',
  work_blocks: [{ days: [1, 2, 3, 4, 5], start: '09:00', end: '17:00', kind: 'work' }],
  skills: ['coding', 'bogus'],
  bad_habits: ['dopamine', 'nope'],
  monthly_income: '15000',
  money_goal: '1000000',
  goal_date: '2029-01-24',
};

test('bangkokToday uses UTC+7', () => {
  expect(bangkokToday(new Date('2026-12-31T16:59:00Z'))).toBe('2026-12-31');
  expect(bangkokToday(new Date('2026-12-31T17:00:00Z'))).toBe('2027-01-01');
  expect(bangkokToday(new Date('2026-12-15T00:00:00Z'))).toBe('2026-12-15');
});

test('profileFromSettings never carries name or email', () => {
  const p = profileFromSettings(ROW, 8000, 'th')!;
  const text = JSON.stringify(p);
  expect(text).not.toContain('Somchai');
  expect(text).not.toContain('somchai@example.com');
  expect(Object.keys(p).sort()).toEqual(
    [
      'ageRange',
      'badHabits',
      'balance',
      'bed',
      'goalDate',
      'lang',
      'moneyGoal',
      'monthlyIncome',
      'role',
      'skills',
      'wake',
      'workBlocks',
    ].sort(),
  );
});

test('profileFromSettings maps the row and drops unknown skills and habits', () => {
  expect(profileFromSettings(ROW, 8000, 'th')).toEqual({
    lang: 'th',
    role: 'student',
    ageRange: '18-24',
    monthlyIncome: 15000,
    balance: 8000,
    moneyGoal: 1_000_000,
    goalDate: '2029-01-24',
    wake: '06:30',
    bed: '00:30',
    workBlocks: [{ days: [1, 2, 3, 4, 5], start: '09:00', end: '17:00', kind: 'work' }],
    skills: ['coding'],
    badHabits: ['dopamine'],
  });
});

test('profileFromSettings defaults wake 07:00, bed 23:00, goal 1,000,000', () => {
  const p = profileFromSettings(
    { goal_date: '2028-01-01', wake_time: null, bed_time: 'bad', money_goal: null, work_blocks: 'x' },
    null,
    'en',
  )!;
  expect(p.wake).toBe('07:00');
  expect(p.bed).toBe('23:00');
  expect(p.moneyGoal).toBe(1_000_000);
  expect(p.workBlocks).toEqual([]);
  expect(p.skills).toEqual([]);
  expect(p.badHabits).toEqual([]);
  expect(p.balance).toBeNull();
  expect(p.monthlyIncome).toBeNull();
  expect(p.role).toBeNull();
  expect(p.ageRange).toBeNull();
});

test('profileFromSettings drops malformed work blocks', () => {
  const p = profileFromSettings(
    {
      goal_date: '2028-01-01',
      work_blocks: [
        { days: [1], start: '09:00', end: '12:00', kind: 'study' },
        { days: [9], start: '09:00', end: '12:00', kind: 'work' },
        { days: [1], start: '9am', end: '12:00', kind: 'work' },
        { days: [1], start: '09:00', end: '12:00', kind: 'party' },
        null,
      ],
    },
    null,
    'en',
  )!;
  expect(p.workBlocks).toEqual([{ days: [1], start: '09:00', end: '12:00', kind: 'study' }]);
});

test('profileFromSettings returns null without a goal date (profile_incomplete)', () => {
  expect(profileFromSettings({ ...ROW, goal_date: null }, 0, 'en')).toBeNull();
  expect(profileFromSettings({ ...ROW, goal_date: 'soon' }, 0, 'en')).toBeNull();
  expect(profileFromSettings(null, 0, 'en')).toBeNull();
});
