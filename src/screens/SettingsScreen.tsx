import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GoogleIcon } from "../components/ui/GoogleIcon";
import { colors, radii, shadows, spacing, typography } from "../constants/theme";
import { useAuth } from "../hooks/useAuth";
import { useProfiles } from "../hooks/useProfiles";
import { useLanguage } from "../i18n/LanguageContext";
import {
  changeAccountPassword,
  mapAuthError,
  updateDisplayName,
} from "../services/authService";
import { biometricService } from "../services/biometricService";
import { hapticService } from "../services/hapticService";

interface PillSwitchProps {
  checked: boolean;
  onToggle: () => void;
  accessibilityLabel: string;
}

const PillSwitch: React.FC<PillSwitchProps> = ({
  checked,
  onToggle,
  accessibilityLabel,
}) => (
  <TouchableOpacity
    onPress={onToggle}
    activeOpacity={0.85}
    hitSlop={8}
    style={[
      styles.toggleTrack,
      {
        backgroundColor: checked ? colors.primary : "#94A3B8",
        justifyContent: checked ? "flex-end" : "flex-start",
      },
    ]}
    accessibilityRole="switch"
    accessibilityState={{ checked }}
    accessibilityLabel={accessibilityLabel}
  >
    <View style={styles.toggleThumb} />
  </TouchableOpacity>
);

export const SettingsScreen: React.FC = () => {
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { user, isGuest, logout, deleteAccount } = useAuth();
  const { account, updateAccount } = useProfiles();

  const isGoogleUser = !isGuest && user?.authProvider === "google";
  const isPasswordUser = !isGuest && user?.authProvider === "password";

  const resolvedAccountName =
    account.name || (isGuest ? "Guest" : user?.displayName || "User");
  const resolvedAccountEmail = user?.email || account.email || "";

  // Form states
  const [name, setName] = useState(resolvedAccountName);
  const [prevResolvedName, setPrevResolvedName] = useState(resolvedAccountName);
  const [isSaving, setIsSaving] = useState(false);

  // Change password modal states (Email/Password accounts only)
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [modalCurrentPassword, setModalCurrentPassword] = useState("");
  const [modalNewPassword, setModalNewPassword] = useState("");
  const [modalConfirmPassword, setModalConfirmPassword] = useState("");
  const [showModalCurrentPw, setShowModalCurrentPw] = useState(false);
  const [showModalNewPw, setShowModalNewPw] = useState(false);
  const [showModalConfirmPw, setShowModalConfirmPw] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Biometric states
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [biometricType, setBiometricType] = useState<string>("");

  // Delete account modal states
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (resolvedAccountName !== prevResolvedName) {
    setPrevResolvedName(resolvedAccountName);
    setName(resolvedAccountName);
  }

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

  const showNotice = (title: string, message: string) => {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && typeof window.alert === "function") {
        window.alert(`${title}\n\n${message}`);
      }
      return;
    }
    Alert.alert(title, message);
  };

  const confirmAction = (
    title: string,
    message: string,
    confirmText: string,
    onConfirm: () => void,
  ) => {
    if (Platform.OS === "web") {
      if (
        typeof window !== "undefined" &&
        typeof window.confirm === "function" &&
        window.confirm(message)
      ) {
        onConfirm();
      }
      return;
    }
    Alert.alert(title, message, [
      { text: t("common.cancel"), style: "cancel" },
      { text: confirmText, style: "destructive", onPress: onConfirm },
    ]);
  };

  const handleToggleBiometric = async () => {
    const nextValue = !isBiometricEnabled;
    hapticService.selection();
    if (nextValue) {
      const caps = await biometricService.getCapabilities();
      if (!caps.hasHardware || !caps.isEnrolled) {
        showNotice(t("settings.warning"), t("settings.biometricUnavailable"));
        return;
      }
      const success = await biometricService.authenticate(
        t("settings.biometricPrompt"),
      );
      if (success) {
        await biometricService.setLockEnabled(true);
        setIsBiometricEnabled(true);
        hapticService.success();
        showNotice(t("settings.biometricLock"), t("settings.biometricEnabled"));
      } else {
        hapticService.warning();
      }
    } else {
      await biometricService.setLockEnabled(false);
      setIsBiometricEnabled(false);
      hapticService.selection();
      showNotice(t("settings.biometricLock"), t("settings.biometricDisabled"));
    }
  };

  const handleSaveAccount = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      showNotice(t("settings.warning"), t("settings.nameRequired"));
      return;
    }

    setIsSaving(true);
    try {
      if (!isGuest && user) {
        await updateDisplayName(trimmedName);
      }

      updateAccount({
        name: trimmedName,
        email: resolvedAccountEmail,
        password: "",
      });

      showNotice(
        language === "en" ? "Success" : "Berhasil",
        t("settings.savedSuccess"),
      );
    } catch (error: unknown) {
      showNotice(t("settings.updateFailed"), mapAuthError(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenPasswordModal = () => {
    if (!isPasswordUser) return;
    hapticService.selection();
    setModalCurrentPassword("");
    setModalNewPassword("");
    setModalConfirmPassword("");
    setShowModalCurrentPw(false);
    setShowModalNewPw(false);
    setShowModalConfirmPw(false);
    setPasswordError(null);
    setPasswordModalVisible(true);
  };

  const handleClosePasswordModal = () => {
    if (isUpdatingPassword) return;
    setPasswordModalVisible(false);
    setModalCurrentPassword("");
    setModalNewPassword("");
    setModalConfirmPassword("");
    setPasswordError(null);
  };

  const handleSubmitPasswordChange = async () => {
    if (!isPasswordUser || isUpdatingPassword) return;
    setPasswordError(null);

    if (!modalCurrentPassword.trim()) {
      setPasswordError(t("settings.passwordRequired"));
      return;
    }
    if (modalNewPassword.trim().length < 6) {
      setPasswordError(t("settings.passwordMinLength"));
      return;
    }
    if (modalNewPassword.trim() !== modalConfirmPassword.trim()) {
      setPasswordError(t("settings.passwordMismatch"));
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await changeAccountPassword(modalCurrentPassword, modalNewPassword);
      setPasswordModalVisible(false);
      setModalCurrentPassword("");
      setModalNewPassword("");
      setModalConfirmPassword("");
      hapticService.success();
      showNotice(
        language === "en" ? "Success" : "Berhasil",
        t("settings.passwordChangedSuccess"),
      );
    } catch (error: unknown) {
      setPasswordError(mapAuthError(error));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLogoutPress = () => {
    hapticService.selection();
    confirmAction(
      isGuest ? t("settings.guestLogout") : t("settings.logoutAction"),
      isGuest ? t("settings.guestLogoutConfirm") : t("profile.logoutConfirm"),
      t("profile.logout"),
      () => {
        void logout();
      },
    );
  };

  const handleOpenDeleteModal = () => {
    hapticService.warning();
    setDeletePassword("");
    setShowDeletePassword(false);
    setDeleteError(null);
    setDeleteModalVisible(true);
  };

  const handleCloseDeleteModal = () => {
    if (isDeleting) return;
    setDeleteModalVisible(false);
    setDeletePassword("");
    setDeleteError(null);
  };

  const handleConfirmDeleteAccount = async () => {
    if (isDeleting) return;
    if (!isGoogleUser && !deletePassword.trim()) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteAccount(isGoogleUser ? undefined : deletePassword);
      setDeleteModalVisible(false);
      setDeletePassword("");
      showNotice(
        language === "en" ? "Account Deleted" : "Akun Dihapus",
        t("settings.deleteSuccess"),
      );
    } catch (error: unknown) {
      setDeleteError(mapAuthError(error));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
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
                  isGuest
                    ? styles.guestPill
                    : isGoogleUser
                      ? styles.googlePill
                      : styles.cloudPill,
                ]}
              >
                {isGoogleUser ? (
                  <GoogleIcon size={13} />
                ) : (
                  <Feather
                    name={isGuest ? "user-check" : "mail"}
                    size={13}
                    color={isGuest ? "#475569" : colors.primary}
                  />
                )}
                <Text
                  style={[
                    styles.statusPillText,
                    isGuest
                      ? styles.guestPillText
                      : isGoogleUser
                        ? styles.googlePillText
                        : styles.cloudPillText,
                  ]}
                >
                  {isGuest
                    ? t("settings.guestMode")
                    : isGoogleUser
                      ? t("settings.googleAccount")
                      : t("settings.emailAccount")}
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
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t("settings.email")}</Text>
                <View style={styles.readOnlyInput}>
                  <Text style={styles.readOnlyInputText} numberOfLines={1}>
                    {resolvedAccountEmail}
                  </Text>
                  <Feather name="lock" size={14} color={colors.textMuted} />
                </View>
                <Text style={styles.fieldHint}>
                  {t("settings.emailReadOnlyHint")}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
              onPress={handleSaveAccount}
              disabled={isSaving}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t("settings.saveChanges")}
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

          {/* Guest Conversion CTA Card (only for Guest Mode) */}
          {isGuest && (
            <>
              <Text style={[styles.sectionHeader, { marginTop: spacing.xl }]}>
                {t("settings.guestAccountSection")}
              </Text>
              <View style={styles.guestUpgradeCard}>
                <View style={styles.guestUpgradeHeader}>
                  <View style={styles.guestUpgradeIconBadge}>
                    <Feather name="cloud" size={18} color={colors.primaryDark} />
                  </View>
                  <View style={styles.guestUpgradeTextWrap}>
                    <Text style={styles.guestUpgradeTitle}>
                      {t("settings.guestUpgradeTitle")}
                    </Text>
                    <Text style={styles.guestUpgradeDesc}>
                      {t("settings.guestUpgradeDesc")}
                    </Text>
                  </View>
                </View>

                <View style={styles.guestActionRow}>
                  <TouchableOpacity
                    style={styles.guestLoginBtn}
                    onPress={() => {
                      hapticService.selection();
                      router.push("/login");
                    }}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={t("settings.guestLogin")}
                  >
                    <Feather name="log-in" size={16} color="#FFFFFF" />
                    <Text style={styles.guestLoginBtnText}>
                      {t("settings.guestLogin")}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.guestRegisterBtn}
                    onPress={() => {
                      hapticService.selection();
                      router.push("/register");
                    }}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={t("settings.guestRegister")}
                  >
                    <Feather
                      name="user-plus"
                      size={16}
                      color={colors.textPrimary}
                    />
                    <Text style={styles.guestRegisterBtnText}>
                      {t("settings.guestRegister")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}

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
              <PillSwitch
                checked={isBiometricEnabled}
                onToggle={() => void handleToggleBiometric()}
                accessibilityLabel={t("settings.biometricLock")}
              />
            </View>

            {isGoogleUser && (
              <>
                <View style={styles.securityDivider} />
                <View style={styles.biometricRow}>
                  <View style={styles.biometricInfo}>
                    <View style={styles.googleIconBadge}>
                      <GoogleIcon size={18} />
                    </View>
                    <View style={styles.biometricTextWrap}>
                      <Text style={styles.biometricTitle}>
                        {t("settings.googleManagedPasswordTitle")}
                      </Text>
                      <Text style={styles.biometricSub}>
                        {t("settings.googleManagedPasswordDesc")}
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            {isPasswordUser && (
              <>
                <View style={styles.securityDivider} />
                <TouchableOpacity
                  style={styles.biometricRow}
                  onPress={handleOpenPasswordModal}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={t("settings.changePasswordBtn")}
                >
                  <View style={styles.biometricInfo}>
                    <View style={styles.biometricIconBadge}>
                      <Feather name="key" size={18} color={colors.primary} />
                    </View>
                    <View style={styles.biometricTextWrap}>
                      <Text style={styles.biometricTitle}>
                        {t("settings.changePasswordBtn")}
                      </Text>
                      <Text style={styles.biometricSub}>
                        {t("settings.changePasswordDesc")}
                      </Text>
                    </View>
                  </View>
                  <Feather
                    name="chevron-right"
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </>
            )}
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

          {/* Section: Danger Zone */}
          <Text
            style={[
              styles.sectionHeader,
              styles.dangerSectionHeader,
              { marginTop: spacing.xl },
            ]}
          >
            {t("settings.dangerZoneSection")}
          </Text>
          <View style={styles.dangerCard}>
            <View style={styles.dangerHeaderRow}>
              <View style={styles.dangerIconBadge}>
                <Feather name="log-out" size={17} color={colors.dangerDark} />
              </View>
              <View style={styles.dangerTextWrap}>
                <Text style={styles.dangerTitle}>
                  {isGuest
                    ? t("settings.guestLogout")
                    : t("settings.logoutAction")}
                </Text>
                <Text style={styles.dangerDesc}>
                  {isGuest
                    ? t("settings.guestLogoutDesc")
                    : t("settings.logoutDesc")}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.deleteAccountBtn}
              onPress={handleLogoutPress}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={
                isGuest
                  ? t("settings.guestLogout")
                  : t("settings.logoutAction")
              }
            >
              <Feather name="log-out" size={16} color="#FFFFFF" />
              <Text style={styles.deleteAccountBtnText}>
                {isGuest
                  ? t("settings.guestLogout")
                  : t("settings.logoutAction")}
              </Text>
            </TouchableOpacity>

            {!isGuest && (
              <>
                <View style={styles.dangerDivider} />

                <View style={styles.dangerHeaderRow}>
                  <View style={styles.dangerIconBadge}>
                    <Feather
                      name="alert-triangle"
                      size={17}
                      color={colors.dangerDark}
                    />
                  </View>
                  <View style={styles.dangerTextWrap}>
                    <Text style={styles.dangerTitle}>
                      {t("settings.deleteAccountTitle")}
                    </Text>
                    <Text style={styles.dangerDesc}>
                      {t("settings.deleteAccountDesc")}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.deleteAccountBtn}
                  onPress={handleOpenDeleteModal}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={t("settings.deleteAccountBtn")}
                >
                  <Feather name="trash-2" size={16} color="#FFFFFF" />
                  <Text style={styles.deleteAccountBtnText}>
                    {t("settings.deleteAccountBtn")}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Change Password Modal (Email/Password accounts only) */}
      {isPasswordUser && (
        <Modal
          visible={passwordModalVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={handleClosePasswordModal}
        >
          <View style={styles.modalOverlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={handleClosePasswordModal}
              accessible={false}
            />
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.modalPrimaryIconBadge}>
                  <Feather name="key" size={18} color={colors.primary} />
                </View>
                <View style={styles.modalTitleWrap}>
                  <Text style={styles.modalTitle}>
                    {t("settings.changePasswordModalTitle")}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={handleClosePasswordModal}
                  style={styles.modalCloseBtn}
                  disabled={isUpdatingPassword}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t("common.close")}
                >
                  <Feather name="x" size={18} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.modalDesc}>
                {t("settings.changePasswordModalDesc")}
              </Text>

              <View style={styles.modalFieldGroup}>
                <Text style={styles.label}>{t("settings.currentPassword")}</Text>
                <View style={styles.modalPasswordWrap}>
                  <TextInput
                    style={styles.modalPasswordInput}
                    value={modalCurrentPassword}
                    onChangeText={(text) => {
                      setModalCurrentPassword(text);
                      if (passwordError) setPasswordError(null);
                    }}
                    secureTextEntry={!showModalCurrentPw}
                    placeholder="••••••••"
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    editable={!isUpdatingPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowModalCurrentPw((prev) => !prev)}
                    style={styles.eyeBtn}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showModalCurrentPw ? "Hide password" : "Show password"
                    }
                  >
                    <Feather
                      name={showModalCurrentPw ? "eye-off" : "eye"}
                      size={16}
                      color="#64748B"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.modalFieldGroup}>
                <Text style={styles.label}>
                  {t("settings.newPasswordLabel")}
                </Text>
                <View style={styles.modalPasswordWrap}>
                  <TextInput
                    style={styles.modalPasswordInput}
                    value={modalNewPassword}
                    onChangeText={(text) => {
                      setModalNewPassword(text);
                      if (passwordError) setPasswordError(null);
                    }}
                    secureTextEntry={!showModalNewPw}
                    placeholder="••••••••"
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    editable={!isUpdatingPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowModalNewPw((prev) => !prev)}
                    style={styles.eyeBtn}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showModalNewPw ? "Hide password" : "Show password"
                    }
                  >
                    <Feather
                      name={showModalNewPw ? "eye-off" : "eye"}
                      size={16}
                      color="#64748B"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.modalFieldGroup}>
                <Text style={styles.label}>
                  {t("settings.confirmNewPassword")}
                </Text>
                <View style={styles.modalPasswordWrap}>
                  <TextInput
                    style={styles.modalPasswordInput}
                    value={modalConfirmPassword}
                    onChangeText={(text) => {
                      setModalConfirmPassword(text);
                      if (passwordError) setPasswordError(null);
                    }}
                    secureTextEntry={!showModalConfirmPw}
                    placeholder="••••••••"
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    editable={!isUpdatingPassword}
                    returnKeyType="done"
                    onSubmitEditing={() => void handleSubmitPasswordChange()}
                  />
                  <TouchableOpacity
                    onPress={() => setShowModalConfirmPw((prev) => !prev)}
                    style={styles.eyeBtn}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showModalConfirmPw ? "Hide password" : "Show password"
                    }
                  >
                    <Feather
                      name={showModalConfirmPw ? "eye-off" : "eye"}
                      size={16}
                      color="#64748B"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {passwordError ? (
                <Text style={styles.modalError}>{passwordError}</Text>
              ) : null}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={handleClosePasswordModal}
                  disabled={isUpdatingPassword}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={t("common.cancel")}
                >
                  <Text style={styles.modalCancelText}>
                    {t("common.cancel")}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modalPrimaryBtn,
                    (!modalCurrentPassword.trim() ||
                      !modalNewPassword.trim() ||
                      !modalConfirmPassword.trim() ||
                      isUpdatingPassword) &&
                      styles.modalDeleteBtnDisabled,
                  ]}
                  onPress={() => void handleSubmitPasswordChange()}
                  disabled={
                    !modalCurrentPassword.trim() ||
                    !modalNewPassword.trim() ||
                    !modalConfirmPassword.trim() ||
                    isUpdatingPassword
                  }
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={t("settings.savePasswordAction")}
                >
                  {isUpdatingPassword ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text
                      style={[
                        styles.modalDeleteText,
                        (!modalCurrentPassword.trim() ||
                          !modalNewPassword.trim() ||
                          !modalConfirmPassword.trim()) &&
                          styles.modalDeleteTextDisabled,
                      ]}
                    >
                      {t("settings.savePasswordAction")}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Delete Account Re-authentication Confirmation Modal */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleCloseDeleteModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleCloseDeleteModal}
            accessible={false}
          />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.dangerIconBadge}>
                <Feather
                  name="alert-triangle"
                  size={18}
                  color={colors.dangerDark}
                />
              </View>
              <View style={styles.modalTitleWrap}>
                <Text style={styles.modalTitle}>
                  {t("settings.deleteModalTitle")}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleCloseDeleteModal}
                style={styles.modalCloseBtn}
                disabled={isDeleting}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t("common.close")}
              >
                <Feather name="x" size={18} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDesc}>
              {isGoogleUser
                ? t("settings.deleteModalGoogleDesc")
                : t("settings.deleteModalDesc")}
            </Text>

            {!isGoogleUser && (
              <View style={styles.modalFieldGroup}>
                <Text style={styles.label}>
                  {t("settings.deletePasswordLabel")}
                </Text>
                <View style={styles.modalPasswordWrap}>
                  <TextInput
                    style={styles.modalPasswordInput}
                    value={deletePassword}
                    onChangeText={(text) => {
                      setDeletePassword(text);
                      if (deleteError) setDeleteError(null);
                    }}
                    secureTextEntry={!showDeletePassword}
                    placeholder={t("settings.deletePasswordPlaceholder")}
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    editable={!isDeleting}
                    returnKeyType="done"
                    onSubmitEditing={() => void handleConfirmDeleteAccount()}
                  />
                  <TouchableOpacity
                    onPress={() => setShowDeletePassword((prev) => !prev)}
                    style={styles.eyeBtn}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showDeletePassword ? "Hide password" : "Show password"
                    }
                  >
                    <Feather
                      name={showDeletePassword ? "eye-off" : "eye"}
                      size={16}
                      color="#64748B"
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {deleteError ? (
              <Text style={styles.modalError}>{deleteError}</Text>
            ) : null}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={handleCloseDeleteModal}
                disabled={isDeleting}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={t("common.cancel")}
              >
                <Text style={styles.modalCancelText}>{t("common.cancel")}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalDeleteBtn,
                  ((!isGoogleUser && !deletePassword.trim()) || isDeleting) &&
                    styles.modalDeleteBtnDisabled,
                ]}
                onPress={() => void handleConfirmDeleteAccount()}
                disabled={
                  (!isGoogleUser && !deletePassword.trim()) || isDeleting
                }
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityState={{
                  disabled:
                    (!isGoogleUser && !deletePassword.trim()) || isDeleting,
                }}
                accessibilityLabel={
                  isGoogleUser
                    ? t("settings.deleteConfirmGoogleAction")
                    : t("settings.deleteConfirmAction")
                }
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text
                    style={[
                      styles.modalDeleteText,
                      !isGoogleUser &&
                        !deletePassword.trim() &&
                        styles.modalDeleteTextDisabled,
                    ]}
                  >
                    {isGoogleUser
                      ? t("settings.deleteConfirmGoogleAction")
                      : t("settings.deleteConfirmAction")}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 112,
  },
  sectionHeader: {
    ...typography.titleCard,
    color: colors.textSecondary,
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
  },
  dangerSectionHeader: {
    color: colors.dangerDark,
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
  googlePill: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: colors.border,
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
  googlePillText: {
    color: colors.textPrimary,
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
  readOnlyInput: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    backgroundColor: "#F1F5F9",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  readOnlyInputText: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
  },
  fieldHint: {
    fontSize: 11.5,
    color: colors.textMuted,
    marginTop: 5,
    lineHeight: 16,
  },
  saveBtn: {
    minHeight: 48,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  saveBtnDisabled: {
    backgroundColor: "#93C5FD",
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  guestUpgradeCard: {
    padding: spacing.lg,
    backgroundColor: "#FFFFFF",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: "#BAE6FD",
    gap: spacing.md,
  },
  guestUpgradeHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  guestUpgradeIconBadge: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  guestUpgradeTextWrap: {
    flex: 1,
    gap: 3,
  },
  guestUpgradeTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  guestUpgradeDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  guestActionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  guestLoginBtn: {
    flex: 1,
    minWidth: 130,
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryDark,
    paddingHorizontal: spacing.md,
  },
  guestLoginBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  guestRegisterBtn: {
    flex: 1,
    minWidth: 130,
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: spacing.md,
  },
  guestRegisterBtnText: {
    color: colors.textPrimary,
    fontSize: 14,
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
  googleIconBadge: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  securityDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: spacing.md,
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
  toggleTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 2.5,
    flexDirection: "row",
    alignItems: "center",
  },
  toggleThumb: {
    width: 23,
    height: 23,
    borderRadius: 11.5,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
    elevation: 2,
  },
  dangerCard: {
    padding: spacing.lg,
    backgroundColor: colors.dangerLight,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: "#FECACA",
    gap: spacing.md,
  },
  dangerDivider: {
    height: 1,
    backgroundColor: "#FECACA",
    marginVertical: spacing.xs,
  },
  dangerHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  dangerIconBadge: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  dangerTextWrap: {
    flex: 1,
    gap: 3,
  },
  dangerTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: colors.dangerDark,
  },
  dangerDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: "#7F1D1D",
  },
  deleteAccountBtn: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radii.sm,
    backgroundColor: "#B91C1C",
  },
  deleteAccountBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.md,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    borderRadius: radii.lg,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  modalTitleWrap: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  modalDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  modalFieldGroup: {
    gap: 2,
  },
  modalPasswordWrap: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    backgroundColor: "#F8FAFC",
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  modalPasswordInput: {
    flex: 1,
    minHeight: 42,
    fontSize: 14,
    color: colors.textPrimary,
  },
  eyeBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  modalError: {
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.danger,
  },
  modalActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  modalCancelBtn: {
    flex: 1,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FFFFFF",
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#334155",
  },
  modalPrimaryIconBadge: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryBtn: {
    flex: 1.3,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
  },
  modalDeleteBtn: {
    flex: 1.3,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    backgroundColor: "#B91C1C",
  },
  modalDeleteBtnDisabled: {
    backgroundColor: colors.border,
  },
  modalDeleteText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  modalDeleteTextDisabled: {
    color: "#64748B",
  },
});
