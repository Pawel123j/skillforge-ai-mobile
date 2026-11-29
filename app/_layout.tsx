import { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useThemeStore } from '@/stores/themeStore';
import { useAuthStore } from '@/stores/authStore';
import { ToastContainer } from '@/components/common/ToastContainer';
import { authService } from '@/services/authService';

export default function RootLayout() {
  const { theme, colors, loadTheme } = useThemeStore();
  const { initialize } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    loadTheme();
    initialize();
    // A session that expires while the app is open (refresh token rejected)
    // only surfaces as SIGNED_OUT; return the user to the login screen.
    const subscription = authService.onAuthStateChange((nextUserId) => {
      if (nextUserId === null && useAuthStore.getState().sessionEnded()) {
        router.replace('/auth/login');
      }
    });
    return () => subscription.unsubscribe();
  }, [initialize, loadTheme, router]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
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
        <Stack.Screen name="+not-found" />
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
      </Stack>
      <ToastContainer />
    </View>
  );
}
