import React, { useMemo, useState } from "react";
import {
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
    HistoryFilterPills,
    HistoryFilterType,
} from "../components/history/HistoryFilterPills";
import { HistoryItemCard } from "../components/history/HistoryItemCard";
import { colors, radii, spacing, typography } from "../constants/theme";
import { useScanHistory } from "../hooks/useScanHistory";
import { useLanguage } from "../i18n/LanguageContext";
import { ScanHistoryRecord } from "../types/history";

export interface HistoryScreenProps {
  onSelectRecord?: (record: ScanHistoryRecord) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  onSelectRecord,
}) => {
  const { history, deleteRecord, clearAll } = useScanHistory();
  const { t } = useLanguage();
  const [filterRisk, setFilterRisk] = useState<HistoryFilterType>("ALL");

  const filteredHistory = useMemo(() => {
    if (filterRisk === "ALL") return history;
    return history.filter((item) => item.result.overallRisk === filterRisk);
  }, [history, filterRisk]);

  const counts = useMemo(
    () => ({
      ALL: history.length,
      DANGER: history.filter((item) => item.result.overallRisk === "DANGER")
        .length,
      WARNING: history.filter((item) => item.result.overallRisk === "WARNING")
        .length,
      SAFE: history.filter((item) => item.result.overallRisk === "SAFE").length,
    }),
    [history],
  );

  const handleClearAll = () => {
    Alert.alert(t("history.clearConfirmTitle"), t("history.clearConfirmMsg"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.delete"), style: "destructive", onPress: clearAll },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Unified Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{t("history.title")}</Text>
          </View>

          {history.length > 0 && (
            <TouchableOpacity
              onPress={handleClearAll}
              style={styles.clearBtn}
              hitSlop={8}
            >
              <Text style={styles.clearText}>{t("history.clearLog")}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Modular Filter Pills */}
        <HistoryFilterPills
          activeFilter={filterRisk}
          counts={counts}
          onSelectFilter={setFilterRisk}
        />

        {/* Scan List */}
        <FlatList
          data={filteredHistory}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <HistoryItemCard
              record={item}
              onPress={() => onSelectRecord?.(item)}
              onDelete={() => deleteRecord(item.id)}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyTitle}>{t("history.empty")}</Text>
              <Text style={styles.emptySubtitle}>
                {filterRisk === "ALL"
                  ? t("history.emptyHint")
                  : `${t("history.emptyFiltered")} ${t(`history.filter.${filterRisk.toLowerCase()}`)}.`}
              </Text>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.titlePage,
  },
  subtitle: {
    ...typography.subtitle,
    marginTop: 3,
  },
  clearBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.danger,
  },
  listContent: {
    paddingTop: spacing.sm,
    paddingBottom: 40,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: spacing.xl,
  },
  emptyIcon: {
    fontSize: 42,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.titleSection,
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    ...typography.subtitle,
    textAlign: "center",
    lineHeight: 19,
  },
});
