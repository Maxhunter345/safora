import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthFormField } from '../components/auth/AuthFormField';
import { AuthScreenShell, authStyles } from '../components/auth/AuthScreenShell';
import { useAuth } from '../hooks/useAuth';

export function ForgotPasswordScreen() {
  const router = useRouter();
  const { resetPassword, error, clearError, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canSubmit = Boolean(email.trim()) && !isLoading;

  const handleReset = async () => {
    if (!canSubmit) return;
    clearError();
    setSuccessMessage(null);
    try {
      await resetPassword(email.trim());
      setSuccessMessage('Link reset password sudah dikirim. Cek email kamu.');
    } catch {
      // Mapped in useAuth.
    }
  };

  return (
    <AuthScreenShell
      title="Forgot Password"
      heading="Reset Password"
      subtitle="Enter your email address and we'll send you a link to reset your password."
      footer={
        <View style={authStyles.linkRow}>
          <Text style={authStyles.linkMuted}>Remember your password?</Text>
          <TouchableOpacity onPress={() => router.replace('/login')}>
            <Text style={authStyles.linkBold}>Log In</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <AuthFormField
        label="Email Address"
        placeholder="e.g. murni@gmail.com"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={(value) => {
          clearError();
          setSuccessMessage(null);
          setEmail(value);
        }}
      />

      {error ? <Text style={authStyles.errorText}>{error}</Text> : null}
      {successMessage ? <Text style={authStyles.successText}>{successMessage}</Text> : null}

      <TouchableOpacity
        style={[authStyles.primaryButton, !canSubmit && authStyles.primaryButtonDisabled]}
        onPress={handleReset}
        disabled={!canSubmit}
      >
        <Text style={authStyles.primaryButtonText}>
          {isLoading ? 'Sending...' : 'Send Reset Link'}
        </Text>
      </TouchableOpacity>
    </AuthScreenShell>
  );
}
