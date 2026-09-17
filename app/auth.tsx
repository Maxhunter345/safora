import React from 'react';
import { useRouter } from 'expo-router';
import { AuthScreen } from '@/src/screens/AuthScreen';

export default function AuthRouteScreen() {
  const router = useRouter();

  return (
    <AuthScreen
      onLoginSuccess={() => router.back()}
      onContinueAsGuest={() => router.back()}
    />
  );
}
