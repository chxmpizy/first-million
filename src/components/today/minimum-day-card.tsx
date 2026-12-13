import { StyleSheet, View } from 'react-native';

import { AppText, Card, Icon } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';
import type { Settings } from '@/lib/queries';

/** Bottom card: the "minimum day" rule, plus the user's reasons (from onboarding) if any */
export function MinimumDayCard({ settings }: { settings?: Settings }) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <Card tone="muted" style={{ marginTop: Spacing.sm }}>
      <View style={styles.cardHead}>
        <Icon name="shield" size={20} />
        <AppText weight="semibold" style={{ flex: 1 }}>
          {t('min_title')}
        </AppText>
      </View>
      <AppText muted>{t('min_body')}</AppText>
      {settings && (settings.whyReasons.length || settings.whyNote) ? (
        <View style={[styles.why, { borderTopColor: c.border }]}>
          <AppText variant="caption">{t('remember_why')}</AppText>
          <AppText weight="medium">
            {[
              ...settings.whyReasons.map((r) => t(`why_${r}` as TKey)),
              settings.whyNote ? `“${settings.whyNote}”` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  why: { marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
});
