import React, { useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AuthFormField } from '../components/auth/AuthFormField';
import { AuthScreenShell, authStyles } from '../components/auth/AuthScreenShell';
import { GoogleIcon } from '../components/ui/GoogleIcon';
import { colors } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';

// Layar Masuk: autentikasi dengan email/password, Google Sign-In, atau lanjut sebagai tamu.
export function LoginScreen() {
  const router = useRouter();
  const {
    login,
    loginGoogle,
    continueAsGuest,
    error,
    isRetryableError,
    clearError,
    isLoading,
  } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const canSubmit = Boolean(email.trim() && password.trim()) && !isLoading && !isGoogleLoading;

  // Validasi form lalu autentikasi email/password ke Firebase Auth.
  const handleLogin = async () => {
    if (!canSubmit) return;
    clearError();
    try {
      await login(email.trim(), password);
      router.replace('/');
    } catch {
      // Mapped in useAuth.
    }
  };

  const handleGoogleLogin = async () => {
    clearError();
    setIsGoogleLoading(true);
    try {
      await loginGoogle();
      router.replace('/');
    } catch {
      // Mapped in useAuth.
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGuest = () => {
    clearError();
    continueAsGuest();
    router.replace('/');
  };

  return (
    <AuthScreenShell
      title="Masuk"
      heading="Selamat Datang"
      subtitle="Masuk untuk memantau preferensi alergen dan riwayat pindaian kamu."
      footer={
        <View style={authStyles.linkRow}>
          <Text style={authStyles.linkMuted}>Belum punya akun?</Text>
          <TouchableOpacity
            onPress={() => router.push('/register')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Daftar akun baru"
          >
            <Text style={authStyles.linkBold}>Daftar Sekarang</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <AuthFormField
        label="Alamat Email"
        placeholder="nama@email.com"
        iconLeft="mail"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        value={email}
        onChangeText={(value) => {
          clearError();
          setEmail(value);
        }}
      />

      <AuthFormField
        label="Kata Sandi"
        placeholder="Masukkan kata sandi"
        iconLeft="lock"
        isPassword
        autoComplete="password"
        value={password}
        onChangeText={(value) => {
          clearError();
          setPassword(value);
        }}
      />

      <TouchableOpacity
        style={authStyles.forgotLink}
        onPress={() => router.push('/forgot-password')}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel="Lupa kata sandi"
      >
        <Text style={authStyles.forgotLinkText}>Lupa Kata Sandi?</Text>
      </TouchableOpacity>

      {error ? (
        <View style={authStyles.alertContainer}>
          <Feather name="alert-circle" size={18} color={colors.danger} />
          <Text style={authStyles.errorText}>{error}</Text>
          {isRetryableError && canSubmit ? (
            <TouchableOpacity
              style={authStyles.retryButton}
              onPress={() => void handleLogin()}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Coba Lagi"
            >
              <Text style={authStyles.retryButtonText}>Coba Lagi</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <TouchableOpacity
        style={[authStyles.primaryButton, !canSubmit && authStyles.primaryButtonDisabled]}
        onPress={handleLogin}
        disabled={!canSubmit}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Masuk ke Akun"
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={authStyles.primaryButtonText}>Masuk ke Akun</Text>
        )}
      </TouchableOpacity>

      <View style={authStyles.orRow}>
        <View style={authStyles.orLine} />
        <Text style={authStyles.orText}>atau</Text>
        <View style={authStyles.orLine} />
      </View>

      <TouchableOpacity
        style={authStyles.socialButton}
        onPress={handleGoogleLogin}
        disabled={isLoading || isGoogleLoading}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Masuk dengan Google"
      >
        {isGoogleLoading ? (
          <ActivityIndicator color={colors.textPrimary} size="small" />
        ) : (
          <>
            <GoogleIcon size={18} />
            <Text style={authStyles.socialButtonText}>Masuk dengan Google</Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={authStyles.guestButton}
        onPress={handleGuest}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Lanjut sebagai Tamu"
      >
        <Feather name="compass" size={18} color={colors.primary} />
        <Text style={authStyles.guestButtonText}>Lanjut sebagai Tamu</Text>
      </TouchableOpacity>
    </AuthScreenShell>
  );
}
