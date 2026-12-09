import React, { useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AuthFormField } from '../components/auth/AuthFormField';
import { AuthScreenShell, authStyles } from '../components/auth/AuthScreenShell';
import { GoogleIcon } from '../components/ui/GoogleIcon';
import { colors } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';

// Layar Daftar: buat akun baru dengan email/password atau Google Sign-In.
export function RegisterScreen() {
  const router = useRouter();
  const {
    register,
    loginGoogle,
    error,
    isRetryableError,
    clearError,
    isLoading,
  } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const canSubmit =
    Boolean(fullName.trim() && email.trim() && password.trim() && confirmPassword.trim()) && !isLoading && !isGoogleLoading;

  // Validasi input pendaftaran lalu buat akun Firebase dan dokumen profil awal.
  const handleRegister = async () => {
    if (!canSubmit) return;
    clearError();
    setLocalError(null);

    if (password.length < 6) {
      setLocalError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    try {
      await register(email.trim(), password, fullName.trim());
      router.replace('/');
    } catch {
      // Mapped in useAuth.
    }
  };

  const handleGoogleRegister = async () => {
    clearError();
    setLocalError(null);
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

  const activeError = localError || error;

  return (
    <AuthScreenShell
      title="Daftar"
      heading="Buat Akun Baru"
      subtitle="Kelola profil alergen dan pantau keamanan makanan harianmu."
      footer={
        <View style={authStyles.linkRow}>
          <Text style={authStyles.linkMuted}>Sudah punya akun?</Text>
          <TouchableOpacity
            onPress={() => router.replace('/login')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Masuk ke akun yang ada"
          >
            <Text style={authStyles.linkBold}>Masuk di sini</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <AuthFormField
        label="Nama Lengkap"
        placeholder="Nama lengkap kamu"
        iconLeft="user"
        autoCapitalize="words"
        autoComplete="name"
        value={fullName}
        onChangeText={(value) => {
          clearError();
          setLocalError(null);
          setFullName(value);
        }}
      />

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
          setLocalError(null);
          setEmail(value);
        }}
      />

      <AuthFormField
        label="Kata Sandi"
        placeholder="Minimal 6 karakter"
        iconLeft="lock"
        isPassword
        autoComplete="new-password"
        value={password}
        onChangeText={(value) => {
          clearError();
          setLocalError(null);
          setPassword(value);
        }}
      />

      <AuthFormField
        label="Konfirmasi Kata Sandi"
        placeholder="Ulangi kata sandi"
        iconLeft="lock"
        isPassword
        autoComplete="new-password"
        value={confirmPassword}
        onChangeText={(value) => {
          clearError();
          setLocalError(null);
          setConfirmPassword(value);
        }}
      />

      {activeError ? (
        <View style={authStyles.alertContainer}>
          <Feather name="alert-circle" size={18} color={colors.danger} />
          <Text style={authStyles.errorText}>{activeError}</Text>
          {!localError && isRetryableError && canSubmit ? (
            <TouchableOpacity
              style={authStyles.retryButton}
              onPress={() => void handleRegister()}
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
        onPress={handleRegister}
        disabled={!canSubmit}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Daftar Akun Safora"
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={authStyles.primaryButtonText}>Daftar Akun Safora</Text>
        )}
      </TouchableOpacity>

      <View style={authStyles.orRow}>
        <View style={authStyles.orLine} />
        <Text style={authStyles.orText}>atau</Text>
        <View style={authStyles.orLine} />
      </View>

      <TouchableOpacity
        style={authStyles.socialButton}
        onPress={handleGoogleRegister}
        disabled={isLoading || isGoogleLoading}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Daftar dengan Google"
      >
        {isGoogleLoading ? (
          <ActivityIndicator color={colors.textPrimary} size="small" />
        ) : (
          <>
            <GoogleIcon size={18} />
            <Text style={authStyles.socialButtonText}>Daftar dengan Google</Text>
          </>
        )}
      </TouchableOpacity>
    </AuthScreenShell>
  );
}
