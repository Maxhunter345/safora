import React, { useEffect, useState } from 'react';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AuthFormField } from '../components/auth/AuthFormField';
import { AuthScreenShell, authStyles } from '../components/auth/AuthScreenShell';
import { AuthNetworkModal } from '../components/common/AuthNetworkModal';
import { checkIsOnline } from '../services/networkQualityService';
import { useAuth } from '../hooks/useAuth';
import { biometricService } from '../services/biometricService';
import { hapticService } from '../services/hapticService';

export function LoginScreen() {
  const router = useRouter();
  const { login, continueAsGuest, error, clearError, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hasBiometrics, setHasBiometrics] = useState(false);
  const [networkModalVisible, setNetworkModalVisible] = useState(false);

  useEffect(() => {
    async function checkBiometrics() {
      const isEnabled = await biometricService.isLockEnabled();
      const creds = await biometricService.getBiometricCredentials();
      if (isEnabled && creds) {
        setHasBiometrics(true);
      }
    }
    checkBiometrics();
  }, []);

  const handleBiometricLogin = async () => {
    const creds = await biometricService.getBiometricCredentials();
    if (!creds) return;

    hapticService.selection();
    const authenticated = await biometricService.authenticate(
      'Scan your fingerprint or face to log in'
    );

    if (authenticated) {
      hapticService.success();
      try {
        await login(creds.email, creds.password);
        router.replace('/');
      } catch (e: any) {
        Alert.alert('Login Failed', e?.message || 'Failed to authenticate');
      }
    } else {
      hapticService.warning();
    }
  };

  const canSubmit = Boolean(email.trim() && password.trim()) && !isLoading;

  const handleLogin = async () => {
    if (!canSubmit) return;
    clearError();

    const isOnline = await checkIsOnline();
    if (!isOnline) {
      // Check if account has previously logged in on this device
      const cached = await AsyncStorage.getItem(
        `@safora_offline_auth_${email.trim().toLowerCase()}`
      );
      if (!cached) {
        // Never logged in on this device; requires online connection to Firebase
        setNetworkModalVisible(true);
        return;
      }
    }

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

      {hasBiometrics && (
        <TouchableOpacity
          style={[
            authStyles.guestButton,
            {
              borderColor: '#0284C7',
              backgroundColor: '#E0F2FE',
              marginTop: 10,
            },
          ]}
          onPress={handleBiometricLogin}
          disabled={isLoading}
        >
          <Feather name="shield" size={18} color="#0284C7" />
          <Text style={[authStyles.guestButtonText, { color: '#0369A1' }]}>
            Log In with Biometrics
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={authStyles.secondaryButton} onPress={() => router.push('/register')}>
        <Text style={authStyles.secondaryButtonText}>Sign Up</Text>
      </TouchableOpacity>

      <View style={authStyles.orRow}>
        <View style={authStyles.orLine} />
        <Text style={authStyles.orText}>OR</Text>
        <View style={authStyles.orLine} />
      </View>

      <TouchableOpacity style={authStyles.guestButton} onPress={handleGuest}>
        <Feather name="x-circle" size={18} color="#111827" />
        <Text style={authStyles.guestButtonText}>Continue as Guest</Text>
      </TouchableOpacity>

      <AuthNetworkModal
        visible={networkModalVisible}
        onClose={() => setNetworkModalVisible(false)}
        onRetry={handleLogin}
      />
    </AuthScreenShell>
  );
}
