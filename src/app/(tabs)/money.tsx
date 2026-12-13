import { useState } from "react";
import { Alert, Platform, StyleSheet, View } from "react-native";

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
} from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { baht, isValidDay, parseDay, toDay } from "@/lib/date";
import { computeFigures } from "@/lib/figures";
import { useI18n, type TKey } from "@/lib/i18n";
import {
  useAddMoney,
  useDeleteMoney,
  useMoney,
  type MoneyKind,
} from "@/lib/queries";

const KINDS: { value: MoneyKind; label: TKey; icon: IconName }[] = [
  { value: "biz", label: "kind_biz", icon: "chart" },
  { value: "job", label: "kind_job", icon: "money" },
  { value: "nw", label: "kind_nw", icon: "wallet" },
];
function notify(title: string, message: string) {
  if (Platform.OS === "web") window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}

const kindOf = (k: MoneyKind) => KINDS.find((x) => x.value === k) ?? KINDS[0];

export default function MoneyScreen() {
  const c = useTheme();
  const { t, short } = useI18n();
  const money = useMoney();
  const add = useAddMoney();
  const del = useDeleteMoney();
  const f = computeFigures(money.data);

  const [kind, setKind] = useState<MoneyKind>("biz");
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState(toDay());
  const [note, setNote] = useState("");

  const amt = Number(amount.replace(/,/g, ""));
  const valid =
    amount.trim() !== "" && Number.isFinite(amt) && amt >= 0 && isValidDay(day);

  function save() {
    if (!valid) return;
    add.mutate(
      { kind, amount: amt, day, note: note.trim() },
      {
        onSuccess: () => {
          setAmount("");
          setNote("");
        },
        onError: (e) => notify(t("save_failed"), e.message),
      },
    );
  }

  function confirmDelete(id: string, label: string) {
    // Alert ของ React Native ไม่ทำงานบนเว็บ
    if (Platform.OS === "web") {
      if (window.confirm(`${t("delete_entry_q")}\n${label}`)) del.mutate(id);
      return;
    }
    Alert.alert(t("delete_entry_q"), label, [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("delete"),
        style: "destructive",
        onPress: () => del.mutate(id),
      },
    ]);
  }

  const tint = (k: MoneyKind) =>
    k === "biz"
      ? { bg: c.accent, fg: c.onAccent }
      : k === "job"
        ? { bg: c.successSoft, fg: c.success }
        : { bg: c.background, fg: c.text };

  return (
    <Screen title={t("money_title")} subtitle={t("money_sub")}>
      <Card tone="inverse">
        <AppText variant="caption" color={c.inverseMuted}>
          {t("income_month")}
        </AppText>
        <AppText variant="number" color={c.onInverse}>
          {baht(f.thisMonth)}
        </AppText>
        <View style={[styles.stats, { borderTopColor: c.inverseSoft }]}>
          <Stat
            label={t("biz_total")}
            value={baht(f.bizTotal)}
            color={c.onInverse}
            sub={c.inverseMuted}
          />
          <Stat
            label={t("best_month")}
            value={baht(f.bestMonth)}
            color={c.onInverse}
            sub={c.inverseMuted}
          />
          <Stat
            label={t("savings")}
            value={baht(f.netWorth)}
            color={c.onInverse}
            sub={c.inverseMuted}
          />
        </View>
      </Card>

      <Card index={1}>
        <AppText weight="semibold" style={{ marginBottom: Spacing.md }}>
          {t("new_entry")}
        </AppText>
        <Segmented
          options={KINDS.map((k) => ({ value: k.value, label: t(k.label) }))}
          value={kind}
          onChange={setKind}
        />
        <View style={{ gap: Spacing.sm, marginTop: Spacing.md }}>
          <Field
            style={{ fontSize: 20, minHeight: 64 }}
            placeholder="฿ 0"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <View style={{ flexDirection: "row", gap: Spacing.sm }}>
            <Field
              style={{ flex: 1, minWidth: 0 }}
              placeholder="YYYY-MM-DD"
              value={day}
              onChangeText={setDay}
              autoCorrect={false}
            />
            <Field
              style={{ flex: 1.4, minWidth: 0 }}
              placeholder={t("note")}
              maxLength={120}
              value={note}
              onChangeText={setNote}
            />
          </View>
          {!isValidDay(day) ? (
            <AppText variant="caption" color={c.danger}>
              {t("date_format")}
            </AppText>
          ) : null}
          <View style={{ marginTop: Spacing.xs }}>
            <Button
              label={t("save")}
              icon="plus"
              onPress={save}
              loading={add.isPending}
              disabled={!valid}
            />
          </View>
        </View>
      </Card>

      <Card tone="accent" index={2}>
        <AppText weight="semibold" style={{ marginBottom: Spacing.xs }}>
          {t("split_title")}
        </AppText>
        <AppText muted>{t("split_body")}</AppText>
      </Card>

      <SectionTitle
        title={t("recent")}
        right={
          money.data?.length ? (
            <AppText variant="caption">{t("hold_delete")}</AppText>
          ) : undefined
        }
      />
      <QueryState loading={money.isLoading} error={money.error} />
      {money.data?.length ? (
        money.data.map((e) => {
          const k = kindOf(e.kind);
          const tn = tint(e.kind);
          return (
            <PressableScale
              key={e.id}
              scaleTo={0.98}
              onLongPress={() =>
                confirmDelete(
                  e.id,
                  `${t(k.label)} ${baht(e.amount)} · ${e.day}`,
                )
              }
              style={[styles.entry, { backgroundColor: c.surface }]}
            >
              <View style={[styles.entryIcon, { backgroundColor: tn.bg }]}>
                <Icon name={k.icon} size={20} color={tn.fg} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText weight="medium" numberOfLines={1}>
                  {t(k.label)}
                  {e.note ? ` · ${e.note}` : ""}
                </AppText>
                <AppText variant="caption">
                  {isValidDay(e.day) ? short(parseDay(e.day)) : e.day}
                </AppText>
              </View>
              <AppText
                weight="semibold"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {e.kind === "nw" ? "" : "+"}
                {baht(e.amount)}
              </AppText>
            </PressableScale>
          );
        })
      ) : (
        <Card tone="muted">
          <AppText muted>{t("empty_money")}</AppText>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  entry: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    paddingRight: Spacing.lg,
    borderRadius: Radius.pill,
    marginBottom: Spacing.sm,
  },
  entryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});
