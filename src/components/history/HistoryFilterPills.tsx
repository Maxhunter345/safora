import React from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { RiskLevel } from "../../types/allergen";
import { hapticService } from "../../services/hapticService";

export type HistoryFilterType = "ALL" | RiskLevel;

export interface HistoryFilterPillsProps {
  activeFilter: HistoryFilterType;
  counts: {
    ALL: number;
    DANGER: number;
    WARNING: number;
    SAFE: number;
  };
  onSelectFilter: (filter: HistoryFilterType) => void;
}

export const HistoryFilterPills: React.FC<HistoryFilterPillsProps> = ({
  activeFilter,
  counts,
  onSelectFilter,
}) => {
  const { t } = useLanguage();
  const filters: { key: HistoryFilterType; label: string; count: number }[] = [
    { key: "ALL", label: t("history.filter.all"), count: counts.ALL },
    { key: "DANGER", label: t("history.filter.danger"), count: counts.DANGER },
    {
      key: "WARNING",
      label: t("history.filter.warning"),
      count: counts.WARNING,
    },
    { key: "SAFE", label: t("history.filter.safe"), count: counts.SAFE },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {filters.map((item) => {
        const isSelected = activeFilter === item.key;
        return (
          <TouchableOpacity
            key={item.key}
            style={[styles.pill, isSelected && styles.pillActive]}
            onPress={() => {
              hapticService.selection();
              onSelectFilter(item.key);
            }}
            activeOpacity={0.8}
          >
            <Text
              numberOfLines={1}
              style={[styles.pillText, isSelected && styles.pillTextActive]}
            >
              {item.label}
            </Text>
            <View
              style={[styles.countBadge, isSelected && styles.countBadgeActive]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.countBadgeText,
                  isSelected && styles.countBadgeTextActive,
                ]}
              >
                {item.count}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FFFFFF",
  },
  pillActive: {
    backgroundColor: "#111827",
    borderColor: "#111827",
  },
  pillText: {
    ...typography.pillText,
    color: colors.textSecondary,
    includeFontPadding: false,
  },
  pillTextActive: {
    color: "#FFFFFF",
  },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  countBadgeActive: {
    backgroundColor: "rgba(255, 255, 255, 0.22)",
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
    includeFontPadding: false,
  },
  countBadgeTextActive: {
    color: "#FFFFFF",
  },
});
