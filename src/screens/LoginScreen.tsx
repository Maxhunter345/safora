import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AuthFormField } from '../components/auth/AuthFormField';
import { AuthScreenShell, authStyles } from '../components/auth/AuthScreenShell';
import { useAuth } from '../hooks/useAuth';

export function LoginScreen() {
  const router = useRouter();
  const { login, continueAsGuest, error, clearError, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const canSubmit = Boolean(email.trim() && password.trim()) && !isLoading;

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

  const handleGuest = () => {
    clearError();
    continueAsGuest();
    router.replace('/');
  };

  return (
    <AuthScreenShell
      title="Login"
      heading="Welcome Back"
      footer={
        <View style={authStyles.linkRow}>
          <Text style={authStyles.linkMuted}>Don&apos;t have an account?</Text>
          <TouchableOpacity onPress={() => router.push('/register')}>
            <Text style={authStyles.linkBold}>Create Account</Text>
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
          setEmail(value);
        }}
      />
      <AuthFormField
        label="Password"
        placeholder="........"
        secureTextEntry
        value={password}
        onChangeText={(value) => {
          clearError();
          setPassword(value);
        }}
      />

      <TouchableOpacity style={authStyles.forgotLink} onPress={() => router.push('/forgot-password')}>
        <Text style={authStyles.forgotLinkText}>Forgot Password?</Text>
      </TouchableOpacity>

      {error ? <Text style={authStyles.errorText}>{error}</Text> : null}

      <TouchableOpacity
        style={[authStyles.primaryButton, !canSubmit && authStyles.primaryButtonDisabled]}
        onPress={handleLogin}
        disabled={!canSubmit}
      >
        <Text style={authStyles.primaryButtonText}>{isLoading ? 'Logging in...' : 'Log In'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={authStyles.secondaryButton} onPress={() => router.push('/register')}>
        <Text style={authStyles.secondaryButtonText}>Sign Up</Text>
      </TouchableOpacity>

      <View style={authStyles.orRow}>
        <View style={authStyles.orLine} />
        <Text style={authStyles.orText}>OR</Text>
        <View style={authStyles.orLine} />
      </View>

      <TouchableOpacity
        style={authStyles.guestButton}
        onPress={handleGuest}
        accessibilityRole="button"
        accessibilityLabel="Continue as Guest"
      >
        <Feather name="x-circle" size={18} color="#111827" />
        <Text style={authStyles.guestButtonText}>Continue as Guest</Text>
      </TouchableOpacity>
    </AuthScreenShell>
  );
}
