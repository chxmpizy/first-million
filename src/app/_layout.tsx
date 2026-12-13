import { Prompt_400Regular } from '@expo-google-fonts/prompt/400Regular';
import { Prompt_500Medium } from '@expo-google-fonts/prompt/500Medium';
import { Prompt_500Medium_Italic } from '@expo-google-fonts/prompt/500Medium_Italic';
import { Prompt_600SemiBold } from '@expo-google-fonts/prompt/600SemiBold';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/lib/auth';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <RootNavigator client={client} />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootNavigator({ client }: { client: QueryClient }) {
  const { session, ready: authReady } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    Prompt_400Regular,
    Prompt_500Medium,
    Prompt_500Medium_Italic,
    Prompt_600SemiBold,
  });
  // ถ้าโหลดฟอนต์ไม่ได้ ก็เปิดแอปต่อด้วยฟอนต์ของระบบ
  const ready = authReady && (fontsLoaded || !!fontError);
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = Colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // ล้าง cache เมื่อออกจากระบบ
  useEffect(() => {
    if (!session) client.clear();
  }, [session, client]);

  if (!ready) return null;

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, background: c.background, card: c.surface, text: c.text, primary: c.primary, border: c.border },
      }}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
