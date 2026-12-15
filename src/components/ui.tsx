import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { useEffect, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, {
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BottomTabInset,
  MaxContentWidth,
  Radius,
  Spacing,
  type ThemeColors,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useI18n } from "@/lib/i18n";

/* ---------- ไอคอน (SF Symbols บน iOS, Material Symbols บน Android/เว็บ) ---------- */

const ICONS = {
  home: ["house.fill", "home"],
  weeks: ["checklist", "checklist"],
  goals: ["flag.fill", "flag"],
  money: ["banknote.fill", "payments"],
  plan: ["map.fill", "map"],
  check: ["checkmark", "check"],
  chevronDown: ["chevron.down", "expand_more"],
  chevronRight: ["chevron.right", "chevron_right"],
  arrowOut: ["arrow.up.right", "arrow_outward"],
  arrowRight: ["arrow.right", "arrow_forward"],
  arrowLeft: ["arrow.left", "arrow_back"],
  minus: ["minus", "remove"],
  heart: ["heart.fill", "favorite"],
  sun: ["sunrise.fill", "wb_twilight"],
  moon: ["moon.fill", "bedtime"],
  calendarWeek: ["calendar.badge.clock", "event_repeat"],
  flame: ["flame.fill", "local_fire_department"],
  clock: ["clock", "schedule"],
  calendar: ["calendar", "calendar_month"],
  hourglass: ["hourglass", "hourglass_empty"],
  sparkles: ["sparkles", "auto_awesome"],
  logout: ["rectangle.portrait.and.arrow.right", "logout"],
  plus: ["plus", "add"],
  wallet: ["wallet.bifold.fill", "account_balance_wallet"],
  chart: ["chart.bar.fill", "bar_chart"],
  shield: ["shield.lefthalf.filled", "shield"],
  chat: ["bubble.left.fill", "chat"],
  laptop: ["laptopcomputer", "laptop_mac"],
  book: ["book.fill", "menu_book"],
  walk: ["figure.walk", "directions_walk"],
  leaf: ["leaf.fill", "eco"],
  edit: ["pencil", "edit"],
  trash: ["trash", "delete"],
  close: ["xmark", "close"],
  globe: ["globe", "language"],
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 22,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const c = useTheme();
  const [ios, md] = ICONS[name];
  return (
    <SymbolView
      name={{ ios, android: md, web: md }}
      size={size}
      tintColor={color ?? c.text}
      weight="medium"
      fallback={<View style={{ width: size, height: size }} />}
    />
  );
}

/* ---------- ตัวอักษร ---------- */

type Variant =
  | "display"
  | "title"
  | "heading"
  | "body"
  | "caption"
  | "label"
  | "number";
type Weight = "regular" | "medium" | "semibold";

/** size, weight, letter spacing (English only; Thai looks best at 0) */
const TYPE: Record<Variant, { size: number; weight: Weight; ls: number }> = {
  display: { size: 32, weight: "semibold", ls: -1.1 },
  title: { size: 26, weight: "semibold", ls: -0.7 },
  heading: { size: 17, weight: "semibold", ls: -0.2 },
  body: { size: 15, weight: "regular", ls: -0.1 },
  caption: { size: 13, weight: "regular", ls: 0 },
  label: { size: 13, weight: "medium", ls: 0 },
  number: { size: 34, weight: "semibold", ls: -1.2 },
};

/** Font family + line height for the current language */
export function useType() {
  const { lang, font } = useI18n();
  return (variant: Variant, weight?: Weight): TextStyle => {
    const v = TYPE[variant];
    return {
      fontFamily: font[weight ?? v.weight],
      fontSize: v.size,
      // Thai needs room for marks above and below the line
      lineHeight: Math.round(v.size * (lang === "th" ? 1.55 : 1.3)),
      letterSpacing: lang === "th" ? 0 : v.ls,
    };
  };
}

export function AppText({
  variant = "body",
  muted,
  weight,
  color,
  style,
  ...rest
}: TextProps & {
  variant?: Variant;
  muted?: boolean;
  weight?: Weight;
  color?: string;
}) {
  const c = useTheme();
  const type = useType();
  return (
    <Text
      style={[
        type(variant, weight),
        variant === "number" && { fontVariant: ["tabular-nums"] },
        {
          color:
            color ??
            (muted || variant === "caption" ? c.textSecondary : c.text),
        },
        style,
      ]}
      {...rest}
    />
  );
}

/* ---------- ปุ่มกดแล้วยุบนุ่มๆ ---------- */

export function PressableScale({
  children,
  style,
  haptic,
  scaleTo = 0.96,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: Omit<PressableProps, "style" | "children"> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
  scaleTo?: number;
}) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  // ค่าที่กำหนดขนาดในแถว/คอลัมน์ต้องอยู่ที่ตัวนอก
  const { flex, alignSelf, flexGrow, flexShrink, flexBasis, ...inner } =
    StyleSheet.flatten(style) ?? {};
  return (
    <Pressable
      {...rest}
      style={{ flex, alignSelf, flexGrow, flexShrink, flexBasis }}
      onPressIn={(e) => {
        s.value = withTiming(scaleTo, { duration: 90 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.value = withSpring(1, { damping: 14, stiffness: 260 });
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
    >
      <Animated.View style={[inner, flex !== undefined && styles.fillOuter, a]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/* ---------- หน้าจอ ---------- */

export function Screen({
  title,
  subtitle,
  header,
  right,
  children,
}: {
  title?: string;
  subtitle?: string;
  /** ใช้แทนหัวข้อปกติ */
  header?: ReactNode;
  /** ปุ่มวงกลมมุมขวาบน */
  right?: ReactNode;
  children: ReactNode;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.lg,
        paddingBottom: insets.bottom + BottomTabInset + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      <View style={styles.content}>
        {header ?? (
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              {title ? <AppText variant="title">{title}</AppText> : null}
              {subtitle ? (
                <AppText muted style={{ marginTop: 2 }}>
                  {subtitle}
                </AppText>
              ) : null}
            </View>
            {right}
          </View>
        )}
        {children}
      </View>
    </ScrollView>
  );
}

/* ---------- การ์ด ---------- */

export type Tone = "surface" | "inverse" | "accent" | "muted" | "success";

export function toneColors(c: ThemeColors, tone: Tone) {
  switch (tone) {
    case "inverse":
      return {
        bg: c.inverse,
        fg: c.onInverse,
        sub: c.inverseMuted,
        track: c.inverseSoft,
      };
    case "accent":
      return {
        bg: c.accentSoft,
        fg: c.text,
        sub: c.textSecondary,
        track: c.surface,
      };
    case "success":
      return {
        bg: c.successSoft,
        fg: c.text,
        sub: c.textSecondary,
        track: c.surface,
      };
    case "muted":
      return {
        bg: c.surfaceMuted,
        fg: c.text,
        sub: c.textSecondary,
        track: c.surface,
      };
    default:
      return {
        bg: c.surface,
        fg: c.text,
        sub: c.textSecondary,
        track: c.surfaceMuted,
      };
  }
}

export function Card({
  children,
  style,
  tone = "surface",
  index = 0,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: Tone;
  /** ลำดับการ์ด ใช้หน่วงแอนิเมชันตอนเปิดหน้า */
  index?: number;
}) {
  const c = useTheme();
  return (
    <Animated.View
      entering={FadeInDown.duration(380).delay(Math.min(index, 8) * 50)}
      layout={LinearTransition.duration(240)}
      style={[styles.card, { backgroundColor: toneColors(c, tone).bg }, style]}
    >
      {children}
    </Animated.View>
  );
}

/* ---------- ปุ่มวงกลม ---------- */

export function IconButton({
  icon,
  onPress,
  label,
  tone = "surface",
  size = 48,
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
  tone?: "surface" | "inverse" | "primary" | "accent";
  size?: number;
}) {
  const c = useTheme();
  const bg =
    tone === "primary"
      ? c.primary
      : tone === "inverse"
        ? c.inverseSoft
        : tone === "accent"
          ? c.accent
          : c.surface;
  const fg =
    tone === "primary"
      ? c.onPrimary
      : tone === "inverse"
        ? c.onInverse
        : tone === "accent"
          ? c.onAccent
          : c.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      haptic
      scaleTo={0.9}
      style={[
        styles.iconButton,
        { width: size, height: size, backgroundColor: bg },
      ]}
    >
      <Icon name={icon} size={size * 0.42} color={fg} />
    </PressableScale>
  );
}

/* ---------- ชิป ---------- */

export function Chip({
  label,
  selected,
  onPress,
  tone = "surface",
  style,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: "surface" | "success" | "accent" | "inverse";
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const bg = selected
    ? c.primary
    : tone === "success"
      ? c.successSoft
      : tone === "accent"
        ? c.accentSoft
        : tone === "inverse"
          ? c.inverseSoft
          : c.surface;
  const fg = selected
    ? c.onPrimary
    : tone === "success"
      ? c.success
      : tone === "accent"
        ? c.onAccent
        : tone === "inverse"
          ? c.onInverse
          : c.text;
  const body = (
    <AppText variant="label" color={fg} numberOfLines={1}>
      {label}
    </AppText>
  );
  if (!onPress)
    return (
      <View style={[styles.chip, { backgroundColor: bg }, style]}>{body}</View>
    );
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      haptic
      style={[styles.chip, { backgroundColor: bg }, style]}
    >
      {body}
    </PressableScale>
  );
}

/* ---------- แถบความคืบหน้า ---------- */

export function ProgressBar({
  value,
  color,
  track,
  height = 10,
}: {
  value: number;
  color?: string;
  track?: string;
  height?: number;
}) {
  const c = useTheme();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const w = useSharedValue(pct);
  useEffect(() => {
    w.value = withTiming(pct, { duration: 500 });
  }, [pct, w]);
  const a = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View
      style={{
        height,
        borderRadius: height,
        backgroundColor: track ?? c.surfaceMuted,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={[
          {
            height: "100%",
            borderRadius: height,
            backgroundColor: color ?? c.primary,
          },
          a,
        ]}
      />
    </View>
  );
}

/* ---------- ช่องติ๊ก ---------- */

export function CheckCircle({
  checked,
  size = 28,
}: {
  checked: boolean;
  size?: number;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: checked ? 0 : 1.5,
        borderColor: c.border,
        backgroundColor: checked ? c.accent : "transparent",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {checked ? (
        <Icon name="check" size={size * 0.55} color={c.onAccent} />
      ) : null}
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
  tile,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
  hint?: string;
  /** ป้ายเล็กด้านหน้า เช่น ช่วงเวลา */
  leading?: string;
  last?: boolean;
  /** แสดงเป็นแผ่นมนแยกแต่ละแถว */
  tile?: boolean;
}) {
  const c = useTheme();
  return (
    <PressableScale
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      haptic
      scaleTo={0.98}
      onPress={onToggle}
      style={[
        styles.row,
        tile
          ? {
              backgroundColor: c.surface,
              borderRadius: Radius.md,
              padding: Spacing.md,
              marginBottom: Spacing.sm,
            }
          : {
              borderBottomColor: c.border,
              borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
            },
      ]}
    >
      <View style={{ flex: 1, gap: 4 }}>
        {leading ? (
          <View
            style={[
              styles.leading,
              { backgroundColor: checked ? c.accentSoft : c.background },
            ]}
          >
            <AppText
              variant="label"
              color={checked ? c.onAccent : c.textSecondary}
            >
              {leading}
            </AppText>
          </View>
        ) : null}
        <AppText
          weight="medium"
          style={
            checked
              ? { color: c.textSecondary, textDecorationLine: "line-through" }
              : undefined
          }
        >
          {title}
        </AppText>
        {hint ? <AppText variant="caption">{hint}</AppText> : null}
      </View>
      <CheckCircle checked={checked} />
    </PressableScale>
  );
}

/* ---------- ตัวเลขสรุป ---------- */

export function Stat({
  label,
  value,
  color,
  sub,
}: {
  label: string;
  value: string;
  color?: string;
  sub?: string;
}) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <AppText
        variant="heading"
        weight="semibold"
        color={color}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </AppText>
      <AppText variant="caption" color={sub}>
        {label}
      </AppText>
    </View>
  );
}

/* ---------- ปุ่ม ---------- */

export function Button({
  label,
  onPress,
  kind = "primary",
  loading,
  disabled,
  icon,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary" | "danger";
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
}) {
  const c = useTheme();
  const type = useType();
  const bg = kind === "primary" ? c.primary : c.surface;
  const fg =
    kind === "primary" ? c.onPrimary : kind === "danger" ? c.danger : c.text;
  return (
    <PressableScale
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      haptic
      style={[
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          <Text style={[type("body", "medium"), { color: fg, fontSize: 16 }]}>
            {label}
          </Text>
          {icon ? <Icon name={icon} size={18} color={fg} /> : null}
        </>
      )}
    </PressableScale>
  );
}

/* ---------- ช่องกรอก ---------- */

export function Field({
  style,
  ...rest
}: TextInputProps & { style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  const type = useType();
  return (
    <TextInput
      placeholderTextColor={c.textSecondary}
      style={[
        type("body"),
        styles.field,
        { backgroundColor: c.background, color: c.text },
        style,
      ]}
      {...rest}
    />
  );
}

/* ---------- ตัวเลือกแบบแบ่งช่อง ---------- */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = useTheme();
  return (
    <View style={[styles.segment, { backgroundColor: c.background }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <PressableScale
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            haptic
            style={[styles.segItem, on && { backgroundColor: c.primary }]}
          >
            <AppText variant="label" color={on ? c.onPrimary : c.textSecondary}>
              {o.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

/* ---------- หัวข้อส่วน ---------- */

export function SectionTitle({
  title,
  right,
}: {
  title: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <AppText variant="heading" weight="semibold" style={{ flex: 1 }}>
        {title}
      </AppText>
      {right}
    </View>
  );
}

/* ---------- สถานะโหลด / error ---------- */

export function QueryState({
  loading,
  error,
}: {
  loading: boolean;
  error: Error | null;
}) {
  const c = useTheme();
  const { t } = useI18n();
  if (loading)
    return (
      <ActivityIndicator
        color={c.text}
        style={{ marginVertical: Spacing.lg }}
      />
    );
  if (error)
    return (
      <Card tone="muted">
        <AppText color={c.danger}>
          {t("load_failed", { e: error.message })}
        </AppText>
      </Card>
    );
  return null;
}

const styles = StyleSheet.create({
  fillOuter: { flexGrow: 0, flexShrink: 0, flexBasis: "auto" },
  content: { width: "100%", maxWidth: MaxContentWidth, alignSelf: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  card: {
    borderRadius: Radius.lg,
    padding: Spacing.lg + 4,
    marginBottom: Spacing.md,
  },
  iconButton: {
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  chip: {
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    alignSelf: "flex-start",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  leading: {
    alignSelf: "flex-start",
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  button: {
    minHeight: 54,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  field: {
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 52,
    fontSize: 16,
  },
  segment: {
    flexDirection: "row",
    borderRadius: Radius.pill,
    padding: 4,
    gap: 4,
  },
  segItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
  section: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
});
