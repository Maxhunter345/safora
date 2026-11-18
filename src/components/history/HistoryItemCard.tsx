import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { ScanHistoryRecord } from "../../types/history";

export interface HistoryItemCardProps {
  record: ScanHistoryRecord;
  onPress: () => void;
  onDelete: () => void;
}

export const HistoryItemCard: React.FC<HistoryItemCardProps> = ({
  record,
  onPress,
  onDelete,
}) => {
  const { t, language } = useLanguage();
  const { result } = record;
  const isDanger = result.overallRisk === "DANGER";
  const isWarning = result.overallRisk === "WARNING";
  const isSafe = result.overallRisk === "SAFE";

  const riskBadgeStyle = isDanger
    ? styles.badgeDanger
    : isWarning
      ? styles.badgeWarning
      : styles.badgeSafe;

  const riskTextStyle = isDanger
    ? styles.textDanger
    : isWarning
      ? styles.textWarning
      : styles.textSafe;

  const riskLabel = isDanger
    ? t("history.filter.danger")
    : isWarning
      ? t("history.filter.warning")
      : t("history.filter.safe");

  return (
    <TouchableOpacity
      style={[
        styles.card,
        isDanger && styles.cardDangerBorder,
        isWarning && styles.cardWarningBorder,
      ]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.cardHeader}>
        <View style={styles.titleWrap}>
          <Text style={styles.productTitle} numberOfLines={1}>
            {record.productName}
          </Text>
          <Text style={styles.metaText}>
            {new Date(record.timestamp).toLocaleDateString(
              language === "en" ? "en-US" : "id-ID",
              {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              },
            )}{" "}
            • <Text style={styles.profileName}>{record.profileName}</Text>
          </Text>
        </View>

        <View style={[styles.riskBadge, riskBadgeStyle]}>
          <Text style={[styles.riskBadgeText, riskTextStyle]}>{riskLabel}</Text>
        </View>
      </View>

      {result.matchedAllergens.length > 0 && (
        <View style={styles.allergensRow}>
          {result.matchedAllergens.map((item, idx) => (
            <View key={idx} style={styles.allergenTag}>
              <Text style={styles.allergenTagText}>
                ⚠️ {item.matchedWord}
                {item.isDerivative ? ` (${item.allergenName})` : ""}
              </Text>
            </View>
          ))}
        </View>
      )}

      {isSafe && (
        <Text style={styles.safeNotice}>✓ {t("history.safeNotice")}</Text>
      )}

      <View style={styles.cardFooter}>
        <Text style={styles.tapDetailText}>{t("history.viewDetails")} →</Text>
        <TouchableOpacity
          onPress={onDelete}
          hitSlop={10}
          accessibilityLabel={t("history.delete")}
        >
          <Feather name="trash-2" size={15} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    backgroundColor: "#FFFFFF",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  cardDangerBorder: {
    borderColor: colors.dangerBorder,
  },
  cardWarningBorder: {
    borderColor: colors.warningBorder,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.xs,
  },
  titleWrap: {
    flex: 1,
    marginRight: spacing.sm,
  },
  productTitle: {
    ...typography.titleCard,
    marginBottom: 2,
  },
  metaText: {
    ...typography.caption,
  },
  profileName: {
    color: colors.textPrimary,
    fontWeight: "700",
  },
  riskBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  badgeDanger: {
    backgroundColor: colors.dangerLight,
  },
  badgeWarning: {
    backgroundColor: colors.warningLight,
  },
  badgeSafe: {
    backgroundColor: colors.safeLight,
  },
  riskBadgeText: {
    fontSize: 11,
    fontWeight: "800",
  },
  textDanger: {
    color: colors.danger,
  },
  textWarning: {
    color: colors.warningDark,
  },
  textSafe: {
    color: colors.safeDark,
  },
  allergensRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  allergenTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerLight,
  },
  allergenTagText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.dangerDark,
  },
  safeNotice: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.safeDark,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.xs,
    marginTop: spacing.xs,
  },
  tapDetailText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "600",
  },
});
