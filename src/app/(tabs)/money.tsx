import { useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  Field,
  Icon,
  PressableScale,
  QueryState,
  Screen,
  SectionTitle,
  Segmented,
  Stat,
  type IconName,
} from '@/components/ui';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { baht, isValidDay, parseDay, thaiShort, toDay } from '@/lib/date';
import { computeFigures } from '@/lib/figures';
import { useAddMoney, useDeleteMoney, useMoney, type MoneyKind } from '@/lib/queries';

const KINDS: { value: MoneyKind; label: string; icon: IconName }[] = [
  { value: 'biz', label: 'ธุรกิจ', icon: 'chart' },
  { value: 'job', label: 'เงินเดือน', icon: 'money' },
  { value: 'nw', label: 'ยอดเงินเก็บ', icon: 'wallet' },
];
function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}

const kindOf = (k: MoneyKind) => KINDS.find((x) => x.value === k) ?? KINDS[0];

export default function MoneyScreen() {
  const c = useTheme();
  const money = useMoney();
  const add = useAddMoney();
  const del = useDeleteMoney();
  const f = computeFigures(money.data);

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

  const tint = (k: MoneyKind) =>
    k === 'biz' ? { bg: c.accent, fg: c.onAccent } : k === 'job' ? { bg: c.successSoft, fg: c.success } : { bg: c.background, fg: c.text };

  return (
    <Screen title="เงิน" subtitle="บันทึกทุกครั้งที่เงินเข้า อัปเดตยอดเงินเก็บเดือนละครั้ง">
      <Card tone="inverse">
        <AppText variant="caption" color={c.inverseMuted}>
          รายได้เดือนนี้
        </AppText>
        <AppText variant="number" color={c.onInverse}>
          {baht(f.thisMonth)}
        </AppText>
        <View style={[styles.stats, { borderTopColor: c.inverseSoft }]}>
          <Stat label="ธุรกิจสะสม" value={baht(f.bizTotal)} color={c.onInverse} sub={c.inverseMuted} />
          <Stat label="เดือนที่ดีที่สุด" value={baht(f.bestMonth)} color={c.onInverse} sub={c.inverseMuted} />
          <Stat label="เงินเก็บ" value={baht(f.netWorth)} color={c.onInverse} sub={c.inverseMuted} />
        </View>
      </Card>

      <Card index={1}>
        <AppText weight="semibold" style={{ marginBottom: Spacing.md }}>
          บันทึกรายการ
        </AppText>
        <Segmented options={KINDS} value={kind} onChange={setKind} />
        <View style={{ gap: Spacing.sm, marginTop: Spacing.md }}>
          <Field
            style={{ fontSize: 26, fontFamily: Fonts.semibold, minHeight: 64 }}
            placeholder="฿ 0"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
            <Field
              style={{ flex: 1, minWidth: 0 }}
              placeholder="YYYY-MM-DD"
              value={day}
              onChangeText={setDay}
              autoCorrect={false}
            />
            <Field
              style={{ flex: 1.4, minWidth: 0 }}
              placeholder="โน้ต"
              maxLength={120}
              value={note}
              onChangeText={setNote}
            />
          </View>
          {!isValidDay(day) ? (
            <AppText variant="caption" color={c.danger}>
              วันที่ต้องเป็นรูปแบบ YYYY-MM-DD
            </AppText>
          ) : null}
          <View style={{ marginTop: Spacing.xs }}>
            <Button label="บันทึก" icon="plus" onPress={save} loading={add.isPending} disabled={!valid} />
          </View>
        </View>
      </Card>

      <Card tone="accent" index={2}>
        <AppText weight="semibold" style={{ marginBottom: Spacing.xs }}>
          กติกาแบ่งเงิน
        </AppText>
        <AppText muted>
          ตอนยังเรียน: เก็บ 80% · ใช้ 20%{'\n'}หลังเรียนจบ: เก็บ 60% · ภาษีและเครื่องมือ 10% · ใช้จ่าย 30%{'\n'}
          เงินที่ต้องใช้ภายใน 2 ปี เก็บในกองทุนตลาดเงินหรือเงินฝากดอกสูง
        </AppText>
      </Card>

      <SectionTitle
        title="รายการล่าสุด"
        right={money.data?.length ? <AppText variant="caption">กดค้างเพื่อลบ</AppText> : undefined}
      />
      <QueryState loading={money.isLoading} error={money.error} />
      {money.data?.length ? (
        money.data.map((e) => {
          const k = kindOf(e.kind);
          const t = tint(e.kind);
          return (
            <PressableScale
              key={e.id}
              scaleTo={0.98}
              onLongPress={() => confirmDelete(e.id, `${k.label} ${baht(e.amount)} · ${e.day}`)}
              style={[styles.entry, { backgroundColor: c.surface }]}>
              <View style={[styles.entryIcon, { backgroundColor: t.bg }]}>
                <Icon name={k.icon} size={20} color={t.fg} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText weight="medium" numberOfLines={1}>
                  {k.label}
                  {e.note ? ` · ${e.note}` : ''}
                </AppText>
                <AppText variant="caption">{isValidDay(e.day) ? thaiShort(parseDay(e.day)) : e.day}</AppText>
              </View>
              <AppText weight="semibold" style={{ fontVariant: ['tabular-nums'] }}>
                {e.kind === 'nw' ? '' : '+'}
                {baht(e.amount)}
              </AppText>
            </PressableScale>
          );
        })
      ) : (
        <Card tone="muted">
          <AppText muted>ยังไม่มีรายการ เริ่มจากเลือก "ยอดเงินเก็บ" แล้วใส่ยอดปัจจุบัน (ประมาณ 8,000 บาท)</AppText>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg, paddingTop: Spacing.lg, borderTopWidth: StyleSheet.hairlineWidth },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    paddingRight: Spacing.lg,
    borderRadius: Radius.pill,
    marginBottom: Spacing.sm,
  },
  entryIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
