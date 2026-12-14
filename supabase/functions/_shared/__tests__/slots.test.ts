import {
  buildDay,
  busySlots,
  freeSlots,
  onGrid,
  taskSlots,
  wakingSlots,
  type Block,
} from '../slots';

const range = (a: number, b: number) =>
  Array.from({ length: b - a }, (_, i) => a + i);

test('wakingSlots 07:00–23:00 is 32 slots starting at 14', () => {
  const s = wakingSlots('07:00', '23:00');
  expect(s.length).toBe(32);
  expect(s[0]).toBe(14);
  expect(s.at(-1)).toBe(45);
});
test('wakingSlots wraps past midnight', () => {
  expect(wakingSlots('08:00', '01:00')).toEqual([...range(16, 48), 0, 1]);
});
test('taskSlots covers partial slots', () =>
  expect(taskSlots('09:15', '09:45')).toEqual([18, 19]));
test('zero-length task or block is empty, but wake == bed is a full day', () => {
  expect(taskSlots('09:00', '09:00')).toEqual([]);
  const z: Block = { days: [1], start: '09:00', end: '09:00', kind: 'work' };
  expect(busySlots([z], 1).size).toBe(0);
  expect(wakingSlots('07:00', '07:00').length).toBe(48);
});
test('onGrid', () => {
  expect(onGrid('09:30')).toBe(true);
  expect(onGrid('09:15')).toBe(false);
});
test('freeSlots removes work blocks only on their days', () => {
  const work: Block = { days: [1], start: '09:00', end: '17:00', kind: 'work' };
  expect(freeSlots('07:00', '23:00', [work], 1).length).toBe(16);
  expect(freeSlots('07:00', '23:00', [work], 0).length).toBe(32);
});
test('buildDay marks planned over busy and skips untimed tasks', () => {
  const d = buildDay({
    wake: '07:00',
    bed: '23:00',
    weekday: 1,
    blocks: [{ days: [1], start: '09:00', end: '10:00', kind: 'work' }],
    tasks: [
      { id: 'a', start_time: '09:30', end_time: '10:30' },
      { id: 'b', start_time: null, end_time: null },
    ],
  });
  expect(d.find((x) => x.index === 18)!.kind).toBe('busy');
  expect(d.find((x) => x.index === 19)!.kind).toBe('planned');
  expect(d.find((x) => x.index === 19)!.taskId).toBe('a');
  expect(d.some((x) => x.taskId === 'b')).toBe(false);
});
