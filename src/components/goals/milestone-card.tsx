import { StyleSheet, View } from 'react-native';

import { AppText, Card, Chip, Icon, PressableScale, ProgressBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import type { Milestone } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { baht } from '@/lib/date';
import type { Figures } from '@/lib/figures';
import { useI18n } from '@/lib/i18n';

import { progressOf } from './milestone-progress';

/**
 * One milestone. Money milestones fill a bar from your numbers;
 * "manual" ones are ticked by tapping the card.
 */
export function MilestoneCard({
  m,
  index,
  f,
  manualDone,
  onToggle,
}: {
  m: Milestone;
  index: number;
  f: Figures;
  manualDone: boolean;
  onToggle: () => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  const p = progressOf(m, f, manualDone);
  const reached = p.value >= 1;
  const body = (
    <>
      <View style={styles.msHead}>
        <View style={[styles.badge, { backgroundColor: reached ? c.accent : c.background }]}>
          {reached ? (
            <Icon name="check" size={18} color={c.onAccent} />
          ) : (
            <AppText weight="medium">{index + 1}</AppText>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText weight="medium">{m.title}</AppText>
          <AppText variant="caption">
            {m.kind === 'manual'
              ? manualDone ? t('manual_done') : t('manual_tap')
              : `${baht(p.current)} / ${baht(m.target)}${m.kind === 'month' ? t('best_month_note') : ''}`}
          </AppText>
        </View>
        <Chip label={m.due} tone={reached ? 'success' : 'surface'} style={!reached && { backgroundColor: c.background }} />
      </View>
      {m.kind !== 'manual' ? (
        <View style={{ marginTop: Spacing.md }}>
          <ProgressBar value={p.value} height={6} color={reached ? c.accent : c.primary} />
        </View>
      ) : null}
    </>
  );
  return (
    <Card index={index} style={{ padding: Spacing.lg }}>
      {m.kind === 'manual' ? (
        <PressableScale
          haptic
          scaleTo={0.98}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: manualDone }}
          onPress={onToggle}>
          {body}
        </PressableScale>
      ) : (
        body
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  msHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
