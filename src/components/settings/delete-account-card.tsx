import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { deleteAccount } from '@/lib/account';
import { useI18n } from '@/lib/i18n';
import { ask, notify } from '@/lib/notify';

import { SettingsRow } from './settings-row';

/**
 * Delete account, behind two steps: the row opens a warning card, its button asks once more.
 * On success the session ends and the app returns to login.
 */
export function DeleteAccountCard() {
  const c = useTheme();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    const yes = await ask(t('st_delete_q'), t('st_delete_final'), { ok: t('st_delete_go'), cancel: t('cancel') }, true);
    if (!yes) return;
    setBusy(true);
    try {
      await deleteAccount();
      // the auth listener swaps to the login screen; nothing else to do here
    } catch (e) {
      setBusy(false);
      notify(t('st_delete_failed'), (e as Error).message);
    }
  }

  if (!open) return <SettingsRow icon="trash" label={t('st_delete')} danger onPress={() => setOpen(true)} />;

  return (
    <Card>
      <AppText weight="medium" color={c.danger}>
        {t('st_delete')}
      </AppText>
      <AppText variant="caption" style={{ marginTop: Spacing.xs }}>
        {t('st_delete_body')}
      </AppText>
      <View style={{ gap: Spacing.sm, marginTop: Spacing.md }}>
        <Button label={t('st_delete_go')} kind="danger" icon="trash" loading={busy} onPress={confirmDelete} />
        <Button label={t('cancel')} kind="secondary" disabled={busy} onPress={() => setOpen(false)} />
      </View>
    </Card>
  );
}
