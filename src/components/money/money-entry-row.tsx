import { StyleSheet, View } from 'react-native';

import { AppText, Icon, PressableScale } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { baht, isValidDay, parseDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import type { MoneyEntry } from '@/lib/queries';

import { kindOf } from './money-kinds';

/** One row in "Recent": icon by kind, note, date, amount. Long-press to delete */
export function MoneyEntryRow({ entry: e, onLongPress }: { entry: MoneyEntry; onLongPress: () => void }) {
  const c = useTheme();
  const { t, short } = useI18n();
  const k = kindOf(e.kind);
  const tn =
    e.kind === 'biz'
      ? { bg: c.accent, fg: c.onAccent }
      : e.kind === 'job'
        ? { bg: c.successSoft, fg: c.success }
        : { bg: c.background, fg: c.text };
  return (
    <PressableScale scaleTo={0.98} onLongPress={onLongPress} style={[styles.entry, { backgroundColor: c.surface }]}>
      <View style={[styles.entryIcon, { backgroundColor: tn.bg }]}>
        <Icon name={k.icon} size={20} color={tn.fg} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText weight="medium" numberOfLines={1}>
          {t(k.label)}
          {e.note ? ` · ${e.note}` : ''}
        </AppText>
        <AppText variant="caption">{isValidDay(e.day) ? short(parseDay(e.day)) : e.day}</AppText>
      </View>
      <AppText weight="semibold" style={{ fontVariant: ['tabular-nums'] }}>
        {e.kind === 'nw' ? '' : '+'}
        {baht(e.amount)}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    paddingRight: Spacing.lg,
    borderRadius: Radius.pill,
    marginBottom: Spacing.sm,
  },
  entryIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
