import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText, Card, Chip, Icon, PressableScale } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';
import { useCoachReviews } from '@/lib/queries';

/** Opens the weekly coach; shows the last verdict once there is one */
export function CoachCard({ index }: { index: number }) {
  const c = useTheme();
  const { t, short } = useI18n();
  const reviews = useCoachReviews();
  const latest = reviews.data?.[0];
  return (
    <PressableScale accessibilityRole="button" haptic onPress={() => router.push('/coach')}>
      <Card tone="accent" index={index}>
        <View style={styles.cardHead}>
          <View style={[styles.tileIcon, { backgroundColor: c.accent }]}>
            <Icon name="sparkles" size={18} color={c.onAccent} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="heading">{t('coach_card_title')}</AppText>
            <AppText variant="caption">
              {latest
                ? t('coach_card_last', { date: short(new Date(latest.created_at)) })
                : t('coach_card_body')}
            </AppText>
          </View>
          {latest?.stats.savings ? (
            <Chip
              label={t(`pace_${latest.stats.savings.pace}` as TKey)}
              tone={latest.stats.savings.pace === 'on_track' ? 'success' : 'surface'}
            />
          ) : null}
        </View>
        {latest?.review.headline ? <AppText numberOfLines={2}>{latest.review.headline}</AppText> : null}
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  tileIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
