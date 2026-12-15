import { StyleSheet } from 'react-native';

import { AppText, Field } from '@/components/ui';
import { Spacing, tintAt } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';
import type { Role } from '@/lib/queries';

import { ROLES } from './onboarding-config';
import { PillOption } from './pill';
import { StepBody } from './step-body';

/** Name (optional, never sent to the AI) and the role that fits you best */
export function YouStep({
  name,
  role,
  onName,
  onRole,
}: {
  name: string;
  role: Role | null;
  onName: (v: string) => void;
  onRole: (r: Role | null) => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <StepBody title={t('ob_you_title')} body={t('ob_you_body')}>
      <Field
        value={name}
        onChangeText={onName}
        placeholder={t('ob_name_ph')}
        maxLength={40}
        autoCapitalize="words"
        autoCorrect={false}
        style={[styles.name, { backgroundColor: c.surface }]}
      />
      <AppText variant="label" muted style={styles.q}>
        {t('ob_role_q')}
      </AppText>
      {ROLES.map((r, n) => (
        <PillOption
          key={r}
          selected={role === r}
          tint={tintAt(n)}
          label={t(`role_${r}` as TKey)}
          onPress={() => onRole(role === r ? null : r)}
        />
      ))}
    </StepBody>
  );
}

const styles = StyleSheet.create({
  name: { height: 62, borderRadius: 31, paddingHorizontal: Spacing.xl, textAlign: 'center' },
  q: { textAlign: 'center', marginTop: Spacing.md },
});
