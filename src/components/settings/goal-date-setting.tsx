import { useState } from 'react';
import { View } from 'react-native';

import { validateGoalDate } from '@/components/onboarding';
import { AppText, Button, Card, Field } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { toDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { useUpdateSettings, type Settings } from '@/lib/queries';

/** Settings card: edit the money goal date (YYYY-MM-DD, after today) and save it */
export function GoalDateSetting({ settings }: { settings?: Settings }) {
  const { t } = useI18n();
  const save = useUpdateSettings();
  const current = settings?.goalDate ?? settings?.deadline ?? '';
  // the parent remounts this card (key) when the saved date changes, so local state starts fresh
  const [day, setDay] = useState(current);

  return (
    <Card>
      <AppText variant="caption" style={{ marginBottom: Spacing.sm }}>
        {t('deadline')}
      </AppText>
      <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
        <Field
          style={{ flex: 1, minWidth: 0 }}
          value={day}
          onChangeText={setDay}
          placeholder="YYYY-MM-DD"
          autoCorrect={false}
        />
        <Button
          label={t('save')}
          loading={save.isPending}
          disabled={!validateGoalDate(day, toDay()) || day === current}
          onPress={() => save.mutate({ goalDate: day }, { onError: (e) => notify(t('save_failed'), e.message) })}
        />
      </View>
    </Card>
  );
}
