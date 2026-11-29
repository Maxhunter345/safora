import React, { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useRouter } from "expo-router";
import { colors, radii, spacing, typography } from "../constants/theme";
import { useAuth } from "../hooks/useAuth";
import { useProfiles } from "../hooks/useProfiles";
import { useLanguage } from "../i18n/LanguageContext";
import { AllergenDefinition } from "../types/allergen";
import { SubProfile } from "../types/profile";

import { AddCustomAllergenModal } from "../components/profile/AddCustomAllergenModal";
import { AllergenCatalogGrid } from "../components/profile/AllergenCatalogGrid";
import { AllergenInfoModal } from "../components/profile/AllergenInfoModal";
import { ProfileAccountCard } from "../components/profile/ProfileAccountCard";
import { ProfileEditorModal } from "../components/profile/ProfileEditorModal";
import { SubProfileSelector } from "../components/profile/SubProfileSelector";
import { biometricService } from "../services/biometricService";

function generateCustomAllergenId() {
  return `custom_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export const ProfileScreen: React.FC = () => {
  const router = useRouter();
  const { t } = useLanguage();
  const {
    account,
    subProfiles,
    activeProfile,
    activeAllergens,
    activeProfileId,
    syncError,
    switchProfile,
    toggleSubProfileEnabled,
    toggleAllergen,
    removeAllergen,
    addCustomAllergen,
    removeCustomAllergen,
    toggleCustomAllergen,
    addSubProfile,
    updateAccount,
    updateSubProfile,
    deleteSubProfile,
  } = useProfiles();
  const { user, isGuest, logout } = useAuth();

  const [addCustomModalVisible, setAddCustomModalVisible] = useState(false);
  const [editorModalVisible, setEditorModalVisible] = useState(false);
  const [editorMode, setEditorMode] = useState<"account" | "profile">(
    "account",
  );
  const [profileDraft, setProfileDraft] = useState<SubProfile | null>(null);
  const [selectedInfoAllergen, setSelectedInfoAllergen] =
    useState<AllergenDefinition | null>(null);

  const handleSaveCustomAllergen = (
    name: string,
    icon: string,
    description: string,
    derivatives: string[] = []
  ) => {
    if (!name.trim()) return;
    const combinedDerivatives = Array.from(
      new Set([
        name.trim().toLowerCase(),
        ...derivatives.map((d) => d.trim().toLowerCase()).filter(Boolean),
      ])
    );
    const newCustomAllergen = {
      id: generateCustomAllergenId(),
      name: name.trim(),
      icon: icon || "☕",
      description: description.trim() || undefined,
      derivatives: combinedDerivatives,
      enabled: true,
    };
    addCustomAllergen(newCustomAllergen);
  };

  const handleToggleCustomAllergen = (id: string) => {
    toggleCustomAllergen(id);
  };

  const handleDeleteCustomAllergen = (id: string) => {
    removeCustomAllergen(id);
  };

  const handleToggleCatalogAllergen = (allergenId: string) => {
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
      addSubProfile(draft.name, draft.relationship, [], draft.avatar);
    } else {
      updateSubProfile(draft.id, draft.name, draft.relationship, draft.avatar);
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
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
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
          onToggleProfile={toggleSubProfileEnabled}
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
                {activeProfile && activeProfile.enabled === false
                  ? t("profile.disabledFromScan")
                  : t("profile.catalogHint")}
              </Text>
            </View>
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>
                {activeAllergens.length +
                  (activeProfile?.customAllergens?.filter(
                    (ca) => ca.enabled !== false,
                  ).length || 0)}{" "}
                {t("profile.active")}
              </Text>
            </View>
          </View>

          {/* Catalog Grid with Integrated Custom Allergens & Add Button */}
          <View style={styles.catalogWrap}>
            <AllergenCatalogGrid
              activeAllergens={activeAllergens}
              customAllergens={activeProfile?.customAllergens}
              onToggleAllergen={handleToggleCatalogAllergen}
              onToggleCustomAllergen={handleToggleCustomAllergen}
              onShowInfo={(def) => setSelectedInfoAllergen(def)}
              onAddCustomPress={() => setAddCustomModalVisible(true)}
            />
          </View>
        </View>
      </ScrollView>

      {/* Modular Modals */}
      <AddCustomAllergenModal
        visible={addCustomModalVisible}
        onClose={() => setAddCustomModalVisible(false)}
        onSave={handleSaveCustomAllergen}
      />

      <ProfileEditorModal
        visible={editorModalVisible}
        mode={editorMode}
        account={account}
        profileDraft={profileDraft}
        canDeleteProfile={Boolean(
          profileDraft?.id &&
            profileDraft.id !== "sub-self" &&
            subProfiles.length > 1,
        )}
        onSaveAccount={updateAccount}
        onSaveProfile={handleSaveProfile}
        onDeleteProfile={deleteSubProfile}
        onClose={() => setEditorModalVisible(false)}
      />

      <AllergenInfoModal
        allergen={selectedInfoAllergen}
        onClose={() => setSelectedInfoAllergen(null)}
        onDelete={handleDeleteCustomAllergen}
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
    paddingBottom: 96,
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
  catalogWrap: {
    marginTop: spacing.sm,
  },
});
