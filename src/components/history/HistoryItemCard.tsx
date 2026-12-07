import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { spacing } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { ScanHistoryRecord } from "../../types/history";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

export interface HistoryItemCardProps {
  record: ScanHistoryRecord;
  onPress: (record: ScanHistoryRecord) => void;
  onDelete: (id: string) => void;
}

const HistoryItemCardComponent: React.FC<HistoryItemCardProps> = ({
  record,
  onPress,
  onDelete,
}) => {
  const { t, language } = useLanguage();
  const { result } = record;
  const isDanger = result.overallRisk === "DANGER";
  const isWarning = result.overallRisk === "WARNING";
  const isSafe = result.overallRisk === "SAFE";

  const riskLabel = isDanger
    ? t("history.filter.danger")
    : isWarning
      ? t("history.filter.warning")
      : t("history.filter.safe");

  const badgeVariant = isDanger
    ? "destructive"
    : isWarning
      ? "warning"
      : "success";

  const productName = record.productName || t("history.unnamedProduct");

  // Format time (e.g. "13:09")
  const dateObj = new Date(record.timestamp);
  const timeStr = dateObj.toLocaleTimeString(
    language === "en" ? "en-US" : "id-ID",
    {
      hour: "2-digit",
      minute: "2-digit",
    },
  );

  // Build natural summary text for allergens
  const allergenSummary = React.useMemo(() => {
    if (isSafe || result.matchedAllergens.length === 0) {
      return t("history.safeSummary");
    }

    const items = result.matchedAllergens.map((item) => {
      const profileSuffix =
        item.matchedProfiles && item.matchedProfiles.length > 0
          ? ` (${item.matchedProfiles.join(", ")})`
          : "";
      return `${item.matchedWord}${profileSuffix}`;
    });

    const prefix = isDanger
      ? `${t("history.contains")}: `
      : `${t("history.precautionary")}: `;

    return `${prefix}${items.join(", ")}`;
  }, [result.matchedAllergens, isDanger, isSafe, t]);

  return (
    <Card style={styles.card}>
      <View style={styles.cardInner}>
        {/* Main Clickable Area (Left Icon + Center Details) */}
        <TouchableOpacity
          style={styles.clickableArea}
          onPress={() => onPress(record)}
          activeOpacity={0.65}
          accessibilityRole="button"
          accessibilityLabel={`${productName}, ${riskLabel}`}
        >
          {/* Left Visual Status Icon */}
          <View
            style={[
              styles.iconWrapper,
              isDanger && styles.iconDanger,
              isWarning && styles.iconWarning,
              isSafe && styles.iconSafe,
            ]}
          >
            {isDanger && <ShieldAlert size={18} color="#DC2626" strokeWidth={1.8} />}
            {isWarning && <AlertCircle size={18} color="#D97706" strokeWidth={1.8} />}
            {isSafe && <CheckCircle2 size={18} color="#059669" strokeWidth={1.8} />}
          </View>

          {/* Center Content */}
          <View style={styles.centerContent}>
            <View style={styles.headerRow}>
              <Text style={styles.productTitle} numberOfLines={1}>
                {productName}
              </Text>
              <Badge variant={badgeVariant}>{riskLabel}</Badge>
            </View>

            {/* Subtitle: Time & Profiles */}
            <View style={styles.metaRow}>
              <Text style={styles.metaTime}>{timeStr}</Text>
              <Text style={styles.metaDivider}>•</Text>
              <View style={styles.profileBadge}>
                <User size={10} color="#64748B" strokeWidth={2} />
                <Text style={styles.profileName} numberOfLines={1}>
                  {record.profileName}
                </Text>
              </View>
            </View>

            {/* Allergen Note */}
            <Text
              style={[
                styles.summaryText,
                isDanger && styles.summaryDanger,
                isWarning && styles.summaryWarning,
                isSafe && styles.summarySafe,
              ]}
              numberOfLines={2}
            >
              {allergenSummary}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Right Actions - Sibling to clickableArea (NO nested button) */}
        <View style={styles.actionCol}>
          <TouchableOpacity
            onPress={() => onDelete(record.id)}
            style={styles.trashBtn}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t("history.delete")}
          >
            <Trash2 size={14} color="#94A3B8" strokeWidth={1.75} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onPress(record)}
            style={styles.chevronBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${productName} details`}
          >
            <ChevronRight size={16} color="#CBD5E1" strokeWidth={1.75} />
          </TouchableOpacity>
        </View>
      </View>
    </Card>
  );
};

export const HistoryItemCard = React.memo(HistoryItemCardComponent);

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm,
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
  },
  cardInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  clickableArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  iconDanger: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  iconWarning: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  iconSafe: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  centerContent: {
    flex: 1,
    minWidth: 0,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 2,
  },
  productTitle: {
    fontSize: 14.5,
    fontWeight: "600",
    color: "#0F172A",
    flex: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 3,
  },
  metaTime: {
    fontSize: 11.5,
    fontWeight: "500",
    color: "#64748B",
  },
  metaDivider: {
    fontSize: 11,
    color: "#CBD5E1",
  },
  profileBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    maxWidth: 150,
  },
  profileName: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
  },
  summaryText: {
    fontSize: 12,
    lineHeight: 16,
  },
  summaryDanger: {
    color: "#DC2626",
    fontWeight: "500",
  },
  summaryWarning: {
    color: "#D97706",
    fontWeight: "500",
  },
  summarySafe: {
    color: "#64748B",
    fontWeight: "400",
  },
  actionCol: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingLeft: 2,
  },
  trashBtn: {
    padding: 3,
  },
  chevronBtn: {
    padding: 2,
  },
});
