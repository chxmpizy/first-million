import { IBMPlexSansThai_400Regular } from '@expo-google-fonts/ibm-plex-sans-thai/400Regular';
import { IBMPlexSansThai_500Medium } from '@expo-google-fonts/ibm-plex-sans-thai/500Medium';
import { IBMPlexSansThai_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-thai/600SemiBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { ReviewReminderSync } from '@/components/review-reminder-sync';
import { TaskReminderSync } from '@/components/task-reminder-sync';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/lib/auth';
import { I18nProvider } from '@/lib/i18n';
import { clearLocalUserData } from '@/lib/local-data';
import { configurePurchases, logOutPurchases } from '@/lib/purchases';
import { useSettings } from '@/lib/queries';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  );
  return (
    <I18nProvider>
      <QueryClientProvider client={client}>
        <AuthProvider>
          <RootNavigator client={client} />
        </AuthProvider>
      </QueryClientProvider>
    </I18nProvider>
  );
}

function RootNavigator({ client }: { client: QueryClient }) {
  const { session, ready: authReady } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    IBMPlexSansThai_400Regular,
    IBMPlexSansThai_500Medium,
    IBMPlexSansThai_600SemiBold,
  });
  const settings = useSettings(!!session);
  // first run: setup comes before the tabs (skipped if migration 0003 hasn't been run yet)
  const needsSetup = !!settings.data && !settings.data.onboarded && settings.data.hasOnboardingColumns;
  // if fonts fail to load, carry on with the system font
  const ready = authReady && (fontsLoaded || !!fontError) && (!session || !settings.isLoading);
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = Colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // RevenueCat knows the user by their Supabase id (no-op without RC keys, in Expo Go and on web)
  const userId = session?.user.id;
  useEffect(() => {
    if (userId) configurePurchases(userId);
  }, [userId]);

  // ล้าง cache เมื่อออกจากระบบ. Every way a session ends (sign-out, account deletion, a revoked
  // refresh token) also forgets per-user phone data: notifications, setup prefill, RevenueCat user.
  // Wait for authReady: the session is null for a moment at launch before it is read from storage.
  useEffect(() => {
    if (!session) client.clear();
    if (authReady && !session) {
      logOutPurchases();
      clearLocalUserData();
    }
  }, [session, authReady, client]);

  if (!ready) return null;

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, background: c.background, card: c.surface, text: c.text, primary: c.primary, border: c.border },
      }}>
      <StatusBar style="auto" />
      {session && !needsSetup ? (
        <>
          <TaskReminderSync />
          <ReviewReminderSync />
        </>
      ) : null}
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Protected guard={!!session && !needsSetup}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="plan-ready" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="task" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="coach" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="paywall" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="profile" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack.Protected>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
