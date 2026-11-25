import React from "react";
import { StyleSheet, Text, View } from "react-native";
import {
    colors,
    radii,
    shadows,
    spacing,
    typography,
} from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { MatchedAllergen, RiskLevel } from "../../types/allergen";

export interface RiskBannerProps {
  riskLevel: RiskLevel;
  matchedAllergens?: MatchedAllergen[];
  profileName?: string;
}

export const RiskBanner: React.FC<RiskBannerProps> = ({
  riskLevel,
  matchedAllergens = [],
  profileName,
}) => {
  const { t } = useLanguage();
  const isDanger = riskLevel === "DANGER";
  const isWarning = riskLevel === "WARNING";
  
  const getBannerStyle = () => {
    if (isDanger) {
      return {
        bg: colors.dangerLight,
        border: colors.dangerBorder,
        icon: "⛔",
        title: t("result.dangerTitle"),
        subtitle: `${t("result.dangerSubtitle")} ${profileName || t("common.guest")}!`,
        accentColor: colors.danger,
      };
    }
    if (isWarning) {
      return {
        bg: colors.warningLight,
        border: colors.warningBorder,
        icon: "⚠️",
        title: t("result.warningBannerTitle"),
        subtitle: t("result.warningSubtitle"),
        accentColor: colors.warning,
      };
    }
    return {
      bg: colors.safeLight,
      border: colors.safeBorder,
      icon: "✅",
      title: t("result.safeBannerTitle"),
      subtitle: `${t("result.safeBannerSubtitle")} ${profileName || t("common.guest")}.`,
      accentColor: colors.safe,
    };
  };

  const config = getBannerStyle();

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: config.bg,
          borderColor: config.border,
        },
        isDanger && shadows.dangerAlert,
      ]}
    >
      <View style={styles.topRow}>
        <Text style={styles.icon}>{config.icon}</Text>
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: config.accentColor }]}>
            {config.title}
          </Text>
          <Text style={styles.subtitle}>{config.subtitle}</Text>
        </View>
      </View>

      {matchedAllergens.length > 0 && (
        <View style={styles.matchedTagsRow}>
          {matchedAllergens.map((m, idx) => (
            <View
              key={`${m.allergenId}-${idx}`}
              style={[
                styles.allergenPill,
                {
                  backgroundColor: isDanger ? colors.danger : colors.warning,
                },
              ]}
            >
              <Text style={styles.allergenPillText}>
                {m.allergenName}: &ldquo;{m.matchedWord}&rdquo;
                {m.matchedProfiles && m.matchedProfiles.length > 0
                  ? ` (${m.matchedProfiles.join(", ")})`
                  : ""}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    padding: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 2,
    marginBottom: spacing.lg,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  icon: {
    fontSize: 32,
    marginRight: spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    ...typography.alertTitle,
    marginBottom: 2,
  },
  subtitle: {
    ...typography.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
  matchedTagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: spacing.md,
    gap: 6,
  },
  allergenPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  allergenPillText: {
    color: colors.textInverse,
    fontSize: 12,
    fontWeight: "700",
  },
});
