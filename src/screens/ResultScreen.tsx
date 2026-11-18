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
import { RiskBanner } from "../components/common/RiskBanner";
import { DangerHighlightText } from "../components/results/DangerHighlightText";
import {
    colors,
    radii,
    spacing,
    typography
} from "../constants/theme";
import { useLanguage } from "../i18n/LanguageContext";
import { AllergenAnalysisResult } from "../types/allergen";
import { hapticService } from "../services/hapticService";

export interface ResultScreenProps {
  result: AllergenAnalysisResult;
  profileName: string;
  onGoBack: () => void;
  onScanAnother?: () => void;
  onSaveToHistory?: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  result,
  profileName,
  onGoBack,
  onScanAnother,
  onSaveToHistory,
}) => {
  const { t } = useLanguage();
  const isDanger = result.overallRisk === "DANGER";

  useEffect(() => {
    if (result.overallRisk === "DANGER") {
      hapticService.danger();
    } else if (result.overallRisk === "WARNING") {
      hapticService.warning();
    } else {
      hapticService.success();
    }
  }, [result.overallRisk]);

  const handleShare = () => {
    Share.share({
      title: `Allergen Report: ${result.overallRisk}`,
      message: `Allergen Scan Result for ${profileName}: ${result.overallRisk}\nDangerous items: ${
        result.matchedAllergens.map((m) => m.matchedWord).join(", ") || "None"
      }\nText: ${result.rawText}`,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Navigation Bar */}
        <View style={styles.navBar}>
          <TouchableOpacity onPress={onGoBack} style={styles.backBtn}>
            <Text style={styles.backBtnText}>←</Text>
          </TouchableOpacity>

          <View style={styles.navTitleContainer}>
            <Text style={styles.navTitle}>{t("result.analysisResults")}</Text>
            <Text style={styles.navSubtitle}>
              {t("result.processedIn")} {result.executionTimeMs}ms
            </Text>
          </View>

          <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
            <Text style={styles.shareBtnText}>{t("common.share")}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Visual risk banner */}
          <RiskBanner
            riskLevel={result.overallRisk}
            matchedAllergens={result.matchedAllergens}
            profileName={profileName}
          />

          {/* Section: Offending Ingredients Details */}
          {result.matchedAllergens.length > 0 && (
            <View style={styles.dangerDetailCard}>
              <Text style={styles.cardHeader}>
                {isDanger
                  ? `⚠️ ${t("result.criticalAllergens")}`
                  : `⚠️ ${t("result.precautionaryAllergens")}`}
              </Text>

              {result.matchedAllergens.map((item, idx) => (
                <View
                  key={`${item.allergenId}-${idx}`}
                  style={styles.allergenDetailRow}
                >
                  <View style={styles.bulletDot} />
                  <View style={styles.allergenDetailTextWrap}>
                    <Text style={styles.offendingWord}>
                      &ldquo;{item.matchedWord}&rdquo;
                    </Text>
                    <Text style={styles.offendingRelation}>
                      {item.isDerivative
                        ? `(Derivative / Hidden component of ${item.allergenName})`
                        : `(Direct ${item.allergenName})`}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Extracted packaging text with highlights */}
          <View style={styles.extractedTextCard}>
            <View style={styles.cardTitleRow}>
              <Text style={styles.cardHeader}>{t("result.extractedText")}</Text>
              <View style={styles.highlightBadge}>
                <Text style={styles.highlightBadgeText}>
                  {t("result.redDangerous")}
                </Text>
              </View>
            </View>

            <DangerHighlightText
              tokens={result.highlightedTokens}
              rawText={result.rawText}
            />
          </View>

          {/* Section: Safe Ingredients Breakdown */}
          {result.safeIngredients.length > 0 && (
            <View style={styles.safeSectionCard}>
              <Text style={styles.safeHeader}>
                ✓ {t("result.unmatchedIngredients")} (
                {result.safeIngredients.length})
              </Text>
              <View style={styles.safeChipsRow}>
                {result.safeIngredients.map((item, idx) => (
                  <View key={`safe-${idx}`} style={styles.safeChip}>
                    <Text style={styles.safeChipText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Action Footer */}
        <View style={styles.footer}>
          <Button
            title={t("common.scanAnother")}
            onPress={onScanAnother || onGoBack}
            variant="primary"
            style={styles.primaryBtn}
          />
          {onSaveToHistory && (
            <TouchableOpacity
              onPress={onSaveToHistory}
              style={styles.saveHistoryBtn}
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
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  backBtnText: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  navTitleContainer: {
    alignItems: "center",
  },
  navTitle: {
    ...typography.h3,
  },
  navSubtitle: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: "700",
  },
  shareBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  shareBtnText: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 14,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 30,
  },
  dangerDetailCard: {
    backgroundColor: colors.dangerLight,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    marginBottom: spacing.lg,
  },
  cardHeader: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  allergenDetailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.danger,
    marginTop: 6,
    marginRight: 8,
  },
  allergenDetailTextWrap: {
    flex: 1,
  },
  offendingWord: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.dangerDark,
  },
  offendingRelation: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  extractedTextCard: {
    marginBottom: spacing.lg,
  },
  cardTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  highlightBadge: {
    backgroundColor: colors.dangerLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  highlightBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.danger,
  },
  safeSectionCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  safeHeader: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.safeDark,
    marginBottom: spacing.sm,
  },
  safeChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  safeChip: {
    backgroundColor: colors.safeLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.safeBorder,
  },
  safeChipText: {
    fontSize: 12,
    color: colors.safeDark,
  },
  footer: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  primaryBtn: {
    marginBottom: 8,
  },
  saveHistoryBtn: {
    alignItems: "center",
    paddingVertical: 4,
  },
  saveHistoryText: {
    ...typography.caption,
    color: colors.safeDark,
    fontWeight: "600",
  },
});
