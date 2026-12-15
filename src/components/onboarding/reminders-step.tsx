import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { AppText, Icon } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';
import { hhmm, SLOTS, type ReminderSlot, type Reminders } from '@/lib/reminders';

import { TimeWheel } from './time-wheel';

/** Pick daily reminder times: morning, during the day, evening. Each with a switch and a time wheel */
export function RemindersStep({
  value,
  onChange,
  notice,
}: {
  value: Reminders;
  onChange: (r: Reminders) => void;
  /** e.g. "notifications are off" after asking */
  notice?: string | null;
}) {
  const { t } = useI18n();
  return (
    <>
      <NotificationPreview />
      <AppText variant="title" style={{ textAlign: 'center', marginTop: Spacing.xl, paddingHorizontal: Spacing.md }}>
        {t('q_remind')}
      </AppText>
      <AppText muted style={{ textAlign: 'center', marginTop: Spacing.sm, paddingHorizontal: Spacing.lg }}>
        {t('remind_sub')}
      </AppText>
      <View style={{ marginTop: Spacing.xl }}>
        <ReminderList value={value} onChange={onChange} />
      </View>
      {notice ? (
        <AppText variant="caption" style={{ textAlign: 'center', marginTop: Spacing.lg }}>
          {notice}
        </AppText>
      ) : null}
    </>
  );
}

/** The three reminder cards (switch + tap the time for a wheel); also used in Settings */
export function ReminderList({
  value,
  onChange,
  cardColor,
}: {
  value: Reminders;
  onChange: (r: Reminders) => void;
  /** card background; defaults to the surface colour (Settings passes the page colour) */
  cardColor?: string;
}) {
  const c = useTheme();
  const { t } = useI18n();
  const [open, setOpen] = useState<ReminderSlot | null>(null);
  const set = (s: ReminderSlot, patch: Partial<Reminders[ReminderSlot]>) => onChange({ ...value, [s]: { ...value[s], ...patch } });

  return (
    <View style={{ gap: Spacing.sm + 2 }}>
      {SLOTS.map((s) => {
        const r = value[s];
        const fg = r.on ? c.text : c.textSecondary;
        return (
          <Animated.View
            key={s}
            layout={LinearTransition.duration(220)}
            style={[styles.card, { backgroundColor: cardColor ?? c.surface }]}>
            <View style={styles.row}>
              <Pressable
                onPress={() => setOpen(open === s ? null : s)}
                accessibilityRole="button"
                accessibilityLabel={`${t(`remind_${s}` as TKey)} ${hhmm(r.h, r.m)}`}
                style={{ flex: 1 }}>
                <AppText variant="label" color={fg}>
                  {t(`remind_${s}` as TKey)}
                </AppText>
                <View style={styles.time}>
                  <AppText variant="number" color={fg} style={{ fontSize: 30, lineHeight: 38 }}>
                    {hhmm(r.h, r.m)}
                  </AppText>
                  <View style={{ transform: [{ rotate: open === s ? '90deg' : '0deg' }] }}>
                    <Icon name="chevronRight" size={16} color={fg} />
                  </View>
                </View>
              </Pressable>
              <Switch
                value={r.on}
                onValueChange={(on) => set(s, { on })}
                trackColor={{ true: c.primary, false: c.surfaceMuted }}
                thumbColor={Platform.OS === 'android' ? c.surface : undefined}
                accessibilityLabel={t(`remind_${s}` as TKey)}
              />
            </View>
            {open === s ? (
              <Animated.View entering={FadeIn.duration(200)}>
                <TimeWheel h={r.h} m={r.m} onChange={(h, m) => set(s, { h, m, on: true })} />
              </Animated.View>
            ) : null}
          </Animated.View>
        );
      })}
    </View>
  );
}

/** A faded, tilted notification banner drawn from plain shapes */
function NotificationPreview() {
  const c = useTheme();
  return (
    <View style={[styles.preview, { backgroundColor: c.surfaceMuted }]}>
      <View style={[styles.appIcon, { backgroundColor: c.surface }]}>
        <AppText weight="semibold" style={{ fontSize: 20, lineHeight: 26 }}>
          ฿
        </AppText>
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={[styles.bar, { width: '45%', backgroundColor: c.border, height: 10 }]} />
        <View style={[styles.bar, { width: '85%', backgroundColor: c.border }]} />
        <View style={[styles.bar, { width: '70%', backgroundColor: c.border }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.md, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  time: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.md,
    width: '86%',
    alignSelf: 'center',
    marginTop: Spacing.lg,
    transform: [{ rotate: '-4deg' }],
  },
  appIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bar: { height: 7, borderRadius: 4 },
});
