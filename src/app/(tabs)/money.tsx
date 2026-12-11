import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Button, Card, QueryState, Screen } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { baht, isValidDay, toDay } from '@/lib/date';
import { useAddMoney, useDeleteMoney, useMoney, type MoneyKind } from '@/lib/queries';

const KINDS: { value: MoneyKind; label: string }[] = [
  { value: 'biz', label: 'ธุรกิจ' },
  { value: 'job', label: 'เงินเดือน' },
  { value: 'nw', label: 'ยอดเงินเก็บ' },
];
function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}

const kindLabel = (k: MoneyKind) => KINDS.find((x) => x.value === k)?.label ?? k;

export default function MoneyScreen() {
  const c = useTheme();
  const money = useMoney();
  const add = useAddMoney();
  const del = useDeleteMoney();

  const [kind, setKind] = useState<MoneyKind>('biz');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(toDay());
  const [note, setNote] = useState('');

  const amt = Number(amount.replace(/,/g, ''));
  const valid = amount.trim() !== '' && Number.isFinite(amt) && amt >= 0 && isValidDay(day);

  function save() {
    if (!valid) return;
    add.mutate(
      { kind, amount: amt, day, note: note.trim() },
      {
        onSuccess: () => {
          setAmount('');
          setNote('');
        },
        onError: (e) => notify('บันทึกไม่สำเร็จ', e.message),
      },
    );
  }

  function confirmDelete(id: string, label: string) {
    // Alert ของ React Native ไม่ทำงานบนเว็บ
    if (Platform.OS === 'web') {
      if (window.confirm(`ลบรายการนี้?\n${label}`)) del.mutate(id);
      return;
    }
    Alert.alert('ลบรายการนี้?', label, [
      { text: 'ยกเลิก', style: 'cancel' },
      { text: 'ลบ', style: 'destructive', onPress: () => del.mutate(id) },
    ]);
  }

  const input = [styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.background }];

  return (
    <Screen title="เงิน" subtitle="บันทึกทุกครั้งที่เงินเข้า และอัปเดตยอดเงินเก็บเดือนละครั้ง">
      <Card>
        <View style={[styles.segment, { backgroundColor: c.surfaceMuted }]}>
          {KINDS.map((k) => {
            const on = k.value === kind;
            return (
              <Pressable
                key={k.value}
                onPress={() => setKind(k.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.segItem, on && { backgroundColor: c.surface }]}>
                <AppText style={{ fontWeight: on ? '600' : '400', color: on ? c.text : c.textSecondary }}>
                  {k.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={{ gap: Spacing.md, marginTop: Spacing.md }}>
          <TextInput
            style={[input, { fontSize: 22, fontWeight: '600' }]}
            placeholder="จำนวนเงิน (บาท)"
            placeholderTextColor={c.textSecondary}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <TextInput
              style={[input, { flex: 1, minWidth: 0 }]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={c.textSecondary}
              value={day}
              onChangeText={setDay}
              autoCorrect={false}
            />
            <TextInput
              style={[input, { flex: 1.4, minWidth: 0 }]}
              placeholder="โน้ต"
              placeholderTextColor={c.textSecondary}
              maxLength={120}
              value={note}
              onChangeText={setNote}
            />
          </View>
          {!isValidDay(day) ? <AppText variant="caption" style={{ color: c.danger }}>วันที่ต้องเป็นรูปแบบ YYYY-MM-DD</AppText> : null}
          <Button label="บันทึก" onPress={save} loading={add.isPending} disabled={!valid} />
        </View>
      </Card>

      <Card tone="muted">
        <AppText variant="heading">กติกาแบ่งเงิน</AppText>
        <AppText muted>
          ตอนยังเรียน: เก็บ 80% · ใช้ 20% {'\n'}หลังเรียนจบ: เก็บ 60% · ภาษีและเครื่องมือ 10% · ใช้จ่าย 30%{'\n'}
          เงินที่ต้องใช้ภายใน 2 ปี เก็บในกองทุนตลาดเงินหรือเงินฝากดอกสูง
        </AppText>
      </Card>

      <AppText variant="heading" style={{ marginBottom: Spacing.sm }}>
        รายการล่าสุด
      </AppText>
      <QueryState loading={money.isLoading} error={money.error} />
      <Card style={{ paddingVertical: Spacing.xs }}>
        {money.data?.length ? (
          money.data.map((e, i) => (
            <Pressable
              key={e.id}
              onLongPress={() => confirmDelete(e.id, `${kindLabel(e.kind)} ${baht(e.amount)} · ${e.day}`)}
              style={[styles.entry, { borderBottomColor: c.border, borderBottomWidth: i === money.data.length - 1 ? 0 : StyleSheet.hairlineWidth }]}>
              <View style={{ flex: 1 }}>
                <AppText>{kindLabel(e.kind)}{e.note ? ` · ${e.note}` : ''}</AppText>
                <AppText variant="caption">{e.day}</AppText>
              </View>
              <AppText style={{ fontWeight: '600', fontVariant: ['tabular-nums'], color: e.kind === 'nw' ? c.accent : c.primary }}>
                {e.kind === 'nw' ? '' : '+'}{baht(e.amount)}
              </AppText>
            </Pressable>
          ))
        ) : (
          <AppText muted style={{ paddingVertical: Spacing.md }}>
            ยังไม่มีรายการ เริ่มจากเลือก "ยอดเงินเก็บ" แล้วใส่ยอดปัจจุบัน (ประมาณ 8,000 บาท)
          </AppText>
        )}
      </Card>
      {money.data?.length ? <AppText variant="caption">กดค้างที่รายการเพื่อลบ</AppText> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', borderRadius: Radius.md, padding: 3 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: Radius.sm },
  input: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Spacing.md, minHeight: 48, fontSize: 16 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md },
});
