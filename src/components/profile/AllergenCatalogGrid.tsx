import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { STANDARD_ALLERGENS } from "../../constants/allergens";
import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { hapticService } from "../../services/hapticService";
import { AllergenDefinition } from "../../types/allergen";

export interface AllergenCatalogGridProps {
  activeAllergens: string[];
  onToggleAllergen: (allergenId: string) => void;
  onShowInfo: (allergen: AllergenDefinition) => void;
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
  onToggleAllergen,
  onShowInfo,
}) => {
  const { t } = useLanguage();

  const handleToggle = (id: string) => {
    void hapticService.selection();
    onToggleAllergen(id);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.catalogSubtitle}>{t("profile.catalogHint")}</Text>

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
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.xs,
  },
  catalogSubtitle: {
    ...typography.subtitle,
    marginBottom: spacing.md,
  },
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
});
