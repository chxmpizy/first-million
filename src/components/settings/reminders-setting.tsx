import { useState } from 'react';
import { Platform } from 'react-native';

import { ReminderList } from '@/components/onboarding';
import { AppText, Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { applyReminders, loadReminders, reminderText, type Reminders } from '@/lib/reminders';

/** Settings card: the three daily reminders (saved on this device as local notifications) */
export function RemindersSetting() {
  const c = useTheme();
  const { t } = useI18n();
  const [saved, setSaved] = useState<Reminders>(loadReminders);
  const [value, setValue] = useState<Reminders>(saved);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);

  async function save() {
    setBusy(true);
    const res = await applyReminders(value, reminderText(t)).catch(() => 'ok' as const);
    setBusy(false);
    setSaved(value);
    if (res === 'denied') notify(t('st_reminders'), t('st_remind_denied'));
  }

  return (
    <Card>
      <AppText weight="medium">{t('st_reminders')}</AppText>
      <AppText variant="caption" style={{ marginBottom: Spacing.md }}>
        {Platform.OS === 'web' ? t('remind_web') : t('remind_sub')}
      </AppText>
      <ReminderList value={value} onChange={setValue} cardColor={c.background} />
      <Button label={t('save')} loading={busy} disabled={!dirty} onPress={save} />
    </Card>
  );
}
