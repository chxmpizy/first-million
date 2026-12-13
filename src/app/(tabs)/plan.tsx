import { useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Chip, Field, IconButton, Screen, SectionTitle } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { PHASES, RULES } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { isValidDay } from '@/lib/date';
import { useSaveDeadline, useSettings } from '@/lib/queries';
import { supabase } from '@/lib/supabase';

function signOut() {
  const go = () => supabase.auth.signOut();
  if (Platform.OS === 'web') {
    if (window.confirm('ออกจากระบบ?')) go();
    return;
  }
  Alert.alert('ออกจากระบบ?', undefined, [
    { text: 'ยกเลิก', style: 'cancel' },
    { text: 'ออกจากระบบ', style: 'destructive', onPress: go },
  ]);
}

export default function PlanScreen() {
  const c = useTheme();
  const settings = useSettings();
  const save = useSaveDeadline();
  const [deadline, setDeadline] = useState('');

  useEffect(() => {
    if (settings.data) setDeadline(settings.data.deadline);
  }, [settings.data]);

  return (
    <Screen
      title="แผน 25 เดือน"
      subtitle="5 เฟส และกฎที่ตั้งจากสาเหตุที่เคยล้ม"
      right={<IconButton icon="logout" label="ออกจากระบบ" onPress={signOut} />}>
      {PHASES.map((p, i) => (
        <Card key={p.title} index={i} tone={i === 0 ? 'inverse' : 'surface'}>
          <View style={styles.phaseHead}>
            <Chip label={`เฟส ${i + 1}`} tone={i === 0 ? 'inverse' : 'accent'} />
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

      <SectionTitle title="กฎของเรา" />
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

      <SectionTitle title="ตั้งค่า" />
      <Card>
        <AppText variant="caption" style={{ marginBottom: Spacing.sm }}>
          วันเกิดครบ 24 ปี (เส้นชัย)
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
            label="บันทึก"
            loading={save.isPending}
            disabled={!isValidDay(deadline) || deadline === settings.data?.deadline}
            onPress={() =>
              save.mutate(deadline, {
                onError: (e) =>
                  Platform.OS === 'web' ? window.alert(`บันทึกไม่สำเร็จ\n${e.message}`) : Alert.alert('บันทึกไม่สำเร็จ', e.message),
              })
            }
          />
        </View>
      </Card>
      <Button label="ออกจากระบบ" kind="danger" icon="logout" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  phaseHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  bullet: { flexDirection: 'row', gap: Spacing.sm, marginBottom: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 9 },
  rule: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.md, marginBottom: Spacing.sm },
  num: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
