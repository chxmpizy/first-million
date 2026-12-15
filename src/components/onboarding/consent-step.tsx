import { Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { PRIVACY_URL, TERMS_URL } from '@/lib/consent';
import { useI18n, type TKey } from '@/lib/i18n';

import { PillOption } from './pill';
import { StepBody } from './step-body';

/** Plain-language consent. The checkbox must be ticked to continue (this step cannot be skipped) */
export function ConsentStep({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const links: { label: TKey; url: string }[] = [
    { label: 'consent_privacy', url: PRIVACY_URL },
    { label: 'consent_terms', url: TERMS_URL },
  ];
  return (
    <StepBody title={t('ob_consent_title')} body={t('ob_consent_body')}>
      <View style={styles.links}>
        {links.map((l) =>
          l.url ? (
            <AppText
              key={l.label}
              weight="medium"
              color={c.text}
              accessibilityRole="link"
              onPress={() => Linking.openURL(l.url)}
              style={styles.link}>
              {t(l.label)}
            </AppText>
          ) : null,
        )}
      </View>
      <PillOption multi selected={checked} label={t('consent_check')} onPress={() => onChange(!checked)} />
    </StepBody>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.xl },
  link: { textDecorationLine: 'underline' },
});
