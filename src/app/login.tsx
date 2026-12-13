import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, CheckCircle, Field, Icon } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { ThemeOverride, useTheme } from '@/hooks/use-theme';
import { supabase, supabaseConfigured } from '@/lib/supabase';

const PREVIEW = [
  { label: 'ทักลูกค้า 5 คน', time: '18:30', done: true },
  { label: 'Deep work 60 นาที', time: '06:15', done: true },
  { label: '10,000 บาทแรก', time: 'เป้าย่อย', done: false },
];

/** แอปนี้ใช้คนเดียว: ไม่มีปุ่มสมัคร สร้างบัญชีใน Supabase Dashboard (Authentication → Users) */
export default function LoginScreen() {
  const c = useTheme();
  // ส่วนล่างเป็นสีเข้มเสมอ ใช้สีชุดมืดให้ตัวหนังสืออ่านง่าย
  const d = Colors.dark;
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (err) setError(err.message === 'Invalid login credentials' ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : err.message);
  }

  const field = { backgroundColor: c.inverseSoft, color: c.onInverse };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.inverse }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + Spacing.xl }}>
        <View style={styles.inner}>
          {/* ภาพประกอบด้านบน */}
          <Animated.View
            entering={FadeInDown.duration(500)}
            style={[styles.hero, { backgroundColor: c.background, paddingTop: insets.top + Spacing.xl }]}>
            {PREVIEW.map((p, i) => (
              <View
                key={p.label}
                style={[
                  styles.previewRow,
                  { backgroundColor: c.surface, marginLeft: i * 18, transform: [{ rotate: `${(i - 1) * -2}deg` }] },
                ]}>
                <View style={[styles.previewIcon, { backgroundColor: i === 2 ? c.accent : c.background }]}>
                  <Icon name={i === 2 ? 'goals' : i === 0 ? 'sparkles' : 'clock'} size={18} color={i === 2 ? c.onAccent : c.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText weight="medium">{p.label}</AppText>
                  <AppText variant="caption">{p.time}</AppText>
                </View>
                <CheckCircle checked={p.done} />
              </View>
            ))}
          </Animated.View>

          <Animated.View entering={FadeInUp.duration(500).delay(120)} style={styles.bottom}>
            <AppText variant="display" color={d.text} style={{ fontSize: 38, lineHeight: 52 }}>
              ล้านแรก{'\n'}ก่อน{' '}
              <AppText variant="display" color={d.text} style={{ fontFamily: Fonts.italic, fontSize: 38, lineHeight: 52 }}>
                อายุ 24
              </AppText>
            </AppText>
            <AppText color={d.textSecondary} style={{ marginTop: Spacing.sm, marginBottom: Spacing.xl }}>
              ทีละวัน ทีละสัปดาห์ · ติ๊กกิจวัตร ดูความคืบหน้า และบันทึกเงินที่เข้ามา
            </AppText>

            {!supabaseConfigured ? (
              <View style={[styles.notice, { backgroundColor: c.inverseSoft }]}>
                <AppText weight="semibold" color={d.text}>
                  ยังไม่ได้ตั้งค่า Supabase
                </AppText>
                <AppText variant="caption" color={d.textSecondary} style={{ marginTop: Spacing.xs }}>
                  คัดลอก .env.example เป็น .env แล้วใส่ EXPO_PUBLIC_SUPABASE_URL กับ EXPO_PUBLIC_SUPABASE_KEY
                  จากนั้นรีสตาร์ต npx expo start -c (ดูขั้นตอนใน README.md)
                </AppText>
              </View>
            ) : (
              <View style={{ gap: Spacing.sm }}>
                <Field
                  style={field}
                  placeholder="อีเมล"
                  placeholderTextColor={d.textSecondary}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Field
                  style={field}
                  placeholder="รหัสผ่าน"
                  placeholderTextColor={d.textSecondary}
                  secureTextEntry
                  autoComplete="current-password"
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={signIn}
                />
                {error ? <AppText color={d.danger}>{error}</AppText> : null}
                <View style={{ marginTop: Spacing.sm }}>
                  {/* ปุ่มบนพื้นเข้มเป็นสีขาว: ใช้สีชุดมืด */}
                  <ThemeOverride scheme="dark">
                    <Button label="เข้าสู่ระบบ" icon="arrowRight" onPress={signIn} loading={loading} disabled={!email || !password} />
                  </ThemeOverride>
                </View>
                <AppText variant="caption" color={d.textSecondary} style={{ textAlign: 'center', marginTop: Spacing.sm }}>
                  ใช้อีเมลและรหัสผ่านที่สร้างไว้ใน Supabase → Authentication → Users
                </AppText>
              </View>
            )}
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  inner: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  hero: {
    borderBottomLeftRadius: Radius.lg + 12,
    borderBottomRightRadius: Radius.lg + 12,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.pill,
    maxWidth: 320,
  },
  previewIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  bottom: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xxl },
  notice: { borderRadius: Radius.md, padding: Spacing.lg },
});
