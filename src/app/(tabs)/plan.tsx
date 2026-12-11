import { useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Button, Card, Screen } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { PHASES, RULES } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { isValidDay } from '@/lib/date';
import { useSaveDeadline, useSettings } from '@/lib/queries';
import { supabase } from '@/lib/supabase';

export default function PlanScreen() {
  const c = useTheme();
  const settings = useSettings();
  const save = useSaveDeadline();
  const [deadline, setDeadline] = useState('');

  useEffect(() => {
    if (settings.data) setDeadline(settings.data.deadline);
  }, [settings.data]);

  return (
    <Screen title="แผน 25 เดือน" subtitle="5 เฟส และกฎที่ตั้งจากสาเหตุที่เคยล้ม">
      {PHASES.map((p, i) => (
        <Card key={p.title}>
          <AppText variant="caption" style={{ color: c.primary, fontWeight: '600' }}>
            เฟส {i + 1} · {p.period}
          </AppText>
          <AppText variant="heading" style={{ marginBottom: Spacing.sm }}>{p.title}</AppText>
          {p.points.map((pt) => (
            <View key={pt} style={styles.bullet}>
              <View style={[styles.dot, { backgroundColor: c.primary }]} />
              <AppText style={{ flex: 1 }}>{pt}</AppText>
            </View>
          ))}
        </Card>
      ))}

      <AppText variant="heading" style={{ marginVertical: Spacing.sm }}>กฎของเรา</AppText>
      <Card>
        {RULES.map((r, i) => (
          <View key={r.title} style={[styles.rule, { borderLeftColor: c.primary }, i === RULES.length - 1 && { marginBottom: 0 }]}>
            <AppText style={{ fontWeight: '600' }}>{r.title}</AppText>
            <AppText muted>{r.detail}</AppText>
          </View>
        ))}
      </Card>

      <AppText variant="heading" style={{ marginVertical: Spacing.sm }}>ตั้งค่า</AppText>
      <Card>
        <AppText variant="caption">วันเกิดครบ 24 ปี (เส้นชัย)</AppText>
        <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.sm }}>
          <TextInput
            style={[styles.input, { flex: 1, minWidth: 0, borderColor: c.border, color: c.text, backgroundColor: c.background }]}
            value={deadline}
            onChangeText={setDeadline}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={c.textSecondary}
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
        <View style={{ marginTop: Spacing.lg }}>
          <Button label="ออกจากระบบ" kind="danger" onPress={() => supabase.auth.signOut()} />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bullet: { flexDirection: 'row', gap: Spacing.sm, marginBottom: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 9 },
  rule: { borderLeftWidth: 3, paddingLeft: Spacing.md, marginBottom: Spacing.lg },
  input: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Spacing.md, minHeight: 48, fontSize: 16 },
});
