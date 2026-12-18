import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { OfflineBanner } from '@/src/components/common/OfflineBanner';
import { LanguageProvider } from '@/src/i18n/LanguageContext';
import { AuthProvider, useAuth } from '@/src/hooks/useAuth';
import { ProfileProvider } from '@/src/hooks/useProfiles';

export const unstable_settings = {
  initialRouteName: 'welcome',
};

// Atur navigasi utama beserta redirect otomatis berdasarkan status login/tamu.
function RootNavigation() {
  const { isAuthenticated, isGuest, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup =
      segments[0] === 'welcome' ||
      segments[0] === 'login' ||
      segments[0] === 'register' ||
      segments[0] === 'forgot-password' ||
      segments[0] === 'auth';

    if (!isAuthenticated && !isGuest) {
      if (!inAuthGroup) {
        router.replace('/welcome');
      }
    } else if (isAuthenticated && !isGuest) {
      // Allow reviewing /welcome without aggressive forced redirect to tabs
      const shouldRedirectToTabs =
        segments[0] === 'login' ||
        segments[0] === 'register' ||
        segments[0] === 'forgot-password' ||
        segments[0] === 'auth';

      if (shouldRedirectToTabs) {
        router.replace('/');
      }
    }
  }, [isAuthenticated, isGuest, isLoading, segments, router]);

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F8FAFC',
        }}
      >
        <ActivityIndicator size="large" color="#059669" />
      </View>
    );
  }

  // Kunci layar utama ke portrait, kecuali modal scanner yang mendukung rotasi penuh.
  return (
    <Stack screenOptions={{ headerShown: false, orientation: 'portrait_up' }}>
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="scanner"
        options={{
          presentation: 'fullScreenModal',
          animation: 'slide_from_bottom',
          headerShown: false,
          orientation: 'all',
        }}
      />
      <Stack.Screen name="settings" options={{ headerShown: false }} />
      <Stack.Screen name="auth" options={{ headerShown: false }} />
      <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
    </Stack>
  );
}

// Bungkus seluruh aplikasi dengan provider tema, bahasa, autentikasi, profil, dan banner offline.
export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <SafeAreaProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <LanguageProvider>
            <AuthProvider>
              <ProfileProvider>
                <RootNavigation />
                <OfflineBanner />
                <StatusBar style="auto" />
              </ProfileProvider>
            </AuthProvider>
          </LanguageProvider>
        </GestureHandlerRootView>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
