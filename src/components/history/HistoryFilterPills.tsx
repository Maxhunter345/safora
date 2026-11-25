import React from "react";
import { StyleSheet, View } from "react-native";

import { useLanguage } from "../../i18n/LanguageContext";
import { hapticService } from "../../services/hapticService";
import { RiskLevel } from "../../types/allergen";
import { TabsList, TabsTrigger } from "../ui/tabs";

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

const FILTER_CONFIG: Record<
  HistoryFilterType,
  {
    badgeBg: string;
    badgeText: string;
    activeBadgeBg: string;
    activeBadgeText: string;
    activeTextColor?: string;
  }
> = {
  ALL: {
    badgeBg: "#E2E8F0",
    badgeText: "#475569",
    activeBadgeBg: "#0F172A",
    activeBadgeText: "#FFFFFF",
    activeTextColor: "#0F172A",
  },
  DANGER: {
    badgeBg: "#FEE2E2",
    badgeText: "#DC2626",
    activeBadgeBg: "#DC2626",
    activeBadgeText: "#FFFFFF",
    activeTextColor: "#DC2626",
  },
  WARNING: {
    badgeBg: "#FEF3C7",
    badgeText: "#D97706",
    activeBadgeBg: "#D97706",
    activeBadgeText: "#FFFFFF",
    activeTextColor: "#D97706",
  },
  SAFE: {
    badgeBg: "#D1FAE5",
    badgeText: "#059669",
    activeBadgeBg: "#059669",
    activeBadgeText: "#FFFFFF",
    activeTextColor: "#059669",
  },
};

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

  const handlePress = (key: string) => {
    void hapticService.selection();
    if (activeFilter === key && key !== "ALL") {
      onSelectFilter("ALL");
    } else {
      onSelectFilter(key as HistoryFilterType);
    }
  };

  return (
    <View style={styles.container}>
      <TabsList>
        {filters.map((item) => {
          const config = FILTER_CONFIG[item.key];
          const isActive = activeFilter === item.key;
          return (
            <TabsTrigger
              key={item.key}
              value={item.key}
              activeValue={activeFilter}
              onPress={handlePress}
              badge={item.count > 0 ? item.count : undefined}
              badgeStyle={{
                backgroundColor: isActive ? config.activeBadgeBg : config.badgeBg,
              }}
              badgeTextStyle={{
                color: isActive ? config.activeBadgeText : config.badgeText,
              }}
              activeTextStyle={
                config.activeTextColor
                  ? { color: config.activeTextColor }
                  : undefined
              }
            >
              {item.label}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    paddingVertical: 4,
  },
});
