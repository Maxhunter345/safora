import { Feather } from "@expo/vector-icons";
import React, { useEffect } from "react";
import {
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "../components/common/Button";
import { DangerHighlightText } from "../components/results/DangerHighlightText";
import { colors, radii, spacing } from "../constants/theme";
import { useLanguage } from "../i18n/LanguageContext";
import { hapticService } from "../services/hapticService";
import { AllergenAnalysisResult } from "../types/allergen";

export interface ResultScreenProps {
  result: AllergenAnalysisResult;
  profileName: string;
  productName?: string;
  onGoBack: () => void;
  onScanAnother?: () => void;
  onSaveToHistory?: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  result,
  profileName,
  productName,
  onGoBack,
  onScanAnother,
  onSaveToHistory,
}) => {
  const { t } = useLanguage();
  const isUnconfigured = Boolean(result.unconfiguredAllergens);
  const isDanger = !isUnconfigured && result.overallRisk === "DANGER";
  const isWarning = !isUnconfigured && result.overallRisk === "WARNING";
  const isSafe = !isUnconfigured && result.overallRisk === "SAFE";

  // Picu pola getaran haptik sesuai tingkat risiko hasil analisis.
  useEffect(() => {
    if (isDanger) {
      hapticService.danger();
    } else if (isWarning || isUnconfigured) {
      hapticService.warning();
    } else {
      hapticService.success();
    }
  }, [isDanger, isWarning, isUnconfigured]);

  const handleShare = () => {
    const dangerousItems =
      result.matchedAllergens.map((m) => m.matchedWord).join(", ") ||
      t("common.none");
    const productLabel = productName
      ? `"${productName}"`
      : t("result.shareProductFallback");
    const statusLabel = isUnconfigured
      ? t("result.unconfiguredBadge")
      : result.overallRisk;
    Share.share({
      title: `${productName || t("result.shareProductFallback")} - ${t("result.analysisResults")}: ${statusLabel}`,
      message: `${t("result.shareHeader")} ${productLabel}\n${t("result.shareProfile")}: ${profileName}\n${t("result.shareStatus")}: ${statusLabel}\n${t("result.shareDetected")}: ${dangerousItems}\n${t("result.shareComposition")}: ${result.rawText}`,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.container}>
        {/* Navigation Bar */}
        <View style={styles.navBar}>
          <TouchableOpacity
            onPress={onGoBack}
            style={styles.navBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t("common.back")}
          >
            <Feather name="arrow-left" size={18} color={colors.textPrimary} />
          </TouchableOpacity>

          <View style={styles.navTitleContainer}>
            <Text style={styles.navTitle} numberOfLines={1}>
              {productName || t("result.analysisResults")}
            </Text>
            <Text style={styles.navSubtitle} numberOfLines={1}>
              {profileName}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleShare}
            style={styles.navBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t("common.share")}
          >
            <Feather name="share-2" size={17} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Unified Verdict Card (React Native Reusables / shadcn Pattern) */}
          <View style={styles.card}>
            {/* Verdict Header Line */}
            <View style={styles.verdictHeader}>
              <View
                style={[
                  styles.badge,
                  isDanger && styles.badgeDanger,
                  (isWarning || isUnconfigured) && styles.badgeWarning,
                  isSafe && styles.badgeSafe,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    isDanger && styles.badgeTextDanger,
                    (isWarning || isUnconfigured) && styles.badgeTextWarning,
                    isSafe && styles.badgeTextSafe,
                  ]}
                >
                  {isUnconfigured
                    ? t("result.unconfiguredBadge")
                    : isDanger
                      ? t("history.filter.danger")
                      : isWarning
                        ? t("history.filter.warning")
                        : t("history.filter.safe")}
                </Text>
              </View>

              <View style={styles.profileBadge}>
                <Feather name="users" size={11} color={colors.textSecondary} />
                <Text style={styles.profileBadgeText} numberOfLines={1}>
                  {profileName}
                </Text>
              </View>
            </View>

            {/* Verdict Headline & Description */}
            <Text style={styles.verdictTitle}>
              {isUnconfigured
                ? t("result.unconfiguredTitle")
                : isDanger
                  ? t("result.dangerVerdictTitle")
                  : isWarning
                    ? t("result.warningVerdictTitle")
                    : t("result.safeVerdictTitle")}
            </Text>
            <Text style={styles.verdictDesc}>
              {isUnconfigured
                ? t("result.unconfiguredDesc")
                : isDanger
                  ? t("result.dangerVerdictDesc")
                  : isWarning
                    ? t("result.warningVerdictDesc")
                    : t("result.safeVerdictDesc")}
            </Text>

            {/* Detected Allergens Breakdown List */}
            {result.matchedAllergens.length > 0 && (
              <View style={styles.allergensSection}>
                <View style={styles.divider} />
                <Text style={styles.sectionCaption}>
                  {isDanger
                    ? t("result.criticalAllergens")
                    : t("result.precautionaryAllergens")}
                </Text>

                <View style={styles.allergensList}>
                  {result.matchedAllergens.map((item, idx) => {
                    const isItemWarning =
                      item.isPrecautionary ||
                      item.severity === "MODERATE" ||
                      isWarning;

                    return (
                      <View
                        key={`${item.allergenId}-${idx}`}
                        style={[
                          styles.allergenRow,
                          idx < result.matchedAllergens.length - 1 &&
                            styles.allergenRowBorder,
                        ]}
                      >
                        <View style={styles.allergenLeftCol}>
                          <View
                            style={[
                              styles.statusDot,
                              isItemWarning
                                ? styles.statusDotWarning
                                : styles.statusDotDanger,
                            ]}
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.offendingWord}>
                              &ldquo;{item.matchedWord}&rdquo;
                            </Text>
                            <Text style={styles.offendingType}>
                              {item.isPrecautionary
                                ? `${t("result.typePrecautionary")} (${item.allergenName})`
                                : item.isDerivative
                                  ? `${t("result.typeDerivative")} (${item.allergenName})`
                                  : `${t("result.typePrimary")} (${item.allergenName})`}
                            </Text>
                          </View>
                        </View>

                        {/* Profile Attribution Chip */}
                        {item.matchedProfiles &&
                          item.matchedProfiles.length > 0 && (
                            <View style={styles.affectedProfileChip}>
                              <Text style={styles.affectedProfileText}>
                                {item.matchedProfiles.join(", ")}
                              </Text>
                            </View>
                          )}
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </View>

          {/* 2. Detected Composition Card */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardSectionTitle}>
                {t("result.extractedText")}
              </Text>
              {result.matchedAllergens.length > 0 && (
                <View style={styles.badgeDangerMicro}>
                  <Text style={styles.badgeDangerMicroText}>
                    {t("result.redDangerous")}
                  </Text>
                </View>
              )}
            </View>

            <DangerHighlightText
              tokens={result.highlightedTokens}
              rawText={result.rawText}
            />
          </View>

          {/* 3. Other Safe Ingredients Card */}
          {result.safeIngredients.length > 0 && (
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardSectionTitle}>
                  {t("result.unmatchedIngredients")} ({result.safeIngredients.length})
                </Text>
              </View>

              <View style={styles.safeChipsWrap}>
                {result.safeIngredients.map((item, idx) => (
                  <View key={`safe-${idx}`} style={styles.safeIngredientChip}>
                    <Text style={styles.safeIngredientText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Action Footer */}
        <View style={styles.footer}>
          <Button
            title={onScanAnother ? t("common.scanAnother") : t("common.back")}
            onPress={onScanAnother || onGoBack}
            variant="primary"
            style={styles.primaryBtn}
          />
          {onSaveToHistory && (
            <TouchableOpacity
              onPress={onSaveToHistory}
              style={styles.saveHistoryBtn}
              activeOpacity={0.8}
            >
              <Text style={styles.saveHistoryText}>
                ✓ {t("result.savedHistory")}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  container: {
    flex: 1,
  },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  navTitleContainer: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: spacing.sm,
  },
  navTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  navSubtitle: {
    fontSize: 11.5,
    color: colors.textSecondary,
    fontWeight: "500",
    marginTop: 1,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  /* shadcn Card Container */
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: spacing.md,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  verdictHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  badgeDanger: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  badgeWarning: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  badgeSafe: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  badgeTextDanger: {
    color: colors.danger,
  },
  badgeTextWarning: {
    color: colors.warningDark,
  },
  badgeTextSafe: {
    color: colors.safeDark,
  },
  profileBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    maxWidth: 180,
  },
  profileBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  verdictTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: 2,
  },
  verdictDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: spacing.md,
  },
  allergensSection: {
    marginTop: 2,
  },
  sectionCaption: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  allergensList: {
    backgroundColor: "#F8FAFC",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    overflow: "hidden",
  },
  allergenRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 9,
    paddingHorizontal: 10,
    gap: 8,
  },
  allergenRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  allergenLeftCol: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusDotDanger: {
    backgroundColor: colors.danger,
  },
  statusDotWarning: {
    backgroundColor: colors.warning,
  },
  offendingWord: {
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  offendingType: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  affectedProfileChip: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  affectedProfileText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  cardSectionTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  badgeDangerMicro: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeDangerMicroText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: colors.danger,
  },
  safeChipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  safeIngredientChip: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  safeIngredientText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    gap: 8,
  },
  primaryBtn: {
    width: "100%",
  },
  saveHistoryBtn: {
    alignItems: "center",
    paddingVertical: 6,
  },
  saveHistoryText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.safe,
  },
});
