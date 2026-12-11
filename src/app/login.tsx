import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Card } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supabase, supabaseConfigured } from '@/lib/supabase';

/** แอปนี้ใช้คนเดียว: ไม่มีปุ่มสมัคร สร้างบัญชีใน Supabase Dashboard แล้วปิด sign up */
export default function LoginScreen() {
  const c = useTheme();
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

  const input = [styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.surface }];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: c.background }}>
      <View style={[styles.wrap, { paddingTop: insets.top + Spacing.xxl }]}>
        <AppText variant="title">First Million</AppText>
        <AppText muted style={{ marginBottom: Spacing.xl }}>ล้านแรกก่อน 24 · ทีละวัน ทีละสัปดาห์</AppText>

        {!supabaseConfigured ? (
          <Card tone="muted">
            <AppText variant="heading">ยังไม่ได้ตั้งค่า Supabase</AppText>
            <AppText muted style={{ marginTop: Spacing.sm }}>
              คัดลอก .env.example เป็น .env แล้วใส่ EXPO_PUBLIC_SUPABASE_URL กับ EXPO_PUBLIC_SUPABASE_KEY
              จากนั้นรีสตาร์ต npx expo start (ดูขั้นตอนใน README.md)
            </AppText>
          </Card>
        ) : (
          <View style={{ gap: Spacing.md }}>
            <TextInput
              style={input}
              placeholder="อีเมล"
              placeholderTextColor={c.textSecondary}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={input}
              placeholder="รหัสผ่าน"
              placeholderTextColor={c.textSecondary}
              secureTextEntry
              autoComplete="current-password"
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={signIn}
            />
            {error ? <AppText style={{ color: c.danger }}>{error}</AppText> : null}
            <Button label="เข้าสู่ระบบ" onPress={signIn} loading={loading} disabled={!email || !password} />
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: Spacing.xl, maxWidth: 480, width: '100%', alignSelf: 'center' },
  input: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, minHeight: 50, fontSize: 16 },
});
