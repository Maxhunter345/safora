import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radii, spacing } from '../constants/theme';
import { AuthFormField } from '../components/auth/AuthFormField';
import { useAuth } from '../hooks/useAuth';

export interface AuthScreenProps {
  onLoginSuccess?: (email: string) => void;
  onContinueAsGuest?: () => void;
}

// Layar Auth gabungan untuk mode masuk, daftar, atau lanjut sebagai tamu.
export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLoginSuccess,
  onContinueAsGuest,
}) => {
  const { login, register, continueAsGuest, error, clearError, isLoading } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) return;
    clearError();
    try {
      if (isRegister) {
        await register(email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      onLoginSuccess?.(email.trim());
    } catch {
      // Error message is already mapped in useAuth.
    }
  };

  const handleGuest = () => {
    clearError();
    continueAsGuest();
    onContinueAsGuest?.();
  };

  const canSubmit = Boolean(email.trim() && password.trim()) && !isLoading;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* App Brand Header */}
            <View style={styles.brandHeader}>
              <Image
                source={require('@/assets/images/safora-logo.webp')}
                style={styles.brandLogo}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
              <Text style={styles.appName}>Safora</Text>
              <Text style={styles.tagline}>
                Pindai komposisi makanan cerdas dan deteksi risiko alergen instan
              </Text>
            </View>

            {/* Form Card */}
            <View style={styles.card}>
              {/* Tabs */}
              <View style={styles.tabRow}>
                <TouchableOpacity
                  style={[styles.tab, !isRegister && styles.tabActive]}
                  onPress={() => {
                    clearError();
                    setIsRegister(false);
                  }}
                  accessibilityRole="tab"
                  accessibilityLabel="Tab Masuk"
                >
                  <Text style={[styles.tabText, !isRegister && styles.tabTextActive]}>
                    Masuk
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.tab, isRegister && styles.tabActive]}
                  onPress={() => {
                    clearError();
                    setIsRegister(true);
                  }}
                  accessibilityRole="tab"
                  accessibilityLabel="Tab Daftar Akun"
                >
                  <Text style={[styles.tabText, isRegister && styles.tabTextActive]}>
                    Daftar Akun
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Input Fields */}
              <View style={styles.form}>
                <AuthFormField
                  label="Alamat Email"
                  placeholder="nama@email.com"
                  iconLeft="mail"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  value={email}
                  onChangeText={(val) => {
                    clearError();
                    setEmail(val);
                  }}
                />

                <AuthFormField
                  label="Kata Sandi"
                  placeholder="Masukkan kata sandi"
                  iconLeft="lock"
                  isPassword
                  autoComplete="password"
                  value={password}
                  onChangeText={(val) => {
                    clearError();
                    setPassword(val);
                  }}
                />

                {error ? (
                  <View style={styles.alertContainer}>
                    <Feather name="alert-circle" size={16} color={colors.danger} />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
                  onPress={handleSubmit}
                  disabled={!canSubmit}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.submitButtonText}>
                      {isRegister ? 'Daftar Akun Safora' : 'Masuk ke Akun'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Continue as Guest */}
            <View style={styles.guestSection}>
              <View style={styles.orRow}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>atau</Text>
                <View style={styles.orLine} />
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleGuest}
                style={styles.guestButton}
                accessibilityRole="button"
                accessibilityLabel="Lanjut sebagai Tamu"
              >
                <Feather name="compass" size={18} color={colors.primary} />
                <View style={styles.guestTextCol}>
                  <Text style={styles.guestButtonText}>Lanjut sebagai Tamu</Text>
                  <Text style={styles.guestSubtext}>
                    Langsung pindai tanpa perlu akun
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  content: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  brandLogo: {
    width: 60,
    height: 60,
    marginBottom: spacing.xs,
  },
  appName: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    color: colors.textSecondary,
    paddingHorizontal: spacing.md,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: radii.md,
    padding: 3,
    marginBottom: spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: radii.sm,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  form: {
    width: '100%',
  },
  alertContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: spacing.md,
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontSize: 12,
    fontWeight: '500',
  },
  submitButton: {
    minHeight: 48,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
  submitButtonDisabled: {
    backgroundColor: '#93C5FD',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  guestSection: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    width: '100%',
    marginBottom: spacing.md,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  orText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  guestButton: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  guestTextCol: {
    flex: 1,
  },
  guestButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  guestSubtext: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
});
