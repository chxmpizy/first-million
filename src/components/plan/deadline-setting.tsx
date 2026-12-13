import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Field } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { isValidDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { useSaveDeadline, type Settings } from '@/lib/queries';

/** Settings card: edit the goal deadline (YYYY-MM-DD) and save it */
export function DeadlineSetting({ settings }: { settings?: Settings }) {
  const { t } = useI18n();
  const save = useSaveDeadline();
  const [deadline, setDeadline] = useState('');

  useEffect(() => {
    if (settings) setDeadline(settings.deadline);
  }, [settings]);

  return (
    <Card>
      <AppText variant="caption" style={{ marginBottom: Spacing.sm }}>
        {t('deadline')}
      </AppText>
      <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
        <Field
          style={{ flex: 1, minWidth: 0 }}
          value={deadline}
          onChangeText={setDeadline}
          placeholder="YYYY-MM-DD"
          autoCorrect={false}
        />
        <Button
          label={t('save')}
          loading={save.isPending}
          disabled={!isValidDay(deadline) || deadline === settings?.deadline}
          onPress={() => save.mutate(deadline, { onError: (e) => notify(t('save_failed'), e.message) })}
        />
      </View>
    </Card>
  );
}
