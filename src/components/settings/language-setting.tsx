import { StyleSheet, View } from 'react-native';

import { AppText, Card, Icon, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useI18n, type Lang } from '@/lib/i18n';

/** Settings card: English / ไทย switch */
export function LanguageSetting() {
  const { t, lang, setLang } = useI18n();
  return (
    <Card>
      <View style={styles.langHead}>
        <Icon name="globe" size={18} />
        <AppText weight="medium">{t('language')}</AppText>
      </View>
      <Segmented<Lang>
        options={[
          { value: 'en', label: 'English' },
          { value: 'th', label: 'ไทย' },
        ]}
        value={lang}
        onChange={setLang}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  langHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
});
