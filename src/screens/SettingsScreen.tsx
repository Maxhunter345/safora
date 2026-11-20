import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
    colors,
    radii,
    spacing,
    typography
} from "../constants/theme";
import { useAuth } from "../hooks/useAuth";
import { useProfiles } from "../hooks/useProfiles";
import { useLanguage } from "../i18n/LanguageContext";
import { useToast } from "../context/ToastContext";
import { checkIsOnline } from "../services/networkQualityService";
import { updateAccountCredentials } from "../services/authService";
import { biometricService } from "../services/biometricService";
import { hapticService } from "../services/hapticService";

export const SettingsScreen: React.FC = () => {
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { showToast } = useToast();
  const { user, isGuest } = useAuth();
  const { account, updateAccount } = useProfiles();

  // Form states
  const [name, setName] = useState(
    account.name || (isGuest ? "Guest" : user?.displayName || "User"),
  );
  const [email, setEmail] = useState(account.email || user?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Biometric states
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [biometricType, setBiometricType] = useState<string>("");

  React.useEffect(() => {
    async function loadBiometrics() {
      const enabled = await biometricService.isLockEnabled();
      setIsBiometricEnabled(enabled);
      const caps = await biometricService.getCapabilities();
      if (caps.hasHardware) {
        setBiometricType(caps.typeName);
      }
    }
    loadBiometrics();
  }, []);

  const handleToggleBiometric = async (value: boolean) => {
    hapticService.selection();
    if (value) {
      const caps = await biometricService.getCapabilities();
      if (!caps.hasHardware || !caps.isEnrolled) {
        Alert.alert(t("settings.warning"), t("settings.biometricUnavailable"));
        return;
      }
      const success = await biometricService.authenticate(
        t("settings.biometricPrompt")
      );
      if (success) {
        await biometricService.setLockEnabled(true);
        if (email.trim() && (account.password || currentPassword.trim())) {
          await biometricService.saveBiometricCredentials(
            email.trim(),
            account.password || currentPassword.trim()
          );
        }
        setIsBiometricEnabled(true);
        hapticService.success();
        Alert.alert(t("settings.biometricLock"), t("settings.biometricEnabled"));
      } else {
        hapticService.warning();
      }
    } else {
      await biometricService.setLockEnabled(false);
      await biometricService.clearBiometricCredentials();
      setIsBiometricEnabled(false);
      hapticService.selection();
      Alert.alert(t("settings.biometricLock"), t("settings.biometricDisabled"));
    }
  };

  const handleSaveAccount = async () => {
    if (!name.trim()) {
      Alert.alert(t("settings.warning"), t("settings.nameRequired"));
      return;
    }

    setIsSaving(true);
    try {
      if (!isGuest && user) {
        // Authenticated user with Firebase: verify internet connectivity first
        const isOnline = await checkIsOnline();
        if (!isOnline) {
          showToast(t("connection.error"), 1800);
          setIsSaving(false);
          return;
        }

        if (
          currentPassword.trim() ||
          newPassword.trim() ||
          email.trim() !== user.email
        ) {
          if (!currentPassword.trim()) {
            Alert.alert(t("settings.warning"), t("settings.passwordRequired"));
            setIsSaving(false);
            return;
          }
          await updateAccountCredentials({
            fullName: name.trim(),
            email: email.trim(),
            currentPassword: currentPassword.trim(),
            newPassword: newPassword.trim() || undefined,
          });
        }
      }

      // Update in Profile Context & AsyncStorage
      updateAccount({
        name: name.trim(),
        email: email.trim(),
        password:
          newPassword.trim() || currentPassword.trim() || account.password,
      });

      setCurrentPassword("");
      setNewPassword("");

      Alert.alert(
        language === "en" ? "Success" : "Berhasil",
        t("settings.savedSuccess"),
      );
    } catch (error: any) {
      Alert.alert(
        t("settings.updateFailed"),
        error?.message || t("settings.updateError"),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace("/(tabs)/profile")
            }
            accessibilityLabel={t("common.back")}
          >
            <Feather name="arrow-left" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t("settings.title")}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Section 1: Language Selection */}
          <Text style={styles.sectionHeader}>
            {t("settings.languageSection")}
          </Text>
          <View style={styles.languageContainer}>
            {/* Indonesian Option */}
            <TouchableOpacity
              style={[
                styles.languageCard,
                language === "id" && styles.languageCardActive,
              ]}
              onPress={() => setLanguage("id")}
              activeOpacity={0.8}
            >
              <View style={styles.languageInfo}>
                <Text style={styles.languageFlag}>🇮🇩</Text>
                <View>
                  <Text style={styles.languageName}>
                    {t("settings.indonesian")}
                  </Text>
                  <Text style={styles.languageSub}>
                    {t("settings.default")}
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.radioCircle,
                  language === "id" && styles.radioCircleActive,
                ]}
              >
                {language === "id" && <View style={styles.radioDot} />}
              </View>
            </TouchableOpacity>

            {/* English Option */}
            <TouchableOpacity
              style={[
                styles.languageCard,
                language === "en" && styles.languageCardActive,
              ]}
              onPress={() => setLanguage("en")}
              activeOpacity={0.8}
            >
              <View style={styles.languageInfo}>
                <Text style={styles.languageFlag}>🇬🇧</Text>
                <View>
                  <Text style={styles.languageName}>English</Text>
                  <Text style={styles.languageSub}>
                    {t("settings.international")}
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.radioCircle,
                  language === "en" && styles.radioCircleActive,
                ]}
              >
                {language === "en" && <View style={styles.radioDot} />}
              </View>
            </TouchableOpacity>
          </View>

          {/* Section 2: Account Information */}
          <Text style={[styles.sectionHeader, { marginTop: spacing.xl }]}>
            {t("settings.accountSection")}
          </Text>
          <View style={styles.accountCard}>
            <View style={styles.statusBadgeRow}>
              <View
                style={[
                  styles.statusPill,
                  isGuest ? styles.guestPill : styles.cloudPill,
                ]}
              >
                <Feather
                  name={isGuest ? "user-check" : "cloud"}
                  size={13}
                  color={isGuest ? "#475569" : colors.primary}
                />
                <Text
                  style={[
                    styles.statusPillText,
                    isGuest ? styles.guestPillText : styles.cloudPillText,
                  ]}
                >
                  {isGuest
                    ? t("settings.guestMode")
                    : t("settings.cloudAccount")}
                </Text>
              </View>
            </View>

            {/* Form Fields */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{t("settings.displayName")}</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder={t("settings.displayNamePlaceholder")}
                placeholderTextColor={colors.textMuted}
              />
            </View>

            {!isGuest && (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>{t("settings.email")}</Text>
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="e.g. user@gmail.com"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>
                    {t("settings.currentPassword")}
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>{t("settings.newPassword")}</Text>
                  <TextInput
                    style={styles.input}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
              </>
            )}

            <TouchableOpacity
              style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
              onPress={handleSaveAccount}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.saveBtnText}>
                  {t("settings.saveChanges")}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Section: Security & Privacy */}
          <Text style={[styles.sectionHeader, { marginTop: spacing.xl }]}>
            {t("settings.securitySection")}
          </Text>
          <View style={styles.accountCard}>
            <View style={styles.biometricRow}>
              <View style={styles.biometricInfo}>
                <View style={styles.biometricIconBadge}>
                  <Feather name="shield" size={18} color={colors.primary} />
                </View>
                <View style={styles.biometricTextWrap}>
                  <Text style={styles.biometricTitle}>
                    {t("settings.biometricLock")}
                  </Text>
                  <Text style={styles.biometricSub}>
                    {biometricType ? `${biometricType} • ` : ""}
                    {t("settings.biometricDesc")}
                  </Text>
                </View>
              </View>
              <Switch
                value={isBiometricEnabled}
                onValueChange={handleToggleBiometric}
                trackColor={{ false: "#CBD5E1", true: colors.primaryLight }}
                thumbColor={isBiometricEnabled ? colors.primary : "#F1F5F9"}
              />
            </View>
          </View>

          {/* Section: App Information */}
          <Text style={[styles.sectionHeader, { marginTop: spacing.xl }]}>
            {t("settings.appInfo")}
          </Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{t("settings.appVersion")}</Text>
              <Text style={styles.infoValue}>Safora v1.0.0 (Expo SDK 57)</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>{t("settings.appMode")}</Text>
              <Text style={styles.infoValue}>
                {isGuest
                  ? t("settings.localOffline")
                  : t("settings.firebaseSync")}
              </Text>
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
    backgroundColor: "#F8FAFC",
  },
  flex: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
  },
  headerTitle: {
    ...typography.titleSection,
    fontWeight: "700",
  },
  headerSpacer: {
    width: 36,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 48,
  },
  sectionHeader: {
    ...typography.titleCard,
    color: colors.textSecondary,
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
  },
  languageContainer: {
    gap: spacing.sm,
  },
  languageCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    backgroundColor: "#FFFFFF",
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  languageCardActive: {
    borderColor: colors.primary,
    backgroundColor: "#F0F9FF",
  },
  languageInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  languageFlag: {
    fontSize: 26,
  },
  languageName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  languageSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  radioCircleActive: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  accountCard: {
    padding: spacing.lg,
    backgroundColor: "#FFFFFF",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusBadgeRow: {
    marginBottom: spacing.md,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  guestPill: {
    backgroundColor: "#F1F5F9",
  },
  cloudPill: {
    backgroundColor: colors.primaryLight,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: "600",
  },
  guestPillText: {
    color: "#475569",
  },
  cloudPillText: {
    color: colors.primaryDark,
  },
  fieldGroup: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    backgroundColor: "#F8FAFC",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 14,
    color: colors.textPrimary,
  },
  saveBtn: {
    minHeight: 48,
    borderRadius: radii.sm,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  saveBtnDisabled: {
    backgroundColor: "#9CA3AF",
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  infoCard: {
    padding: spacing.md,
    backgroundColor: "#FFFFFF",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 4,
  },
  biometricRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  biometricInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: spacing.md,
  },
  biometricIconBadge: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  biometricTextWrap: {
    flex: 1,
  },
  biometricTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  biometricSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
});
