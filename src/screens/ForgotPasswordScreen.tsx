import React, { useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AuthFormField } from '../components/auth/AuthFormField';
import { AuthScreenShell, authStyles } from '../components/auth/AuthScreenShell';
import { colors } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';

// Layar Lupa Kata Sandi: kirim tautan reset kata sandi melalui Firebase Auth.
export function ForgotPasswordScreen() {
  const router = useRouter();
  const { resetPassword, error, isRetryableError, clearError, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canSubmit = Boolean(email.trim()) && !isLoading;

  const handleReset = async () => {
    if (!canSubmit) return;
    clearError();
    setSuccessMessage(null);
    try {
      await resetPassword(email.trim());
      setSuccessMessage('Tautan reset kata sandi telah dikirim ke email kamu.');
    } catch {
      // Mapped in useAuth.
    }
  };

  return (
    <AuthScreenShell
      title="Lupa Sandi"
      heading="Atur Ulang Sandi"
      subtitle="Masukkan alamat email terdaftar untuk menerima tautan pembuatan kata sandi baru."
      footer={
        <View style={authStyles.linkRow}>
          <Text style={authStyles.linkMuted}>Sudah ingat kata sandi?</Text>
          <TouchableOpacity
            onPress={() => router.replace('/login')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke halaman masuk"
          >
            <Text style={authStyles.linkBold}>Kembali Masuk</Text>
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
          setSuccessMessage(null);
          setEmail(value);
        }}
      />

      {error ? (
        <View style={authStyles.alertContainer}>
          <Feather name="alert-circle" size={18} color={colors.danger} />
          <Text style={authStyles.errorText}>{error}</Text>
          {isRetryableError && canSubmit ? (
            <TouchableOpacity
              style={authStyles.retryButton}
              onPress={() => void handleReset()}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Coba Lagi"
            >
              <Text style={authStyles.retryButtonText}>Coba Lagi</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {successMessage ? (
        <View style={[authStyles.alertContainer, authStyles.alertContainerSuccess]}>
          <Feather name="check-circle" size={18} color={colors.safeDark} />
          <Text style={authStyles.successText}>{successMessage}</Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={[authStyles.primaryButton, !canSubmit && authStyles.primaryButtonDisabled]}
        onPress={handleReset}
        disabled={!canSubmit}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Kirim Tautan Pemulihan"
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={authStyles.primaryButtonText}>Kirim Tautan Pemulihan</Text>
        )}
      </TouchableOpacity>
    </AuthScreenShell>
  );
}
