/**
 * Money tab: log income and savings.
 *
 * Sections, top to bottom (components in src/components/money/):
 *   1. IncomeSummaryCard  dark card: this month, business total, best month, savings
 *   2. NewEntryForm       add an entry (kind, amount, date, note)
 *   3. SplitTipCard       tip on splitting income
 *   4. "Recent" title
 *   5. MoneyEntryRow × N  past entries, long-press to delete
 */
import { Alert, Platform } from 'react-native';

import { IncomeSummaryCard, kindOf, MoneyEntryRow, NewEntryForm, SplitTipCard } from '@/components/money';
import { AppText, Card, QueryState, Screen, SectionTitle } from '@/components/ui';
import { baht } from '@/lib/date';
import { computeFigures } from '@/lib/figures';
import { useI18n } from '@/lib/i18n';
import { useDeleteMoney, useMoney } from '@/lib/queries';

export default function MoneyScreen() {
  const { t } = useI18n();
  const money = useMoney();
  const del = useDeleteMoney();
  const f = computeFigures(money.data);

  function confirmDelete(id: string, label: string) {
    // React Native's Alert does nothing on web
    if (Platform.OS === 'web') {
      if (window.confirm(`${t('delete_entry_q')}\n${label}`)) del.mutate(id);
      return;
    }
    Alert.alert(t('delete_entry_q'), label, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: () => del.mutate(id) },
    ]);
  }

  return (
    <Screen title={t('money_title')} subtitle={t('money_sub')}>
      <IncomeSummaryCard f={f} />
      <NewEntryForm />
      <SplitTipCard />

      <SectionTitle
        title={t('recent')}
        right={money.data?.length ? <AppText variant="caption">{t('hold_delete')}</AppText> : undefined}
      />
      <QueryState loading={money.isLoading} error={money.error} />
      {money.data?.length ? (
        money.data.map((e) => (
          <MoneyEntryRow
            key={e.id}
            entry={e}
            onLongPress={() => confirmDelete(e.id, `${t(kindOf(e.kind).label)} ${baht(e.amount)} · ${e.day}`)}
          />
        ))
      ) : (
        <Card tone="muted">
          <AppText muted>{t('empty_money')}</AppText>
        </Card>
      )}
    </Screen>
  );
}
