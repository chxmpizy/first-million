import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Card, IconButton } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

/** Modal frame for the task screen: scrolls, avoids the keyboard, title + close button */
export function TaskShell({ title, children }: { title: string; children: ReactNode }) {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: (Platform.OS === 'ios' ? Spacing.lg : insets.top + Spacing.lg),
          paddingBottom: insets.bottom + Spacing.xxl,
          paddingHorizontal: Spacing.lg,
        }}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <AppText variant="title" style={{ flex: 1 }}>
              {title}
            </AppText>
            <IconButton icon="close" label={t('cancel')} onPress={() => router.back()} />
          </View>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Shown when the task being edited no longer exists */
export function MissingTaskCard() {
  const { t } = useI18n();
  return (
    <Card tone="muted">
      <AppText muted>{t('task_missing')}</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.lg },
});
