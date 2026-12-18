import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  ListRenderItem,
  Platform,
  StyleSheet,
  Text,
  TextInput,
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
  onStartScan?: () => void;
}

type HistoryRowItem = {
  record: ScanHistoryRecord;
  dateLabel: string;
  showDateHeader: boolean;
};

// Layar Riwayat: tampilkan catatan scan dengan filter risiko, pencarian, dan pengelompokan tanggal.
export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  onSelectRecord,
  onStartScan,
}) => {
  const router = useRouter();
  const { history, deleteRecord, clearAll, refreshHistory } = useScanHistory();
  const { t, language } = useLanguage();
  const [filterRisk, setFilterRisk] = useState<HistoryFilterType>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Ensure fresh history data whenever the tab comes into focus
  useFocusEffect(
    useCallback(() => {
      void refreshHistory();
    }, [refreshHistory])
  );

  // Saring riwayat berdasarkan status risiko dan kata kunci lalu kelompokkan per tanggal.
  const displayedHistory = useMemo<HistoryRowItem[]>(() => {
    let result = history;

    if (filterRisk !== "ALL") {
      result = result.filter((item) => item.result.overallRisk === filterRisk);
    }

    const query = searchQuery.trim().toLowerCase();
    if (query) {
      result = result.filter((item) => {
        const matchesProduct = (item.productName || "")
          .toLowerCase()
          .includes(query);
        const matchesProfile = (item.profileName || "")
          .toLowerCase()
          .includes(query);
        const matchesAllergens = item.result.matchedAllergens.some(
          (m) =>
            m.matchedWord.toLowerCase().includes(query) ||
            m.allergenName.toLowerCase().includes(query),
        );
        return matchesProduct || matchesProfile || matchesAllergens;
      });
    }

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const todayLabel = t("history.today");
    const yesterdayLabel = t("history.yesterday");
    const locale = language === "en" ? "en-US" : "id-ID";

    const formatDateLabel = (timestamp: number) => {
      const date = new Date(timestamp);
      if (
        now.getDate() === date.getDate() &&
        now.getMonth() === date.getMonth() &&
        now.getFullYear() === date.getFullYear()
      ) {
        return todayLabel;
      }
      if (
        yesterday.getDate() === date.getDate() &&
        yesterday.getMonth() === date.getMonth() &&
        yesterday.getFullYear() === date.getFullYear()
      ) {
        return yesterdayLabel;
      }
      return date
        .toLocaleDateString(locale, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
        .toUpperCase();
    };

    const rows: HistoryRowItem[] = [];
    let prevLabel: string | null = null;
    for (const record of result) {
      const dateLabel = formatDateLabel(record.timestamp);
      const showDateHeader = dateLabel !== prevLabel;
      prevLabel = dateLabel;
      rows.push({ record, dateLabel, showDateHeader });
    }
    return rows;
  }, [history, filterRisk, searchQuery, language, t]);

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

  const handleClearAll = useCallback(() => {
    if (Platform.OS === "web") {
      if (
        typeof window !== "undefined" &&
        typeof window.confirm === "function" &&
        window.confirm(t("history.clearConfirmMsg"))
      ) {
        void clearAll();
      }
      return;
    }

    Alert.alert(t("history.clearConfirmTitle"), t("history.clearConfirmMsg"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.delete"), style: "destructive", onPress: clearAll },
    ]);
  }, [clearAll, t]);

  const handleSelectRecord = useCallback(
    (record: ScanHistoryRecord) => {
      onSelectRecord?.(record);
    },
    [onSelectRecord],
  );

  const handleDeleteRecord = useCallback(
    (id: string) => {
      if (Platform.OS === "web") {
        if (
          typeof window !== "undefined" &&
          typeof window.confirm === "function" &&
          window.confirm(t("history.deleteConfirmMsg"))
        ) {
          void deleteRecord(id);
        }
        return;
      }

      Alert.alert(
        t("history.deleteConfirmTitle"),
        t("history.deleteConfirmMsg"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("common.delete"),
            style: "destructive",
            onPress: () => void deleteRecord(id),
          },
        ],
      );
    },
    [deleteRecord, t],
  );

  const handleStartScan = useCallback(() => {
    if (onStartScan) {
      onStartScan();
    } else {
      router.push("/scanner");
    }
  }, [onStartScan, router]);

  const keyExtractor = useCallback((item: HistoryRowItem) => item.record.id, []);

  const renderItem = useCallback<ListRenderItem<HistoryRowItem>>(
    ({ item }) => (
      <View>
        {item.showDateHeader && (
          <View style={styles.timelineHeader}>
            <Text style={styles.timelineHeaderText}>{item.dateLabel}</Text>
            <View style={styles.timelineHeaderLine} />
          </View>
        )}
        <HistoryItemCard
          record={item.record}
          onPress={handleSelectRecord}
          onDelete={handleDeleteRecord}
        />
      </View>
    ),
    [handleDeleteRecord, handleSelectRecord],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        {/* Top Pinned Section: Header + Search + Filter Pills */}
        <View style={styles.topPinnedSection}>
          {/* Header Row */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{t("history.title")}</Text>
              {history.length > 0 && (
                <Text style={styles.counterSubtitle}>
                  {history.length} {t("history.totalScans")}
                </Text>
              )}
            </View>

            {history.length > 0 && (
              <TouchableOpacity
                onPress={handleClearAll}
                style={styles.clearBtn}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t("history.clearLog")}
              >
                <Text style={styles.clearText}>{t("history.clearLog")}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Real-time Search Box */}
          {history.length > 0 && (
            <View style={styles.searchBar}>
              <Feather name="search" size={15} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder={t("history.searchPlaceholder")}
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery("")}
                  hitSlop={8}
                  style={styles.searchClearBtn}
                >
                  <Feather name="x-circle" size={15} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Modular Filter Pills */}
          {history.length > 0 && (
            <HistoryFilterPills
              activeFilter={filterRisk}
              counts={counts}
              onSelectFilter={setFilterRisk}
            />
          )}
        </View>

        {/* Scan List with Timeline Headers */}
        <FlatList
          style={styles.flatList}
          data={displayedHistory}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews={Platform.OS === "android"}
          contentContainerStyle={[
            styles.listContent,
            displayedHistory.length === 0 && styles.listContentEmpty,
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            history.length === 0 ? (
              /* Global Empty State: No Scans in Repository */
              <View style={styles.emptyContainer}>
                <View style={styles.badgeContainer}>
                  <View style={styles.badgeSquircle}>
                    <Feather name="maximize" size={26} color={colors.primary} />
                    <View style={styles.badgeCenterDot} />
                  </View>
                </View>

                <Text style={styles.emptyTitle}>{t("history.empty")}</Text>
                <Text style={styles.emptySubtitle}>
                  {t("history.emptyHint")}
                </Text>

                <TouchableOpacity
                  style={styles.primaryScanBtn}
                  onPress={handleStartScan}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={t("history.startScan")}
                >
                  <Feather name="camera" size={18} color="#FFFFFF" />
                  <Text style={styles.primaryScanBtnText}>
                    {t("history.startScan")}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : searchQuery.trim().length > 0 ? (
              /* Search Empty State */
              <View style={styles.emptyFilteredContainer}>
                <View style={styles.filterIconCircle}>
                  <Feather name="search" size={22} color={colors.textSecondary} />
                </View>
                <Text style={styles.emptyTitle}>
                  {t("history.emptySearchTitle")}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {t("history.emptySearch")}
                </Text>
                <TouchableOpacity
                  style={styles.resetFilterBtn}
                  onPress={() => setSearchQuery("")}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={t("history.clearSearch")}
                >
                  <Feather name="x" size={14} color={colors.textPrimary} />
                  <Text style={styles.resetFilterBtnText}>
                    {t("history.clearSearch")}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* Filter Risk Empty State */
              <View style={styles.emptyFilteredContainer}>
                <View style={styles.filterIconCircle}>
                  <Feather name="filter" size={22} color={colors.textSecondary} />
                </View>
                <Text style={styles.emptyTitle}>
                  {t("history.emptyFilteredTitle")}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {t("history.emptyFiltered")}{" "}
                  {t(`history.filter.${filterRisk.toLowerCase()}`)}.
                </Text>
                <TouchableOpacity
                  style={styles.resetFilterBtn}
                  onPress={() => setFilterRisk("ALL")}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={t("history.resetFilter")}
                >
                  <Feather
                    name="refresh-cw"
                    size={14}
                    color={colors.textPrimary}
                  />
                  <Text style={styles.resetFilterBtnText}>
                    {t("history.resetFilter")}
                  </Text>
                </TouchableOpacity>
              </View>
            )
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
    paddingTop: spacing.xs,
    overflow: "hidden",
  },
  topPinnedSection: {
    backgroundColor: "#FFFFFF",
    zIndex: 10,
    paddingBottom: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
    paddingTop: 2,
  },
  title: {
    ...typography.titlePage,
  },
  counterSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
    marginTop: 1,
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.sm,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  clearText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.danger,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 2,
    marginBottom: 4,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    padding: 0,
  },
  searchClearBtn: {
    padding: 2,
  },
  flatList: {
    flex: 1,
  },
  timelineHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  timelineHeaderText: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: colors.textMuted,
  },
  timelineHeaderLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#F1F5F9",
  },
  listContent: {
    paddingTop: 2,
    paddingBottom: 96,
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: "center",
    paddingBottom: 48,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    maxWidth: 380,
    alignSelf: "center",
    paddingHorizontal: spacing.lg,
  },
  badgeContainer: {
    alignItems: "center",
    marginBottom: spacing.md,
  },
  badgeSquircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#F0F9FF",
    borderWidth: 1,
    borderColor: "#BAE6FD",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeCenterDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    position: "absolute",
  },
  emptyTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "800",
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: "center",
    maxWidth: 320,
    marginBottom: spacing.lg,
  },
  primaryScanBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: radii.md,
    width: "100%",
    maxWidth: 240,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryScanBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  emptyFilteredContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  filterIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  resetFilterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: spacing.md,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  resetFilterBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.textPrimary,
  },
});
