import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthFormField } from '../components/auth/AuthFormField';
import { AuthScreenShell, authStyles } from '../components/auth/AuthScreenShell';
import { AuthNetworkModal } from '../components/common/AuthNetworkModal';
import { checkIsOnline } from '../services/networkQualityService';
import { useAuth } from '../hooks/useAuth';

export function RegisterScreen() {
  const router = useRouter();
  const { register, error, clearError, isLoading } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [networkModalVisible, setNetworkModalVisible] = useState(false);

  const canSubmit =
    Boolean(fullName.trim() && email.trim() && password.trim() && confirmPassword.trim()) && !isLoading;

  const handleRegister = async () => {
    if (!canSubmit) return;
    clearError();
    setLocalError(null);

    const isOnline = await checkIsOnline();
    if (!isOnline) {
      setNetworkModalVisible(true);
      return;
    }

    if (password.length < 6) {
      setLocalError('Password minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Konfirmasi password tidak cocok.');
      return;
    }

    try {
      await register(email.trim(), password, fullName.trim());
      router.replace('/');
    } catch {
      // Mapped in useAuth.
    }
  };

  return (
    <AuthScreenShell
      title="Register"
      heading="Create Account"
      subtitle="Sign up to start managing your allergen profile."
      footer={
        <View style={authStyles.linkRow}>
          <Text style={authStyles.linkMuted}>Already have an account?</Text>
          <TouchableOpacity onPress={() => router.replace('/login')}>
            <Text style={authStyles.linkBold}>Log In</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <AuthFormField
        label="Full Name"
        placeholder="e.g. Murni Salim"
        value={fullName}
        onChangeText={(value) => {
          clearError();
          setLocalError(null);
          setFullName(value);
        }}
      />
      <AuthFormField
        label="Email Address"
        placeholder="e.g. murni@gmail.com"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={(value) => {
          clearError();
          setLocalError(null);
          setEmail(value);
        }}
      />
      <AuthFormField
        label="Password"
        placeholder="........"
        secureTextEntry
        showPasswordToggle
        value={password}
        onChangeText={(value) => {
          clearError();
          setLocalError(null);
          setPassword(value);
        }}
      />
      <AuthFormField
        label="Confirm Password"
        placeholder="........"
        secureTextEntry
        showPasswordToggle
        value={confirmPassword}
        onChangeText={(value) => {
          clearError();
          setLocalError(null);
          setConfirmPassword(value);
        }}
      />

      {localError || error ? (
        <Text style={authStyles.errorText}>{localError || error}</Text>
      ) : null}

      <TouchableOpacity
        style={[authStyles.primaryButton, !canSubmit && authStyles.primaryButtonDisabled]}
        onPress={handleRegister}
        disabled={!canSubmit}
      >
        <Text style={authStyles.primaryButtonText}>
          {isLoading ? 'Creating account...' : 'Create Account'}
        </Text>
      </TouchableOpacity>

      <AuthNetworkModal
        visible={networkModalVisible}
        onClose={() => setNetworkModalVisible(false)}
        onRetry={handleRegister}
      />
    </AuthScreenShell>
  );
}
