import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { STANDARD_ALLERGENS } from "../../constants/allergens";
import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { AllergenDefinition } from "../../types/allergen";

export interface AllergenCatalogGridProps {
  activeAllergens: string[];
  onToggleAllergen: (allergenId: string) => void;
  onShowInfo: (allergen: AllergenDefinition) => void;
}

export const AllergenCatalogGrid: React.FC<AllergenCatalogGridProps> = ({
  activeAllergens,
  onToggleAllergen,
  onShowInfo,
}) => {
  const { t } = useLanguage();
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
              style={[styles.optionRow, isSelected && styles.optionRowSelected]}
            >
              <TouchableOpacity
                style={styles.pressTarget}
                onPress={() => onToggleAllergen(allergen.id)}
                activeOpacity={0.7}
              >
                {isSelected && (
                  <Feather
                    name="check"
                    size={16}
                    color="#166534"
                    style={styles.checkIcon}
                  />
                )}
                <Text
                  style={[
                    styles.optionName,
                    isSelected && styles.optionNameSelected,
                  ]}
                >
                  {allergen.name}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.infoBtn}
                onPress={() => onShowInfo(allergen)}
                hitSlop={8}
                accessibilityLabel={`${t("common.info")} ${allergen.name}`}
              >
                <Feather
                  name="help-circle"
                  size={17}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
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
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: "#FFFFFF",
    paddingRight: spacing.xs,
  },
  optionRowSelected: {
    backgroundColor: "#DCFCE7",
    borderColor: "#86EFAC",
  },
  pressTarget: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  checkIcon: {
    marginRight: 4,
  },
  optionName: {
    ...typography.titleCard,
    color: colors.textPrimary,
  },
  optionNameSelected: {
    color: "#166534",
  },
  infoBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
