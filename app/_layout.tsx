import { useEffect } from 'react';
import { View, Text } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useThemeStore } from '@/stores/themeStore';
import { useAuthStore, isOwnAuthChange } from '@/stores/authStore';
import { ToastContainer } from '@/components/common/ToastContainer';
import { authService } from '@/services/authService';
import { IS_MOCK_MODE } from '@/lib/supabase';

export default function RootLayout() {
  const { theme, colors, loadTheme } = useThemeStore();
  const { initialize } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    loadTheme();
    initialize();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = authService.onAuthStateChange((nextUserId) => {
      // Events caused by the app's own sign-in/sign-up/sign-out are handled there.
      if (isOwnAuthChange()) return;
      if (timer) clearTimeout(timer);
      const store = useAuthStore.getState();
      // A session that expires while the app is open (refresh token rejected)
      // only surfaces as SIGNED_OUT: clear it and return to the login screen.
      const activeSessionEnded = nextUserId === null && store.userId !== null;
      if (store.sessionChanged(nextUserId)) {
        // Supabase holds its auth lock during callbacks; defer API reads.
        timer = setTimeout(() => { void initialize(); }, 0);
      } else if (activeSessionEnded) {
        router.replace('/auth/login');
      }
    });
    return () => { subscription.unsubscribe(); if (timer) clearTimeout(timer); };
  }, [initialize, loadTheme, router]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      {IS_MOCK_MODE && <Text style={{ padding: 10, color: colors.text, backgroundColor: colors.surface }}>
        Demo mode — changes reset when you reload. No cloud account is connected.
      </Text>}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/register" />
        <Stack.Screen name="onboarding/index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="lesson/[id]"
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="module/[id]"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="quiz/[moduleId]"
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      <ToastContainer />
    </View>
  );
}
