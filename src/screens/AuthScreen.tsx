import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii, shadows, spacing, typography } from '../constants/theme';
import { Button } from '../components/common/Button';
import { useAuth } from '../hooks/useAuth';

export interface AuthScreenProps {
  onLoginSuccess?: (email: string) => void;
  onContinueAsGuest?: () => void;
}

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

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.content}>
          {/* App Brand Header */}
          <View style={styles.brandHeader}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoIcon}>🛡️</Text>
            </View>
            <Text style={styles.appName}>AllergenGuard</Text>
            <Text style={styles.tagline}>
              Instant packaging OCR & smart allergen protection for your family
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
              >
                <Text style={[styles.tabText, !isRegister && styles.tabTextActive]}>
                  Sign In
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tab, isRegister && styles.tabActive]}
                onPress={() => {
                  clearError();
                  setIsRegister(true);
                }}
              >
                <Text style={[styles.tabText, isRegister && styles.tabTextActive]}>
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>

            {/* Input Fields */}
            <View style={styles.form}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.input}
                placeholder="parent@example.com"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />

              <Text style={styles.inputLabel}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Button
                title={isRegister ? 'Register & Protect Family' : 'Sign In'}
                onPress={handleSubmit}
                loading={isLoading}
                disabled={!email || !password || isLoading}
                style={styles.submitBtn}
              />
            </View>
          </View>

          {/* Continue as Guest */}
          <View style={styles.guestSection}>
            <Text style={styles.orText}>OR</Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleGuest}
              style={styles.guestButton}
            >
              <Text style={styles.guestButtonText}>Continue as Guest</Text>
              <Text style={styles.guestSubtext}>
                No account needed • Immediate offline OCR scanning
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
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
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  logoIcon: {
    fontSize: 34,
  },
  appName: {
    ...typography.h1,
    color: colors.primaryDark,
    marginBottom: 4,
  },
  tagline: {
    ...typography.body,
    textAlign: 'center',
    color: colors.textSecondary,
    paddingHorizontal: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: colors.borderLight,
    borderRadius: radii.lg,
    padding: 3,
    marginBottom: spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: radii.md,
  },
  tabActive: {
    backgroundColor: colors.surface,
    ...shadows.sm,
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
    gap: spacing.sm,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 4,
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  submitBtn: {
    marginTop: spacing.md,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    marginTop: spacing.xs,
  },
  guestSection: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  orText: {
    ...typography.caption,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  guestButton: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderWidth: 1.5,
    borderRadius: radii.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    width: '100%',
  },
  guestButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  guestSubtext: {
    ...typography.caption,
    marginTop: 2,
  },
});
