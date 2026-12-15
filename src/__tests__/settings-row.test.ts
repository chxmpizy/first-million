import { describe, expect, it, jest } from '@jest/globals';

import { rowToSettings } from '@/lib/queries';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

describe('rowToSettings', () => {
  it('uses defaults for null', () => {
    const s = rowToSettings(null);
    expect(s.wake).toBe('07:00');
    expect(s.bed).toBe('23:00');
    expect(s.moneyGoal).toBe(1000000);
    expect(s.reviewDay).toBe(0);
    expect(s.skills).toEqual([]);
    expect(s.badHabits).toEqual([]);
    expect(s.workBlocks).toEqual([]);
    expect(s.displayName).toBe('');
    expect(s.role).toBeNull();
  });

  it('round-trips work blocks', () => {
    const blocks = [{ days: [1], start: '09:00', end: '17:00', kind: 'work' }];
    expect(rowToSettings({ work_blocks: blocks }).workBlocks).toEqual(blocks);
  });

  it('keeps onboarded and deadline working without the 0005 columns', () => {
    const s = rowToSettings({ onboarded: true, deadline: '2027-01-01' });
    expect(s.onboarded).toBe(true);
    expect(s.deadline).toBe('2027-01-01');
    expect(s.hasOnboardingColumns).toBe(true);
    expect(s.wake).toBe('07:00');
  });

  it('drops malformed work blocks and unknown skills/habits', () => {
    const s = rowToSettings({
      work_blocks: [
        { days: [1, 9], start: '09:00', end: '17:00', kind: 'work' },
        { days: [1], start: '9:00', end: '17:00', kind: 'work' },
        { days: [2], start: '09:00', end: '17:00', kind: 'nap' },
        'junk',
        { days: [2, 3], start: '18:00', end: '20:00', kind: 'study' },
      ],
      skills: ['ai', 'magic', 'coding'],
      bad_habits: ['lazy', 'nope'],
    });
    expect(s.workBlocks).toEqual([{ days: [2, 3], start: '18:00', end: '20:00', kind: 'study' }]);
    expect(s.skills).toEqual(['ai', 'coding']);
    expect(s.badHabits).toEqual(['lazy']);
  });

  it('coerces numeric strings and rejects junk', () => {
    const s = rowToSettings({ money_goal: '2500000', monthly_income: '15000.50', review_day: 9, role: 'wizard' });
    expect(s.moneyGoal).toBe(2500000);
    expect(s.monthlyIncome).toBe(15000.5);
    expect(s.reviewDay).toBe(0);
    expect(s.role).toBeNull();
    expect(rowToSettings({ monthly_income: null }).monthlyIncome).toBeNull();
    expect(rowToSettings({ money_goal: 'abc' }).moneyGoal).toBe(1000000);
  });
});
