import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Field, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isValidDay, toDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { useAddMoney, type MoneyKind } from '@/lib/queries';

import { KINDS } from './money-kinds';

/** Card to add an entry: kind, amount, date, note, Save. Clears amount + note after saving */
export function NewEntryForm() {
  const c = useTheme();
  const { t } = useI18n();
  const add = useAddMoney();

  const [kind, setKind] = useState<MoneyKind>('biz');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(toDay());
  const [note, setNote] = useState('');

  const amt = Number(amount.replace(/,/g, ''));
  const valid = amount.trim() !== '' && Number.isFinite(amt) && amt >= 0 && isValidDay(day);

  function save() {
    if (!valid) return;
    add.mutate(
      { kind, amount: amt, day, note: note.trim() },
      {
        onSuccess: () => {
          setAmount('');
          setNote('');
        },
        onError: (e) => notify(t('save_failed'), e.message),
      },
    );
  }

  return (
    <Card index={1}>
      <AppText weight="semibold" style={{ marginBottom: Spacing.md }}>
        {t('new_entry')}
      </AppText>
      <Segmented
        options={KINDS.map((k) => ({ value: k.value, label: t(k.label) }))}
        value={kind}
        onChange={setKind}
      />
      <View style={{ gap: Spacing.sm, marginTop: Spacing.md }}>
        <Field
          style={{ fontSize: 20, minHeight: 64 }}
          placeholder="฿ 0"
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
        />
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          <Field
            style={{ flex: 1, minWidth: 0 }}
            placeholder="YYYY-MM-DD"
            value={day}
            onChangeText={setDay}
            autoCorrect={false}
          />
          <Field
            style={{ flex: 1.4, minWidth: 0 }}
            placeholder={t('note')}
            maxLength={120}
            value={note}
            onChangeText={setNote}
          />
        </View>
        {!isValidDay(day) ? (
          <AppText variant="caption" color={c.danger}>
            {t('date_format')}
          </AppText>
        ) : null}
        <View style={{ marginTop: Spacing.xs }}>
          <Button label={t('save')} icon="plus" onPress={save} loading={add.isPending} disabled={!valid} />
        </View>
      </View>
    </Card>
  );
}
