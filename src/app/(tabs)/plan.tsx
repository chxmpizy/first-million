import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Chip, Field, Icon, IconButton, Screen, SectionTitle, Segmented } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useContent } from '@/data/content';
import { useTheme } from '@/hooks/use-theme';
import { isValidDay } from '@/lib/date';
import { useI18n, type Lang } from '@/lib/i18n';
import { useSaveDeadline, useSettings } from '@/lib/queries';
import { supabase } from '@/lib/supabase';


export default function PlanScreen() {
  const c = useTheme();
  const { t, lang, setLang } = useI18n();
  const { phases: PHASES, rules: RULES } = useContent();
  const settings = useSettings();
  const save = useSaveDeadline();
  const [deadline, setDeadline] = useState('');

  useEffect(() => {
    if (settings.data) setDeadline(settings.data.deadline);
  }, [settings.data]);

  function signOut() {
    const go = () => supabase.auth.signOut();
    if (Platform.OS === 'web') {
      if (window.confirm(t('sign_out_q'))) go();
      return;
    }
    Alert.alert(t('sign_out_q'), undefined, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('sign_out'), style: 'destructive', onPress: go },
    ]);
  }

  return (
    <Screen
      title={t('plan_title')}
      subtitle={t('plan_sub')}
      right={<IconButton icon="logout" label={t('sign_out')} onPress={signOut} />}>
      {PHASES.map((p, i) => (
        <Card key={p.title} index={i} tone={i === 0 ? 'inverse' : 'surface'}>
          <View style={styles.phaseHead}>
            <Chip label={t('phase_n', { n: i + 1 })} tone={i === 0 ? 'inverse' : 'accent'} />
            <AppText variant="caption" color={i === 0 ? c.inverseMuted : undefined}>
              {p.period}
            </AppText>
          </View>
          <AppText variant="heading" weight="semibold" color={i === 0 ? c.onInverse : undefined} style={{ marginBottom: Spacing.sm }}>
            {p.title}
          </AppText>
          {p.points.map((pt) => (
            <View key={pt} style={styles.bullet}>
              <View style={[styles.dot, { backgroundColor: c.accent }]} />
              <AppText style={{ flex: 1 }} color={i === 0 ? c.inverseMuted : c.textSecondary}>
                {pt}
              </AppText>
            </View>
          ))}
        </Card>
      ))}

      <SectionTitle title={t('our_rules')} />
      {RULES.map((r, i) => (
        <View key={r.title} style={[styles.rule, { backgroundColor: c.surface }]}>
          <View style={[styles.num, { backgroundColor: c.background }]}>
            <AppText variant="label">{i + 1}</AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText weight="medium">{r.title}</AppText>
            <AppText variant="caption">{r.detail}</AppText>
          </View>
        </View>
      ))}

      <SectionTitle title={t('settings')} />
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
      <Card>
        <AppText weight="medium">{t('replay')}</AppText>
        <AppText variant="caption" style={{ marginBottom: Spacing.md }}>
          {settings.data && !settings.data.hasOnboardingColumns
            ? t('need_migration')
            : t('replay_body')}
        </AppText>
        <Button
          label={t('replay')}
          kind="secondary"
          icon="arrowRight"
          disabled={!!settings.data && !settings.data.hasOnboardingColumns}
          onPress={() => router.push({ pathname: '/onboarding', params: { replay: '1' } })}
        />
      </Card>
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
            disabled={!isValidDay(deadline) || deadline === settings.data?.deadline}
            onPress={() =>
              save.mutate(deadline, {
                onError: (e) =>
                  Platform.OS === 'web' ? window.alert(`${t('save_failed')}\n${e.message}`) : Alert.alert(t('save_failed'), e.message),
              })
            }
          />
        </View>
      </Card>
      <Button label={t('sign_out')} kind="danger" icon="logout" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  langHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
  phaseHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  bullet: { flexDirection: 'row', gap: Spacing.sm, marginBottom: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 9 },
  rule: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.md, marginBottom: Spacing.sm },
  num: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
