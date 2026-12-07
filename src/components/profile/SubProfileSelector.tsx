import { Feather } from "@expo/vector-icons";
import React from "react";
import {
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { colors, radii, spacing } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { SubProfile } from "../../types/profile";

export interface SubProfileSelectorProps {
  profiles: SubProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onToggleProfile?: (id: string) => void;
  onAddProfilePress?: () => void;
  onEditProfilePress?: (profile: SubProfile) => void;
}

export const SubProfileSelector: React.FC<SubProfileSelectorProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onToggleProfile,
  onAddProfilePress,
  onEditProfilePress,
}) => {
  const { t } = useLanguage();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t("profile.profiles")}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}
      >
        {profiles.map((profile) => {
          const isSelected = profile.id === activeProfileId;
          const isEnabled = profile.enabled !== false;
          const activeAllergenCount =
            profile.allergens.length +
            (profile.customAllergens?.filter((ca) => ca.enabled !== false).length || 0);
          return (
            <TouchableOpacity
              key={profile.id}
              onPress={() => onSelectProfile(profile.id)}
              activeOpacity={0.8}
              style={[
                styles.profileCard,
                isSelected && styles.profileCardActive,
                !isEnabled && styles.profileCardDisabled,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
            >
              <View style={styles.cardTopRow}>
                <View style={[styles.avatar, !isEnabled && styles.avatarDisabled]}>
                  {profile.avatar && profile.avatar !== "user" ? (
                    <Text
                      style={[
                        styles.avatarEmoji,
                        !isEnabled && styles.avatarEmojiDisabled,
                      ]}
                    >
                      {profile.avatar}
                    </Text>
                  ) : (
                    <Feather
                      name="user"
                      size={18}
                      color={isEnabled ? colors.textPrimary : colors.textMuted}
                    />
                  )}
                </View>
                {onToggleProfile ? (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation?.();
                      onToggleProfile(profile.id);
                    }}
                    activeOpacity={0.85}
                    style={[
                      styles.toggleTrack,
                      {
                        backgroundColor: isEnabled ? colors.primary : "#CBD5E1",
                        justifyContent: isEnabled ? "flex-end" : "flex-start",
                      },
                    ]}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: isEnabled }}
                    accessibilityLabel={`${profile.name} (${isEnabled ? t("profile.active") : t("profile.inactive")})`}
                  >
                    <View style={styles.toggleThumb} />
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={styles.infoWrap}>
                <View style={styles.nameRow}>
                  <Text
                    style={[styles.profileName, !isEnabled && styles.profileNameDisabled]}
                    numberOfLines={1}
                  >
                    {profile.name}
                  </Text>
                  {onEditProfilePress && isSelected ? (
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation?.();
                        onEditProfilePress(profile);
                      }}
                      hitSlop={8}
                      style={styles.editButton}
                      accessibilityLabel={`Edit ${profile.name}`}
                    >
                      <Feather
                        name="edit-2"
                        size={12}
                        color={colors.textSecondary}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
                <Text style={styles.allergenCount}>
                  {activeAllergenCount}{" "}
                  {activeAllergenCount === 1
                    ? t("profile.allergen")
                    : t("profile.allergens")}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
        {profiles.length === 0 ? (
          <TouchableOpacity
            onPress={onAddProfilePress}
            style={styles.emptyPromptCard}
            accessibilityLabel={t("profile.createFirst")}
          >
            <Feather name="user-plus" size={18} color={colors.primary} />
            <Text style={styles.emptyPromptTitle}>
              {t("profile.createFirst")}
            </Text>
            <Text style={styles.emptyPromptSubtitle}>
              {t("profile.addMember")}
            </Text>
          </TouchableOpacity>
        ) : null}
        {profiles.length > 0 && onAddProfilePress ? (
          <TouchableOpacity
            onPress={onAddProfilePress}
            style={styles.addCard}
            accessibilityLabel={t("profile.addMember")}
          >
            <View style={styles.addIcon}>
              <Feather name="plus" size={22} color={colors.textPrimary} />
            </View>
            <Text style={styles.addTitle}>{t("profile.add")}</Text>
            <Text style={styles.addSubtitle}>{t("profile.member")}</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginTop: spacing.lg },
  title: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
  },
  scrollList: { gap: spacing.sm, paddingBottom: 3 },
  profileCard: {
    width: 104,
    minHeight: 96,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: radii.sm,
    backgroundColor: "#FFFFFF",
    justifyContent: "space-between",
  },
  profileCardActive: { borderWidth: 2, borderColor: "#111827" },
  profileCardDisabled: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  avatarDisabled: {
    backgroundColor: "#F1F5F9",
    borderColor: "#E2E8F0",
  },
  avatarEmoji: {
    fontSize: 16,
    lineHeight: 16,
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
    transform: [{ translateY: Platform.OS === "web" ? -1.5 : -0.5 }],
  },
  avatarEmojiDisabled: {
    opacity: 0.45,
  },
  infoWrap: {
    marginTop: 2,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  editButton: {
    padding: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  profileName: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    flexShrink: 1,
  },
  profileNameDisabled: {
    color: "#64748B",
  },
  allergenCount: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.textSecondary,
    marginTop: 1,
  },
  toggleTrack: {
    width: 38,
    height: 22,
    borderRadius: 11,
    padding: 2,
    flexDirection: "row",
    alignItems: "center",
  },
  toggleThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
    elevation: 2,
  },
  addCard: {
    width: 80,
    minHeight: 96,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: radii.sm,
    backgroundColor: "#FFFFFF",
  },
  addIcon: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    marginBottom: 4,
  },
  addTitle: { fontSize: 12, fontWeight: "700", color: colors.textPrimary },
  addSubtitle: { fontSize: 10, color: colors.textSecondary },
  emptyPromptCard: {
    minWidth: 120,
    minHeight: 96,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderStyle: "dashed",
    borderRadius: radii.sm,
    backgroundColor: "#F0F9FF",
    paddingHorizontal: spacing.md,
  },
  emptyPromptTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primaryDark,
    marginTop: 4,
  },
  emptyPromptSubtitle: { fontSize: 10, color: colors.textSecondary },
});
