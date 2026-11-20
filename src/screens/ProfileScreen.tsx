import React, { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useRouter } from "expo-router";
import { getAllergenById } from "../constants/allergens";
import { colors, radii, spacing, typography } from "../constants/theme";
import { useAuth } from "../hooks/useAuth";
import { useProfiles } from "../hooks/useProfiles";
import { useLanguage } from "../i18n/LanguageContext";
import { useToast } from "../context/ToastContext";
import { checkIsOnline } from "../services/networkQualityService";
import { AllergenDefinition } from "../types/allergen";
import { SubProfile } from "../types/profile";

import { AllergenCatalogGrid } from "../components/profile/AllergenCatalogGrid";
import { AllergenInfoModal } from "../components/profile/AllergenInfoModal";
import { AllergenSwipeRow } from "../components/profile/AllergenSwipeRow";
import { ProfileAccountCard } from "../components/profile/ProfileAccountCard";
import { ProfileEditorModal } from "../components/profile/ProfileEditorModal";
import { SubProfileSelector } from "../components/profile/SubProfileSelector";
import { biometricService } from "../services/biometricService";
import { fetchCustomAllergenDerivatives } from "../services/openFoodFactsService";

function generateCustomAllergenId() {
  return `custom_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export const ProfileScreen: React.FC = () => {
  const router = useRouter();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const {
    account,
    subProfiles,
    activeProfile,
    activeAllergens,
    activeProfileId,
    syncError,
    isSaving,
    switchProfile,
    toggleAllergen,
    removeAllergen,
    addCustomAllergen,
    removeCustomAllergen,
    addSubProfile,
    updateAccount,
    updateSubProfile,
  } = useProfiles();
  const { user, isGuest, logout } = useAuth();

  const [customAllergen, setCustomAllergen] = useState("");
  const [isFetchingCustom, setIsFetchingCustom] = useState(false);
  const [editorModalVisible, setEditorModalVisible] = useState(false);
  const [editorMode, setEditorMode] = useState<"account" | "profile">(
    "account",
  );
  const [profileDraft, setProfileDraft] = useState<SubProfile | null>(null);
  const [selectedInfoAllergen, setSelectedInfoAllergen] =
    useState<AllergenDefinition | null>(null);

  const handleAddCustom = async () => {
    const trimmed = customAllergen.trim();
    if (!trimmed) return;
    if (!activeProfile) {
      Alert.alert(t("profile.noProfileTitle"), t("profile.noProfileMessage"), [
        { text: t("profile.createFirst"), onPress: handleOpenAddProfile },
        { text: t("common.cancel"), style: "cancel" },
      ]);
      return;
    }

    try {
      setIsFetchingCustom(true);
      // imported at top
      const derivatives = await fetchCustomAllergenDerivatives(trimmed);

      const newCustomAllergen = {
        id: generateCustomAllergenId(),
        name: trimmed,
        derivatives: [trimmed.toLowerCase(), ...derivatives],
      };

      addCustomAllergen(newCustomAllergen);
      setCustomAllergen("");
    } catch (error) {
      console.error(error);
      Alert.alert(t("settings.updateFailed"), t("profile.loadFailed"));
    } finally {
      setIsFetchingCustom(false);
    }
  };

  const handleToggleCatalogAllergen = (allergenId: string) => {
    if (!activeProfile) {
      Alert.alert(t("profile.noProfileTitle"), t("profile.noProfileMessage"), [
        { text: t("profile.createFirst"), onPress: handleOpenAddProfile },
        { text: t("common.cancel"), style: "cancel" },
      ]);
      return;
    }
    toggleAllergen(allergenId);
  };

  const handleOpenAccountEditor = () => {
    router.push("/settings");
  };

  const checkBiometricBeforeAction = async (): Promise<boolean> => {
    const isEnabled = await biometricService.isLockEnabled();
    if (!isEnabled) return true;
    return await biometricService.authenticate(t("settings.biometricPrompt"));
  };

  const handleOpenProfileEditor = async (profile: SubProfile) => {
    const allowed = await checkBiometricBeforeAction();
    if (!allowed) return;
    setEditorMode("profile");
    setProfileDraft(profile);
    setEditorModalVisible(true);
  };

  const handleOpenAddProfile = async () => {
    const allowed = await checkBiometricBeforeAction();
    if (!allowed) return;
    setEditorMode("profile");
    setProfileDraft({
      id: "",
      name: "",
      avatar: "user",
      relationship: "Child",
      allergens: [],
      createdAt: Date.now(),
    });
    setEditorModalVisible(true);
  };

  const handleSaveProfile = (draft: SubProfile) => {
    if (!draft.name.trim()) return;
    if (!draft.id) {
      addSubProfile(draft.name, draft.relationship);
    } else {
      updateSubProfile(draft.id, draft.name, draft.relationship);
    }
  };

  const handleLogout = () => {
    Alert.alert(t("profile.logout"), t("profile.logoutConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("profile.logout"),
        style: "destructive",
        onPress: () => logout(),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>{t("profile.title")}</Text>
        </View>

        {/* 1. Modular Account Card */}
        <ProfileAccountCard
          account={account}
          isGuest={isGuest}
          userEmail={user?.email}
          onEditPress={handleOpenAccountEditor}
          onLogoutPress={handleLogout}
        />

        <View style={styles.divider} />

        {isSaving && (
          <View style={styles.savingBanner}>
            <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={styles.savingText}>{t("connection.saving")}</Text>
          </View>
        )}

        {syncError && (
          <Text style={{ color: colors.danger, marginBottom: spacing.md }}>
            {syncError}
          </Text>
        )}

        {/* 2. Sub-Profiles Family Selector */}
        <SubProfileSelector
          profiles={subProfiles}
          activeProfileId={activeProfileId}
          onSelectProfile={switchProfile}
          onAddProfilePress={handleOpenAddProfile}
          onEditProfilePress={handleOpenProfileEditor}
        />

        {/* 3. Section Allergen */}
        <View style={styles.allergenSection}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                {t("profile.allergens")}
                {activeProfile ? ` (${activeProfile.name})` : ""}
              </Text>
              <Text style={styles.sectionSubtitle}>
                {t("profile.swipeToDelete")}
              </Text>
            </View>
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>
                {activeAllergens.length + (activeProfile?.customAllergens?.length || 0)} {t("profile.active")}
              </Text>
            </View>
          </View>

          {/* Custom Allergen Input Box */}
          <Text style={styles.inputLabel}>{t("profile.customAllergen")}</Text>
          <View style={styles.customInputRow}>
            <TextInput
              style={styles.customInput}
              placeholder={t("profile.customPlaceholder")}
              placeholderTextColor={colors.textMuted}
              value={customAllergen}
              onChangeText={setCustomAllergen}
              onSubmitEditing={handleAddCustom}
              returnKeyType="done"
              editable={!isFetchingCustom}
            />
            <TouchableOpacity
              style={[
                styles.addButton,
                (!customAllergen.trim() || isFetchingCustom) &&
                  styles.addButtonDisabled,
              ]}
              onPress={handleAddCustom}
              disabled={!customAllergen.trim() || isFetchingCustom}
            >
              <Text style={styles.addButtonText}>
                {isFetchingCustom ? "..." : t("profile.add")}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Active Saved Allergens List */}
          <View style={styles.savedSection}>
            <Text style={styles.subHeaderLabel}>
              {t("profile.registeredAllergens")}
            </Text>

            {!activeProfile ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>{t("profile.noProfile")}</Text>
                <TouchableOpacity
                  style={styles.createFirstProfileBtn}
                  onPress={handleOpenAddProfile}
                >
                  <Text style={styles.createFirstProfileBtnText}>
                    {t("profile.createNew")}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : activeAllergens.length === 0 &&
              (!activeProfile.customAllergens ||
                activeProfile.customAllergens.length === 0) ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>{t("profile.noAllergens")}</Text>
              </View>
            ) : (
              <View style={styles.savedList}>
                {/* Standard Allergens */}
                {activeAllergens.map((allergenId) => {
                  const def = getAllergenById(allergenId);
                  const name =
                    def?.name ||
                    allergenId.charAt(0).toUpperCase() + allergenId.slice(1);
                  return (
                    <AllergenSwipeRow
                      key={allergenId}
                      id={allergenId}
                      name={name}
                      icon={def?.icon}
                      onDelete={removeAllergen}
                      onPress={() => def && setSelectedInfoAllergen(def)}
                    />
                  );
                })}
                {/* Custom Allergens */}
                {activeProfile.customAllergens?.map((ca) => (
                  <AllergenSwipeRow
                    key={ca.id}
                    id={ca.id}
                    name={`${ca.name} (Custom)`}
                    icon="🏷️"
                    onDelete={removeCustomAllergen}
                    onPress={() =>
                      setSelectedInfoAllergen({
                        id: ca.id,
                        name: `${ca.name} (Custom)`,
                        icon: "⚠️",
                        category: "Custom API",
                        derivatives: ca.derivatives,
                        description:
                          "Alergen kustom ini didapatkan dari Open Food Facts API. Sistem akan mendeteksi seluruh variasi dan turunannya pada teks komposisi makanan.",
                      })
                    }
                  />
                ))}
              </View>
            )}
          </View>

          {/* Catalog Grid */}
          <View style={styles.catalogWrap}>
            <Text style={styles.subHeaderLabel}>
              {t("profile.popularAllergens")}
            </Text>
            <AllergenCatalogGrid
              activeAllergens={activeAllergens}
              onToggleAllergen={handleToggleCatalogAllergen}
              onShowInfo={(def) => setSelectedInfoAllergen(def)}
            />
          </View>
        </View>
      </ScrollView>

      {/* Modular Modals */}
      <ProfileEditorModal
        visible={editorModalVisible}
        mode={editorMode}
        account={account}
        profileDraft={profileDraft}
        onSaveAccount={updateAccount}
        onSaveProfile={handleSaveProfile}
        onClose={() => setEditorModalVisible(false)}
      />

      <AllergenInfoModal
        allergen={selectedInfoAllergen}
        onClose={() => setSelectedInfoAllergen(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: 40,
  },
  pageHeader: {
    marginBottom: spacing.md,
  },
  pageTitle: {
    ...typography.titlePage,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.lg,
  },
  allergenSection: {
    marginTop: spacing.xl,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.titleSection,
  },
  sectionSubtitle: {
    ...typography.subtitle,
    marginTop: 2,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: colors.border,
  },
  countPillText: {
    ...typography.pillText,
    color: colors.textSecondary,
  },
  inputLabel: {
    ...typography.subtitleBold,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  customInputRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  customInput: {
    flex: 1,
    height: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: "#F8FAFC",
    color: colors.textPrimary,
    fontSize: 14,
  },
  addButton: {
    minWidth: 72,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: radii.sm,
    backgroundColor: "#111827",
  },
  addButtonDisabled: {
    backgroundColor: "#CBD5E1",
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  savedSection: {
    marginBottom: spacing.lg,
  },
  subHeaderLabel: {
    ...typography.subtitleBold,
    marginBottom: spacing.xs,
  },
  emptyCard: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: "#F8FAFC",
  },
  emptyText: {
    ...typography.subtitle,
  },
  createFirstProfileBtn: {
    marginTop: spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    alignSelf: "flex-start",
  },
  createFirstProfileBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  savedList: {
    gap: spacing.sm,
  },
  catalogWrap: {
    marginTop: spacing.md,
  },
  savingBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
  },
  savingText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },
});
