import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radii, spacing, typography } from "../../constants/theme";
import { AccountDetails } from "../../hooks/useProfiles";
import { useLanguage } from "../../i18n/LanguageContext";
import { SubProfile } from "../../types/profile";

export interface ProfileEditorModalProps {
  visible: boolean;
  mode: "account" | "profile";
  account: AccountDetails;
  profileDraft: SubProfile | null;
  onSaveAccount: (details: AccountDetails) => void;
  onSaveProfile: (profile: SubProfile) => void;
  onClose: () => void;
}

export const ProfileEditorModal: React.FC<ProfileEditorModalProps> = ({
  visible,
  mode,
  account,
  profileDraft,
  onSaveAccount,
  onSaveProfile,
  onClose,
}) => {
  const { t } = useLanguage();
  const [accountForm, setAccountForm] = useState<AccountDetails>(account);
  const [profileForm, setProfileForm] = useState<SubProfile | null>(profileDraft);
  const [prevAccount, setPrevAccount] = useState<AccountDetails>(account);
  const [prevProfileDraft, setPrevProfileDraft] = useState<SubProfile | null>(profileDraft);

  if (account !== prevAccount) {
    setPrevAccount(account);
    setAccountForm(account);
  }

  if (profileDraft !== prevProfileDraft) {
    setPrevProfileDraft(profileDraft);
    setProfileForm(profileDraft);
  }

  const handleSave = () => {
    if (mode === "account") {
      if (accountForm.name.trim() && accountForm.email.trim()) {
        onSaveAccount(accountForm);
        onClose();
      }
    } else if (profileForm && profileForm.name.trim()) {
      onSaveProfile(profileForm);
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} hitSlop={12}>
            <Feather name="x" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {mode === "account"
              ? t("settings.editAccount")
              : profileForm?.id
                ? t("profile.editMember")
                : t("profile.addMember")}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.content}>
          {mode === "account" ? (
            <>
              <Text style={styles.inputLabel}>{t("settings.fullName")}</Text>
              <TextInput
                style={styles.input}
                value={accountForm.name}
                onChangeText={(text) =>
                  setAccountForm((prev) => ({ ...prev, name: text }))
                }
                placeholder={t("settings.fullNamePlaceholder")}
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={styles.input}
                value={accountForm.email}
                onChangeText={(text) =>
                  setAccountForm((prev) => ({ ...prev, email: text }))
                }
                placeholder="email@example.com"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </>
          ) : profileForm ? (
            <>
              <Text style={styles.inputLabel}>{t("profile.memberName")}</Text>
              <TextInput
                style={styles.input}
                value={profileForm.name}
                onChangeText={(text) =>
                  setProfileForm((prev) => prev && { ...prev, name: text })
                }
                placeholder={t("profile.memberNamePlaceholder")}
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.inputLabel}>{t("profile.relationship")}</Text>
              <View style={styles.relationshipRow}>
                {(["Self", "Child", "Partner", "Other"] as const).map((rel) => {
                  const isSelected = profileForm.relationship === rel;
                  return (
                    <TouchableOpacity
                      key={rel}
                      style={[
                        styles.relChip,
                        isSelected && styles.relChipSelected,
                      ]}
                      onPress={() =>
                        setProfileForm(
                          (prev) => prev && { ...prev, relationship: rel },
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.relText,
                          isSelected && styles.relTextSelected,
                        ]}
                      >
                        {rel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : null}

          <TouchableOpacity style={styles.submitBtn} onPress={handleSave}>
            <Text style={styles.submitBtnText}>{t("common.save")}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    ...typography.titleSection,
  },
  content: {
    padding: spacing.lg,
  },
  inputLabel: {
    ...typography.subtitleBold,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: "#F8FAFC",
    color: colors.textPrimary,
    fontSize: 14,
  },
  relationshipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  relChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    backgroundColor: "#FFFFFF",
  },
  relChipSelected: {
    backgroundColor: "#111827",
    borderColor: "#111827",
  },
  relText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  relTextSelected: {
    color: "#FFFFFF",
  },
  submitBtn: {
    marginTop: spacing.xxl,
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    backgroundColor: "#111827",
  },
  submitBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
