import { StyleSheet, View } from 'react-native';

import { AppText, PressableScale } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Lang } from '@/lib/i18n';

/** Small EN / ไทย pill switch */
export function LangToggle({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  const c = useTheme();
  return (
    <View style={[styles.toggle, { backgroundColor: c.surface }]}>
      {(['en', 'th'] as const).map((l) => {
        const on = l === lang;
        return (
          <PressableScale
            key={l}
            haptic
            onPress={() => onChange(l)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[styles.item, on && { backgroundColor: c.primary }]}>
            <AppText variant="label" color={on ? c.onPrimary : c.textSecondary}>
              {l === 'en' ? 'EN' : 'ไทย'}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', borderRadius: Radius.pill, padding: 4, gap: 2 },
  item: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.pill },
});
