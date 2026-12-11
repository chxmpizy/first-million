import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/* ---------- ตัวอักษร ---------- */

type Variant = 'title' | 'heading' | 'body' | 'caption' | 'number';

export function AppText({
  variant = 'body',
  muted,
  style,
  ...rest
}: TextProps & { variant?: Variant; muted?: boolean }) {
  const c = useTheme();
  return (
    <Text
      style={[styles[variant], { color: muted || variant === 'caption' ? c.textSecondary : c.text }, style]}
      {...rest}
    />
  );
}

/* ---------- หน้าจอ ---------- */

export function Screen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{
        // บนเว็บ แถบแท็บลอยอยู่ด้านบน จึงเว้นที่ให้
        paddingTop: insets.top + Spacing.lg + (Platform.OS === 'web' ? 64 : 0),
        paddingBottom: insets.bottom + BottomTabInset + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}>
      <View style={styles.content}>
        <View style={{ marginBottom: Spacing.lg }}>
          <AppText variant="title">{title}</AppText>
          {subtitle ? <AppText muted style={{ marginTop: Spacing.xs }}>{subtitle}</AppText> : null}
        </View>
        {children}
      </View>
    </ScrollView>
  );
}

/* ---------- การ์ด ---------- */

export function Card({
  children,
  style,
  tone = 'surface',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'surface' | 'primary' | 'muted';
}) {
  const c = useTheme();
  const bg = tone === 'primary' ? c.primarySoft : tone === 'muted' ? c.surfaceMuted : c.surface;
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: bg, borderColor: tone === 'surface' ? c.border : 'transparent' },
        style,
      ]}>
      {children}
    </View>
  );
}

/* ---------- แถบความคืบหน้า ---------- */

export function ProgressBar({ value, color, height = 8 }: { value: number; color?: string; height?: number }) {
  const c = useTheme();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={{ height, borderRadius: height, backgroundColor: c.surfaceMuted, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: height, backgroundColor: color ?? c.primary }} />
    </View>
  );
}

/* ---------- แถวเช็กลิสต์ ---------- */

export function CheckRow({
  checked,
  onToggle,
  title,
  hint,
  leading,
  last,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
  hint?: string;
  leading?: string;
  last?: boolean;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onToggle();
      }}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: c.border, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, opacity: pressed ? 0.6 : 1 },
      ]}>
      <View
        style={[
          styles.box,
          { borderColor: checked ? c.primary : c.textSecondary, backgroundColor: checked ? c.primary : 'transparent' },
        ]}>
        {checked ? <Text style={{ color: c.onPrimary, fontSize: 14, fontWeight: '700' }}>✓</Text> : null}
      </View>
      {leading ? (
        <AppText style={[styles.leading, { color: c.primary }]}>{leading}</AppText>
      ) : null}
      <View style={{ flex: 1 }}>
        <AppText style={checked ? { color: c.textSecondary, textDecorationLine: 'line-through' } : undefined}>
          {title}
        </AppText>
        {hint ? <AppText variant="caption">{hint}</AppText> : null}
      </View>
    </Pressable>
  );
}

/* ---------- ตัวเลขสรุป ---------- */

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <AppText variant="heading" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}

/* ---------- ปุ่ม ---------- */

export function Button({
  label,
  onPress,
  kind = 'primary',
  loading,
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
}) {
  const c = useTheme();
  const bg = kind === 'primary' ? c.primary : 'transparent';
  const fg = kind === 'primary' ? c.onPrimary : kind === 'danger' ? c.danger : c.primary;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.75 : 1 },
        kind !== 'primary' && { borderWidth: 1, borderColor: c.border },
      ]}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

/* ---------- สถานะโหลด / error ---------- */

export function QueryState({ loading, error }: { loading: boolean; error: Error | null }) {
  const c = useTheme();
  if (loading) return <ActivityIndicator color={c.primary} style={{ marginVertical: Spacing.lg }} />;
  if (error)
    return (
      <Card tone="muted" style={{ marginBottom: Spacing.lg }}>
        <AppText style={{ color: c.danger }}>โหลดข้อมูลไม่สำเร็จ: {error.message}</AppText>
      </Card>
    );
  return null;
}

const styles = StyleSheet.create({
  title: { fontSize: 30, lineHeight: 38, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24 },
  caption: { fontSize: 13, lineHeight: 19 },
  number: { fontSize: 36, lineHeight: 44, fontWeight: '700', fontVariant: ['tabular-nums'] },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  card: { borderRadius: Radius.lg, padding: Spacing.lg, borderWidth: StyleSheet.hairlineWidth, marginBottom: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, paddingVertical: Spacing.md },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  leading: { width: 64, fontWeight: '600', fontVariant: ['tabular-nums'] },
  button: { minHeight: 48, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.lg },
  buttonText: { fontSize: 16, fontWeight: '600' },
});
