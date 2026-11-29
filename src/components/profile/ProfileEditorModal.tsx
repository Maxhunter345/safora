import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Keyboard,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
  useWindowDimensions,
} from "react-native";

import { colors, radii, shadows, spacing, typography } from "../../constants/theme";
import { AccountDetails } from "../../hooks/useProfiles";
import { useLanguage } from "../../i18n/LanguageContext";
import { hapticService } from "../../services/hapticService";
import { SubProfile } from "../../types/profile";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type EditableRelationship = "Self" | "Child" | "Partner" | "Other";

const RELATIONSHIP_OPTIONS: {
  value: EditableRelationship;
  labelKey: string;
  icon: React.ComponentProps<typeof Feather>["name"];
}[] = [
  { value: "Self", labelKey: "profile.relationshipSelf", icon: "user" },
  { value: "Child", labelKey: "profile.relationshipChild", icon: "smile" },
  { value: "Partner", labelKey: "profile.relationshipPartner", icon: "heart" },
  { value: "Other", labelKey: "profile.relationshipOther", icon: "users" },
];

const PRESET_AVATARS = [
  "user",
  "🧑",
  "👩",
  "👨",
  "👧",
  "👦",
  "👶",
  "👵",
  "👴",
  "🧕",
  "🧔",
  "🧑‍🍳",
  "🧑‍🎓",
  "🐱",
  "🐶",
  "🐻",
  "🦊",
  "🐼",
  "🐰",
  "🦁",
  "🐸",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export interface ProfileEditorModalProps {
  visible: boolean;
  mode: "account" | "profile";
  account: AccountDetails;
  profileDraft: SubProfile | null;
  canDeleteProfile?: boolean;
  onSaveAccount: (details: AccountDetails) => void;
  onSaveProfile: (profile: SubProfile) => void;
  onDeleteProfile?: (id: string) => void;
  onClose: () => void;
}

export const ProfileEditorModal: React.FC<ProfileEditorModalProps> = ({
  visible,
  mode,
  account,
  profileDraft,
  canDeleteProfile = false,
  onSaveAccount,
  onSaveProfile,
  onDeleteProfile,
  onClose,
}) => {
  const { t } = useLanguage();
  const { height: windowHeight } = useWindowDimensions();

  const [accountForm, setAccountForm] = useState<AccountDetails>(account);
  const [profileForm, setProfileForm] = useState<SubProfile | null>(profileDraft);
  const [prevAccount, setPrevAccount] = useState<AccountDetails>(account);
  const [prevProfileDraft, setPrevProfileDraft] = useState<SubProfile | null>(
    profileDraft,
  );
  const [focusedField, setFocusedField] = useState<
    "accountName" | "accountEmail" | "memberName" | null
  >(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  if (account !== prevAccount) {
    setPrevAccount(account);
    setAccountForm(account);
  }

  if (profileDraft !== prevProfileDraft) {
    setPrevProfileDraft(profileDraft);
    setProfileForm(profileDraft);
  }

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      } catch {
        // Fallback without layout animation
      }
      setKeyboardHeight(e.endCoordinates.height);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      } catch {
        // Fallback without layout animation
      }
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const isEditingMember = mode === "profile" && Boolean(profileForm?.id);
  const canSave =
    mode === "account"
      ? Boolean(accountForm.name.trim() && accountForm.email.trim())
      : Boolean(profileForm && profileForm.name.trim());

  const showDeleteSection =
    mode === "profile" &&
    Boolean(profileForm?.id) &&
    canDeleteProfile &&
    Boolean(onDeleteProfile);

  const handleClose = () => {
    Keyboard.dismiss();
    setFocusedField(null);
    onClose();
  };

  const handleSave = () => {
    if (!canSave) return;
    if (mode === "account") {
      onSaveAccount(accountForm);
      handleClose();
    } else if (profileForm) {
      onSaveProfile(profileForm);
      handleClose();
    }
  };

  const handleDelete = () => {
    if (!profileForm?.id || !onDeleteProfile) return;
    const executeDelete = () => {
      onDeleteProfile(profileForm.id);
      handleClose();
    };

    if (Platform.OS === "web") {
      if (
        typeof window !== "undefined" &&
        typeof window.confirm === "function" &&
        window.confirm(t("profile.deleteMemberConfirmMsg"))
      ) {
        executeDelete();
      }
      return;
    }

    Alert.alert(
      t("profile.deleteMemberConfirmTitle"),
      t("profile.deleteMemberConfirmMsg"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: executeDelete,
        },
      ],
    );
  };

  const getRelationshipMeta = (rel: SubProfile["relationship"]) => {
    const found = RELATIONSHIP_OPTIONS.find((opt) => opt.value === rel);
    return {
      label: found ? t(found.labelKey) : rel,
      icon: found ? found.icon : ("user" as const),
    };
  };

  const selectedAvatar = profileForm?.avatar || "user";
  const hasCustomAvatar = Boolean(selectedAvatar && selectedAvatar !== "user");
  const memberInitials = profileForm ? getInitials(profileForm.name) : "";
  const activeRelMeta = profileForm
    ? getRelationshipMeta(profileForm.relationship)
    : null;

  const headerTitle =
    mode === "account"
      ? t("settings.editAccount")
      : isEditingMember
        ? t("profile.editMember")
        : t("profile.addMember");

  const headerSubtitle =
    mode === "profile"
      ? isEditingMember
        ? t("profile.editMemberSubtitle")
        : t("profile.addMemberSubtitle")
      : null;

  const isFloating = keyboardHeight > 0;
  const modalMaxHeight = isFloating
    ? Math.max(280, windowHeight - keyboardHeight - 40)
    : Math.round(windowHeight * 0.88);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View
        style={[
          styles.overlay,
          isFloating && {
            justifyContent: "flex-end",
            paddingBottom:
              keyboardHeight + (Platform.OS === "android" ? 14 : 8),
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={isFloating ? Keyboard.dismiss : handleClose}
          accessible={false}
        />

        <View
          style={[
            styles.card,
            { maxHeight: modalMaxHeight },
            isFloating && styles.cardFloating,
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.headerTitle}>{headerTitle}</Text>
              {headerSubtitle ? (
                <Text style={styles.headerSubtitle}>{headerSubtitle}</Text>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("common.close")}
            >
              <Feather name="x" size={18} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            keyboardShouldPersistTaps="handled"
          >
            {mode === "account" ? (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>{t("settings.fullName")}</Text>
                  <View
                    style={[
                      styles.inputBox,
                      focusedField === "accountName" && styles.inputBoxFocused,
                    ]}
                  >
                    <TextInput
                      style={styles.input}
                      value={accountForm.name}
                      onChangeText={(text) =>
                        setAccountForm((prev) => ({ ...prev, name: text }))
                      }
                      onFocus={() => setFocusedField("accountName")}
                      onBlur={() => setFocusedField(null)}
                      placeholder={t("settings.fullNamePlaceholder")}
                      placeholderTextColor="#64748B"
                      returnKeyType="next"
                    />
                    {accountForm.name.length > 0 ? (
                      <TouchableOpacity
                        onPress={() =>
                          setAccountForm((prev) => ({ ...prev, name: "" }))
                        }
                        style={styles.clearBtn}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={t("common.clearInput")}
                      >
                        <Feather name="x-circle" size={16} color="#64748B" />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>Email</Text>
                  <View
                    style={[
                      styles.inputBox,
                      focusedField === "accountEmail" && styles.inputBoxFocused,
                    ]}
                  >
                    <TextInput
                      style={styles.input}
                      value={accountForm.email}
                      onChangeText={(text) =>
                        setAccountForm((prev) => ({ ...prev, email: text }))
                      }
                      onFocus={() => setFocusedField("accountEmail")}
                      onBlur={() => setFocusedField(null)}
                      placeholder="email@example.com"
                      placeholderTextColor="#64748B"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      returnKeyType="done"
                      onSubmitEditing={handleSave}
                    />
                  </View>
                </View>
              </>
            ) : profileForm ? (
              <>
                {/* Live Profile Preview */}
                <View style={styles.previewCard}>
                  <View style={styles.previewAvatar}>
                    {hasCustomAvatar ? (
                      <Text style={styles.previewEmoji}>{selectedAvatar}</Text>
                    ) : memberInitials ? (
                      <Text style={styles.previewInitials}>
                        {memberInitials}
                      </Text>
                    ) : (
                      <Feather
                        name="user"
                        size={20}
                        color={colors.primaryDark}
                      />
                    )}
                  </View>
                  <View style={styles.previewTextWrap}>
                    <Text
                      style={[
                        styles.previewName,
                        !profileForm.name.trim() && styles.previewNameEmpty,
                      ]}
                      numberOfLines={1}
                    >
                      {profileForm.name.trim() || t("profile.previewUnnamed")}
                    </Text>
                    {activeRelMeta ? (
                      <View style={styles.previewRelBadge}>
                        <Feather
                          name={activeRelMeta.icon}
                          size={11}
                          color="#334155"
                        />
                        <Text style={styles.previewRelText}>
                          {activeRelMeta.label}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {/* Member Name Input */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>
                    {t("profile.memberName")}
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      focusedField === "memberName" && styles.inputBoxFocused,
                    ]}
                  >
                    <TextInput
                      style={styles.input}
                      value={profileForm.name}
                      onChangeText={(text) =>
                        setProfileForm(
                          (prev) => prev && { ...prev, name: text },
                        )
                      }
                      onFocus={() => setFocusedField("memberName")}
                      onBlur={() => setFocusedField(null)}
                      placeholder={t("profile.memberNamePlaceholder")}
                      placeholderTextColor="#64748B"
                      returnKeyType="done"
                      onSubmitEditing={handleSave}
                    />
                    {profileForm.name.length > 0 ? (
                      <TouchableOpacity
                        onPress={() =>
                          setProfileForm(
                            (prev) => prev && { ...prev, name: "" },
                          )
                        }
                        style={styles.clearBtn}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={t("common.clearInput")}
                      >
                        <Feather name="x-circle" size={16} color="#64748B" />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>

                {/* Profile Avatar Picker (matching AddCustomAllergenModal icon grid) */}
                <View style={styles.fieldGroup}>
                  <View style={styles.avatarHeaderRow}>
                    <Text style={styles.inputLabel}>
                      {t("profile.chooseAvatar")}
                    </Text>
                    <Text style={styles.selectedAvatarPreview}>
                      {t("profile.customIconSelected")}:{" "}
                      {hasCustomAvatar
                        ? selectedAvatar
                        : t("profile.avatarDefault")}
                    </Text>
                  </View>
                  <Text style={styles.fieldHint}>
                    {t("profile.chooseAvatarHint")}
                  </Text>
                  <View style={styles.avatarGrid}>
                    {PRESET_AVATARS.map((avatarOption) => {
                      const isSelected = selectedAvatar === avatarOption;
                      const isDefaultOption = avatarOption === "user";
                      return (
                        <TouchableOpacity
                          key={avatarOption}
                          style={[
                            styles.avatarChoice,
                            isSelected && styles.avatarChoiceSelected,
                          ]}
                          onPress={() => {
                            void hapticService.selection();
                            setProfileForm(
                              (prev) =>
                                prev && { ...prev, avatar: avatarOption },
                            );
                          }}
                          activeOpacity={0.75}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: isSelected }}
                          accessibilityLabel={
                            isDefaultOption
                              ? t("profile.avatarDefault")
                              : avatarOption
                          }
                        >
                          {isDefaultOption ? (
                            memberInitials ? (
                              <Text style={styles.avatarDefaultInitials}>
                                {memberInitials}
                              </Text>
                            ) : (
                              <Feather
                                name="user"
                                size={18}
                                color={
                                  isSelected
                                    ? colors.primaryDark
                                    : colors.textSecondary
                                }
                              />
                            )
                          ) : (
                            <Text style={styles.avatarChoiceEmoji}>
                              {avatarOption}
                            </Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Relationship Selector Grid */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>
                    {t("profile.relationship")}
                  </Text>
                  <View style={styles.relationshipGrid}>
                    {RELATIONSHIP_OPTIONS.map((opt) => {
                      const isSelected = profileForm.relationship === opt.value;
                      const label = t(opt.labelKey);
                      return (
                        <TouchableOpacity
                          key={opt.value}
                          style={[
                            styles.relCard,
                            isSelected && styles.relCardSelected,
                          ]}
                          activeOpacity={0.8}
                          onPress={() => {
                            void hapticService.selection();
                            setProfileForm(
                              (prev) =>
                                prev && { ...prev, relationship: opt.value },
                            );
                          }}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: isSelected }}
                          accessibilityLabel={label}
                        >
                          <View style={styles.relCardLeft}>
                            <View
                              style={[
                                styles.relIconBox,
                                isSelected && styles.relIconBoxSelected,
                              ]}
                            >
                              <Feather
                                name={opt.icon}
                                size={15}
                                color={
                                  isSelected
                                    ? colors.primaryDark
                                    : colors.textSecondary
                                }
                              />
                            </View>
                            <Text
                              style={[
                                styles.relLabel,
                                isSelected && styles.relLabelSelected,
                              ]}
                              numberOfLines={1}
                            >
                              {label}
                            </Text>
                          </View>
                          {isSelected ? (
                            <View style={styles.relCheckCircle}>
                              <Feather name="check" size={11} color="#FFFFFF" />
                            </View>
                          ) : null}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {showDeleteSection ? (
                  <View style={styles.dangerZone}>
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={handleDelete}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel={t("profile.deleteMember")}
                    >
                      <Feather
                        name="trash-2"
                        size={15}
                        color={colors.dangerDark}
                      />
                      <Text style={styles.deleteBtnText}>
                        {t("profile.deleteMember")}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </>
            ) : null}
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={handleClose}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={t("common.cancel")}
            >
              <Text style={styles.cancelBtnText}>{t("common.cancel")}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSave }}
              accessibilityLabel={t("common.save")}
            >
              <Text
                style={[
                  styles.saveBtnText,
                  !canSave && styles.saveBtnTextDisabled,
                ]}
              >
                {t("common.save")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.md,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
  },
  card: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    ...shadows.lg,
  },
  cardFloating: {
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: spacing.md,
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    ...typography.titleSection,
    fontSize: 17,
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flexGrow: 1,
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  previewCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: "#BAE6FD",
    alignItems: "center",
    justifyContent: "center",
  },
  previewEmoji: {
    fontSize: 24,
    lineHeight: 24,
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
    transform: [{ translateY: Platform.OS === "web" ? -1.5 : -0.5 }],
  },
  previewInitials: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.primaryDark,
    letterSpacing: 0.4,
  },
  previewTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  previewName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  previewNameEmpty: {
    color: "#64748B",
    fontWeight: "500",
  },
  previewRelBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewRelText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#334155",
  },
  fieldGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  fieldHint: {
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: -2,
  },
  inputBox: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  inputBoxFocused: {
    borderColor: colors.borderFocus,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minHeight: 42,
    fontSize: 14.5,
    color: colors.textPrimary,
    paddingVertical: 6,
  },
  clearBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: spacing.xs,
  },
  avatarHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  selectedAvatarPreview: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.primaryDark,
  },
  avatarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingVertical: 2,
  },
  avatarChoice: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarChoiceSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  avatarChoiceEmoji: {
    fontSize: 22,
    lineHeight: 22,
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
    transform: [{ translateY: Platform.OS === "web" ? -1.5 : -0.5 }],
  },
  avatarDefaultInitials: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primaryDark,
  },
  relationshipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: 2,
  },
  relCard: {
    flexGrow: 1,
    flexBasis: "47%",
    minWidth: 126,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  relCardSelected: {
    borderColor: colors.primary,
    backgroundColor: "#F0F9FF",
  },
  relCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  relIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  relIconBoxSelected: {
    backgroundColor: colors.primaryLight,
  },
  relLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
    flexShrink: 1,
  },
  relLabelSelected: {
    color: colors.textPrimary,
    fontWeight: "700",
  },
  relCheckCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  dangerZone: {
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  deleteBtn: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: colors.dangerLight,
  },
  deleteBtnText: {
    color: colors.dangerDark,
    fontSize: 13.5,
    fontWeight: "700",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#334155",
  },
  saveBtn: {
    flex: 1.4,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.textPrimary,
  },
  saveBtnDisabled: {
    backgroundColor: colors.border,
  },
  saveBtnText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: colors.textInverse,
  },
  saveBtnTextDisabled: {
    color: "#64748B",
  },
});
