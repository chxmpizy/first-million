import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { AppText, Icon, Segmented } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import { hhmm } from '@/lib/reminders';
import type { Block, HHMM } from '@shared/slots';

import { blockError, MAX_BLOCKS } from './onboarding-config';
import { PillButton } from './pill';
import { StepBody } from './step-body';
import { TimeWheel } from './time-wheel';

const DAYS = [1, 2, 3, 4, 5, 6, 0];
const NEW_BLOCK: Block = { days: [1, 2, 3, 4, 5], start: '09:00', end: '17:00', kind: 'work' };

const split = (t: HHMM) => ({ h: Number(t.slice(0, 2)), m: Number(t.slice(3, 5)) });

/** Wake and bed times, plus up to 3 work or study blocks (weekdays + start/end) */
export function DayStep({
  wake,
  bed,
  blocks,
  onWake,
  onBed,
  onBlocks,
}: {
  wake: HHMM;
  bed: HHMM;
  blocks: Block[];
  onWake: (v: HHMM) => void;
  onBed: (v: HHMM) => void;
  onBlocks: (b: Block[]) => void;
}) {
  const { t } = useI18n();
  const patch = (i: number, p: Partial<Block>) => onBlocks(blocks.map((b, j) => (j === i ? { ...b, ...p } : b)));
  return (
    <StepBody title={t('ob_day_title')} body={t('ob_day_body')}>
      <TimeCard label={t('ob_wake')} value={wake} onChange={onWake} />
      <TimeCard label={t('ob_bed')} value={bed} onChange={onBed} />
      <AppText variant="label" muted style={styles.heading}>
        {t('ob_blocks')}
      </AppText>
      <AppText variant="caption" style={styles.hint}>
        {t('ob_blocks_hint')}
      </AppText>
      {blocks.map((b, i) => (
        <BlockCard key={i} block={b} onChange={(p) => patch(i, p)} onRemove={() => onBlocks(blocks.filter((_, j) => j !== i))} />
      ))}
      {blocks.length < MAX_BLOCKS ? (
        <PillButton tone="plain" label={t('block_add')} onPress={() => onBlocks([...blocks, { ...NEW_BLOCK }])} />
      ) : null}
    </StepBody>
  );
}

/** One time, tap to open a wheel */
function TimeCard({ label, value, onChange }: { label: string; value: HHMM; onChange: (v: HHMM) => void }) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const { h, m } = split(value);
  return (
    <Animated.View layout={LinearTransition.duration(220)} style={[styles.card, { backgroundColor: c.surface }]}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${value}`}
        style={styles.row}>
        <View style={{ flex: 1 }}>
          <AppText variant="label">{label}</AppText>
          <AppText variant="number" style={{ fontSize: 30, lineHeight: 38 }}>
            {value}
          </AppText>
        </View>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <Icon name="chevronRight" size={16} color={c.text} />
        </View>
      </Pressable>
      {open ? (
        <Animated.View entering={FadeIn.duration(200)}>
          <TimeWheel h={h} m={m} onChange={(nh, nm) => onChange(hhmm(nh, nm))} />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

function BlockCard({ block, onChange, onRemove }: { block: Block; onChange: (p: Partial<Block>) => void; onRemove: () => void }) {
  const c = useTheme();
  const { t, weekday } = useI18n();
  const problem = blockError(block);
  const toggle = (d: number) =>
    onChange({ days: block.days.includes(d) ? block.days.filter((x) => x !== d) : [...block.days, d] });
  return (
    <View style={[styles.card, { backgroundColor: c.surface, gap: Spacing.md }]}>
      <Segmented
        options={[
          { value: 'work', label: t('block_work') },
          { value: 'study', label: t('block_study') },
        ]}
        value={block.kind}
        onChange={(kind) => onChange({ kind })}
      />
      <View style={styles.days}>
        {DAYS.map((d) => {
          const on = block.days.includes(d);
          return (
            <Pressable
              key={d}
              onPress={() => toggle(d)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[styles.day, { backgroundColor: on ? c.primary : c.background }]}>
              <AppText variant="caption" color={on ? c.onPrimary : c.text}>
                {weekday(new Date(2024, 0, 7 + d))}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <TimeCard label={t('block_from')} value={block.start} onChange={(start) => onChange({ start })} />
      <TimeCard label={t('block_to')} value={block.end} onChange={(end) => onChange({ end })} />
      {problem ? (
        <AppText variant="caption" color={c.danger} style={{ textAlign: 'center' }}>
          {problem === 'no_days' ? t('block_err_days') : t('block_err_time')}
        </AppText>
      ) : null}
      <PillButton tone="plain" label={t('block_remove')} onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.md, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  heading: { textAlign: 'center', marginTop: Spacing.lg },
  hint: { textAlign: 'center', marginTop: -Spacing.sm },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { minWidth: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
