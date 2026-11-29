import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { STANDARD_ALLERGENS } from "../../constants/allergens";
import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { hapticService } from "../../services/hapticService";
import { AllergenDefinition } from "../../types/allergen";
import { CustomAllergen } from "../../types/profile";

export interface AllergenCatalogGridProps {
  activeAllergens: string[];
  customAllergens?: CustomAllergen[];
  onToggleAllergen: (allergenId: string) => void;
  onToggleCustomAllergen?: (customId: string) => void;
  onShowInfo: (allergen: AllergenDefinition) => void;
  onAddCustomPress?: () => void;
}

interface CustomPillToggleProps {
  checked: boolean;
  onToggle: () => void;
  activeColor?: string;
  inactiveColor?: string;
}

const CustomPillToggle: React.FC<CustomPillToggleProps> = ({
  checked,
  onToggle,
  activeColor = colors.primary,
  inactiveColor = "#94A3B8",
}) => {
  return (
    <TouchableOpacity
      onPress={onToggle}
      activeOpacity={0.85}
      style={[
        styles.toggleTrack,
        {
          backgroundColor: checked ? activeColor : inactiveColor,
          justifyContent: checked ? "flex-end" : "flex-start",
        },
      ]}
      accessibilityRole="switch"
      accessibilityState={{ checked }}
    >
      <View style={styles.toggleThumb} />
    </TouchableOpacity>
  );
};

export const AllergenCatalogGrid: React.FC<AllergenCatalogGridProps> = ({
  activeAllergens,
  customAllergens,
  onToggleAllergen,
  onToggleCustomAllergen,
  onShowInfo,
  onAddCustomPress,
}) => {
  const { t } = useLanguage();

  const handleToggle = (id: string) => {
    void hapticService.selection();
    onToggleAllergen(id);
  };

  const handleToggleCustom = (id: string) => {
    void hapticService.selection();
    onToggleCustomAllergen?.(id);
  };

  return (
    <View style={styles.container}>
      <View style={styles.optionsList}>
        {STANDARD_ALLERGENS.map((allergen) => {
          const isSelected = activeAllergens.some(
            (a) => a.toLowerCase() === allergen.id.toLowerCase(),
          );

          return (
            <View
              key={allergen.id}
              style={[
                styles.optionRow,
                isSelected && styles.optionRowActive,
              ]}
            >
              {/* Left: Allergen Icon */}
              <View style={styles.iconContainer}>
                <Text style={styles.iconEmoji}>{allergen.icon || "⚠️"}</Text>
              </View>

              {/* Center: Category Name & Subtitle */}
              <TouchableOpacity
                style={styles.nameContainer}
                onPress={() => handleToggle(allergen.id)}
                activeOpacity={0.7}
              >
                <Text style={styles.optionName}>{allergen.name}</Text>
                {allergen.category ? (
                  <Text style={styles.optionCategory}>{allergen.category}</Text>
                ) : null}
              </TouchableOpacity>

              {/* Right: iOS-Style Custom Pill Toggle + Chevron */}
              <View style={styles.rightActionsRow}>
                <CustomPillToggle
                  checked={isSelected}
                  onToggle={() => handleToggle(allergen.id)}
                  activeColor={colors.primary}
                  inactiveColor="#94A3B8"
                />

                <TouchableOpacity
                  style={styles.chevronBtn}
                  onPress={() => onShowInfo(allergen)}
                  hitSlop={{ top: 12, bottom: 12, left: 6, right: 12 }}
                  accessibilityRole="button"
                  accessibilityLabel={`${t("common.info")} ${allergen.name}`}
                >
                  <Feather
                    name="chevron-right"
                    size={20}
                    color="#94A3B8"
                  />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* Custom Allergens Section */}
        {customAllergens && customAllergens.length > 0 && (
          <>
            <View style={styles.customSectionHeader}>
              <Text style={styles.customSectionTitle}>
                {t("profile.customSectionTitle")}
              </Text>
              <Text style={styles.customSectionSubtitle}>
                {t("profile.customSectionSubtitle")}
              </Text>
            </View>

            {customAllergens.map((ca) => {
              const isEnabled = ca.enabled !== false;
              const customDef: AllergenDefinition = {
                id: ca.id,
                name: ca.name,
                icon: ca.icon || "🏷️",
                category: t("profile.customCategory"),
                derivatives: ca.derivatives || [ca.name.toLowerCase()],
                description: ca.description || t("profile.customDefaultDesc"),
              };

              return (
                <View
                  key={ca.id}
                  style={[
                    styles.optionRow,
                    isEnabled && styles.optionRowActive,
                  ]}
                >
                  {/* Left: Custom Icon */}
                  <View style={styles.iconContainer}>
                    <Text style={styles.iconEmoji}>{ca.icon || "🏷️"}</Text>
                  </View>

                  {/* Center: Custom Name & Subtitle */}
                  <TouchableOpacity
                    style={styles.nameContainer}
                    onPress={() => handleToggleCustom(ca.id)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.optionName}>{ca.name}</Text>
                    <Text style={styles.optionCategory}>
                      {t("profile.customCategory")}
                    </Text>
                  </TouchableOpacity>

                  {/* Right: Toggle + Chevron */}
                  <View style={styles.rightActionsRow}>
                    <CustomPillToggle
                      checked={isEnabled}
                      onToggle={() => handleToggleCustom(ca.id)}
                      activeColor={colors.primary}
                      inactiveColor="#94A3B8"
                    />

                    <TouchableOpacity
                      style={styles.chevronBtn}
                      onPress={() => onShowInfo(customDef)}
                      hitSlop={{ top: 12, bottom: 12, left: 6, right: 12 }}
                      accessibilityRole="button"
                      accessibilityLabel={`${t("common.info")} ${ca.name}`}
                    >
                      <Feather
                        name="chevron-right"
                        size={20}
                        color="#94A3B8"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {/* Add Custom Allergen Button */}
        {onAddCustomPress && (
          <TouchableOpacity
            style={styles.addCustomBtn}
            onPress={() => {
              void hapticService.selection();
              onAddCustomPress();
            }}
            activeOpacity={0.8}
          >
            <View style={styles.addCustomIconCircle}>
              <Feather name="plus" size={20} color={colors.primary} />
            </View>
            <View style={styles.addCustomTextWrap}>
              <Text style={styles.addCustomBtnTitle}>
                {t("profile.addCustomBtnTitle")}
              </Text>
              <Text style={styles.addCustomBtnSubtitle}>
                {t("profile.addCustomBtnSubtitle")}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {},
  optionsList: {
    gap: spacing.sm,
  },
  optionRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: radii.md,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  optionRowActive: {
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  iconEmoji: {
    fontSize: 22,
  },
  nameContainer: {
    flex: 1,
    justifyContent: "center",
  },
  optionName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
    lineHeight: 20,
  },
  optionCategory: {
    fontSize: 12,
    fontWeight: "400",
    color: "#64748B",
    marginTop: 2,
  },
  rightActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
  chevronBtn: {
    width: 24,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  customSectionHeader: {
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  customSectionTitle: {
    ...typography.subtitleBold,
    color: colors.textPrimary,
    fontSize: 15,
  },
  customSectionSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addCustomBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    borderStyle: "dashed",
    backgroundColor: "#F8FAFC",
    marginTop: spacing.md,
    gap: spacing.md,
  },
  addCustomIconCircle: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: "#E6F4FE",
    alignItems: "center",
    justifyContent: "center",
  },
  addCustomTextWrap: {
    flex: 1,
  },
  addCustomBtnTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
  },
  addCustomBtnSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
