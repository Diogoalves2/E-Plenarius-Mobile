import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SplashIntro } from '@/components/SplashIntro';
import * as Updates from 'expo-updates';
import { useBrandFonts } from '@/lib/fonts';
import { usePresidingRoute } from '@/hooks/usePresidingRoute';

function RootGuard() {
  const { user, loading, chamberSlug } = useAuth();
  const { colors: C } = useTheme();
  const segments = useSegments();
  const router = useRouter();
  const [splashDone, setSplashDone] = useState(false);
  usePresidingRoute();

  useEffect(() => {
    if (!splashDone || loading) return;
    const inAuth = segments[0] === '(auth)';
    const currentScreen = (segments as string[])[1];

    if (!user) {
      if (!chamberSlug && currentScreen !== 'setup') {
        router.replace('/(auth)/setup');
      } else if (chamberSlug && (!inAuth || currentScreen === 'setup')) {
        router.replace('/(auth)/login');
      }
      return;
    }

    if (user && inAuth) {
      if (user.role === 'presidente' || user.role === 'vice_presidente') router.replace('/(presidente)');
      else router.replace('/(tabs)');
    }
  }, [user, loading, chamberSlug, segments, splashDone]);

  if (!splashDone || loading) {
    return <SplashIntro onFinish={() => setSplashDone(true)} />;
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(presidente)" />
      <Stack.Screen name="leitor" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}

/**
 * Atualização aplicada já na abertura: baixa e recarrega o app sozinho, em vez de esperar a
 * próxima vez que for aberto. Só nos primeiros 15 s (abertura/splash), nunca no meio de uma votação.
 */
function useApplyUpdateOnLaunch() {
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    const startedAt = Date.now();
    (async () => {
      try {
        const check = await Updates.checkForUpdateAsync();
        if (!check.isAvailable) return;
        const fetched = await Updates.fetchUpdateAsync();
        if (fetched.isNew && Date.now() - startedAt < 15_000) await Updates.reloadAsync();
      } catch { /* sem rede: segue com a versão atual e tenta na próxima abertura */ }
    })();
  }, []);
}

export default function RootLayout() {
  useApplyUpdateOnLaunch();
  useBrandFonts(); // começa a carregar a Inter já na abertura (títulos das telas)
  return (
    <AuthProvider>
      <ThemeProvider>
        <StatusBar hidden />
        <RootGuard />
      </ThemeProvider>
    </AuthProvider>
  );
}
