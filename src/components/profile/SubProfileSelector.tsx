import { Feather } from "@expo/vector-icons";
import React from "react";
import {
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
  onAddProfilePress?: () => void;
  onEditProfilePress?: (profile: SubProfile) => void;
}

export const SubProfileSelector: React.FC<SubProfileSelectorProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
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
          const isActive = profile.id === activeProfileId;
          return (
            <TouchableOpacity
              key={profile.id}
              onPress={() => onSelectProfile(profile.id)}
              style={[styles.profileCard, isActive && styles.profileCardActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
            >
              <View style={styles.cardTopRow}>
                <View style={styles.avatar}>
                  <Feather name="user" size={20} color={colors.textPrimary} />
                </View>
                {isActive && onEditProfilePress ? (
                  <TouchableOpacity
                    onPress={() => onEditProfilePress(profile)}
                    hitSlop={8}
                    style={styles.editButton}
                    accessibilityLabel={`Edit ${profile.name}`}
                  >
                    <Feather
                      name="edit-2"
                      size={14}
                      color={colors.textPrimary}
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
              <Text style={styles.profileName} numberOfLines={1}>
                {profile.name}
              </Text>
              <Text style={styles.allergenCount}>
                {profile.allergens.length}{" "}
                {profile.allergens.length === 1
                  ? t("profile.allergen")
                  : t("profile.allergens")}
              </Text>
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
    width: 96,
    minHeight: 92,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: radii.sm,
    backgroundColor: "#FFFFFF",
  },
  profileCardActive: { borderWidth: 2, borderColor: "#111827" },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  editButton: {
    width: 26,
    height: 26,
    justifyContent: "center",
    alignItems: "center",
  },
  profileName: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  allergenCount: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.textSecondary,
    marginTop: 1,
  },
  addCard: {
    width: 72,
    minHeight: 92,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: radii.sm,
    backgroundColor: "#FFFFFF",
  },
  addIcon: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    marginBottom: 4,
  },
  addTitle: { fontSize: 12, fontWeight: "700", color: colors.textPrimary },
  addSubtitle: { fontSize: 10, color: colors.textSecondary },
  emptyPromptCard: {
    minWidth: 120,
    minHeight: 92,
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
