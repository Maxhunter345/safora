import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radii, shadows, spacing } from "../constants/theme";
import { useLanguage } from "../i18n/LanguageContext";
import { hapticService } from "../services/hapticService";
import { ScanHistoryRecord } from "../types/history";

type DashboardScreenProps = {
  accountName: string;
  history: ScanHistoryRecord[];
  onStartScan: () => void;
  onOpenProfile: () => void;
  onOpenHistory: () => void;
};

interface DayItem {
  label: string;
  dateNumber: number;
  fullDate: Date;
  isToday: boolean;
  isEmpty?: boolean;
}

function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

// Layar Beranda: tampilkan ringkasan statistik scan, kalender aktivitas, tips alergi, dan scan terbaru.
export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  accountName,
  history,
  onStartScan,
  onOpenProfile,
  onOpenHistory,
}) => {
  const { t, language } = useLanguage();
  const [activeTipIndex, setActiveTipIndex] = useState(0);

  // Selected date on calendar (defaults to today)
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  // Calendar view mode: 'week' (compact strip) or 'month' (full grid)
  const [calendarMode, setCalendarMode] = useState<"week" | "month">("week");

  // Month currently viewed in the monthly calendar (for navigating prev/next months)
  const [viewedMonth, setViewedMonth] = useState<Date>(() => new Date());

  // Time-based greeting (e.g. Good Morning / Good Afternoon / Good Evening)
  const greetingText = useMemo(() => {
    const hour = new Date().getHours();
    let prefix = "";

    if (language === "id") {
      if (hour >= 4 && hour < 11) prefix = t("dashboard.goodMorning") || "Selamat Pagi";
      else if (hour >= 11 && hour < 15) prefix = t("dashboard.goodAfternoon") || "Selamat Siang";
      else if (hour >= 15 && hour < 18) prefix = t("dashboard.goodAfternoon") || "Selamat Sore";
      else prefix = t("dashboard.goodEvening") || "Selamat Malam";
    } else {
      if (hour >= 4 && hour < 12) prefix = t("dashboard.goodMorning") || "Good Morning";
      else if (hour >= 12 && hour < 17) prefix = t("dashboard.goodAfternoon") || "Good Afternoon";
      else prefix = t("dashboard.goodEvening") || "Good Evening";
    }

    const displayName = accountName?.trim() || t("common.defaultUser");
    return `${prefix}, ${displayName}`;
  }, [language, accountName, t]);

  const weekdayLabels = useMemo(
    () =>
      language === "id"
        ? ["M", "S", "S", "R", "K", "J", "S"]
        : ["S", "M", "T", "W", "T", "F", "S"],
    [language]
  );

  // Map of dates with scans to quickly identify which days have scans
  const scanDatesMap = useMemo(() => {
    const map = new Map<string, { total: number; hasDanger: boolean; hasSafe: boolean }>();
    for (const record of history) {
      if (!record.timestamp) continue;
      const d = new Date(record.timestamp);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const existing = map.get(key) || { total: 0, hasDanger: false, hasSafe: false };
      existing.total += 1;
      if (record.result?.overallRisk === "DANGER" || record.result?.overallRisk === "WARNING") {
        existing.hasDanger = true;
      } else if (record.result?.overallRisk === "SAFE") {
        existing.hasSafe = true;
      }
      map.set(key, existing);
    }
    return map;
  }, [history]);

  // Current calendar week (Sunday to Saturday) relative to today
  const weekDays = useMemo<DayItem[]>(() => {
    const now = new Date();
    const currentDay = now.getDay(); // 0 is Sunday
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - currentDay);

    const days: DayItem[] = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push({
        label: weekdayLabels[i],
        dateNumber: d.getDate(),
        fullDate: d,
        isToday: isSameDay(d, now),
      });
    }

    return days;
  }, [weekdayLabels]);

  // Days of the full month currently viewed
  const monthDays = useMemo<DayItem[]>(() => {
    const year = viewedMonth.getFullYear();
    const month = viewedMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
    const now = new Date();

    const items: DayItem[] = [];

    // Leading empty slots for proper alignment under day labels
    for (let i = 0; i < firstDayIndex; i++) {
      items.push({
        label: weekdayLabels[i],
        dateNumber: 0,
        fullDate: new Date(year, month, 1 - (firstDayIndex - i)),
        isToday: false,
        isEmpty: true,
      });
    }

    // Days in this month
    for (let day = 1; day <= totalDaysInMonth; day++) {
      const d = new Date(year, month, day);
      items.push({
        label: weekdayLabels[d.getDay()],
        dateNumber: day,
        fullDate: d,
        isToday: isSameDay(d, now),
        isEmpty: false,
      });
    }

    return items;
  }, [viewedMonth, weekdayLabels]);

  // Formatted header for month and year
  const monthTitle = useMemo(() => {
    const target = calendarMode === "month" ? viewedMonth : selectedDate;
    return target.toLocaleDateString(language === "id" ? "id-ID" : "en-US", {
      month: "long",
      year: "numeric",
    });
  }, [calendarMode, viewedMonth, selectedDate, language]);

  // Scans for the currently selected date
  const selectedDateScans = useMemo(() => {
    return history.filter((record) => {
      if (!record.timestamp) return false;
      const recordDate = new Date(record.timestamp);
      return isSameDay(recordDate, selectedDate);
    });
  }, [history, selectedDate]);

  // Real statistics strictly for the selected date
  // Hitung ringkasan total scan, produk aman, dan produk bermasalah dari riwayat.
  const stats = useMemo(() => {
    const total = selectedDateScans.length;
    let clean = 0;
    let flagged = 0;

    for (const record of selectedDateScans) {
      const risk = record.result?.overallRisk;
      if (risk === "SAFE") {
        clean += 1;
      } else if (risk === "DANGER" || risk === "WARNING") {
        flagged += 1;
      }
    }

    return { total, clean, flagged };
  }, [selectedDateScans]);

  // Check if a day has scans
  const getDayScanInfo = (d: Date) => {
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    return scanDatesMap.get(key);
  };

  const handleSelectDate = (date: Date) => {
    void hapticService.selection();
    setSelectedDate(date);
    setViewedMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };

  const handlePrevMonth = () => {
    void hapticService.selection();
    setViewedMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    void hapticService.selection();
    setViewedMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  };

  // Educational tips
  const tips = useMemo(() => {
    if (language === "id") {
      return [
        "Ukuran porsi pada label nutrisi sering kali jauh lebih kecil daripada yang sebenarnya dikonsumsi orang.",
        "Alergen pangan utama seperti kacang, susu, kedelai, dan telur wajib dicantumkan jelas pada kemasan.",
        "Label 'Bebas Gula' tidak berarti bebas karbohidrat, selalu periksa daftar komposisi lengkapnya.",
        "Peringatan 'Dapat mengandung jejak...' menandakan fasilitas produksi dipakai bersama makanan lain.",
        "Istilah seperti kasein atau whey mengindikasikan adanya turunan protein susu pada produk olahan.",
      ];
    }
    return [
      "Serving sizes on nutrition labels are often much smaller than what people actually eat.",
      "Major food allergens like peanuts, milk, soy, and eggs must be clearly declared on packaging.",
      "A 'Sugar-Free' claim doesn't mean carbohydrate-free; always check the full ingredient list.",
      "Cross-contamination warnings like 'May contain traces of' indicate shared facility equipment.",
      "Terms like casein or whey indicate hidden dairy derivatives in packaged food items.",
    ];
  }, [language]);

  const handleNextTip = () => {
    setActiveTipIndex((prev) => (prev + 1) % tips.length);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header: Safora + Dynamic Greeting */}
        <View style={styles.header}>
          <View style={styles.headerTitles}>
            <Text style={styles.brandTitle}>Safora</Text>
            <Text style={styles.greetingSubtitle}>{greetingText}</Text>
          </View>
        </View>

        {/* Calendar Card / Section */}
        <View style={styles.calendarSection}>
          {/* Calendar Header: Month title & Toggle button */}
          <View style={styles.calendarHeaderRow}>
            {calendarMode === "month" ? (
              <View style={styles.monthNavRow}>
                <TouchableOpacity
                  onPress={handlePrevMonth}
                  style={styles.monthNavButton}
                  accessibilityLabel="Previous month"
                >
                  <Feather name="chevron-left" size={18} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.monthTitleText}>{monthTitle}</Text>
                <TouchableOpacity
                  onPress={handleNextMonth}
                  style={styles.monthNavButton}
                  accessibilityLabel="Next month"
                >
                  <Feather name="chevron-right" size={18} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.monthTitleText}>{monthTitle}</Text>
            )}

            <TouchableOpacity
              style={styles.modeTogglePill}
              onPress={() => {
                void hapticService.selection();
                setCalendarMode((prev) => (prev === "week" ? "month" : "week"));
              }}
              activeOpacity={0.8}
            >
              <Feather
                name={calendarMode === "week" ? "calendar" : "minimize-2"}
                size={13}
                color={colors.primaryDark}
                style={{ marginRight: 4 }}
              />
              <Text style={styles.modeToggleText}>
                {calendarMode === "week"
                  ? language === "id"
                    ? "Lihat Bulan"
                    : "View Month"
                  : language === "id"
                  ? "Mingguan"
                  : "Weekly"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Mode 1: Compact Weekly Strip */}
          {calendarMode === "week" ? (
            <View style={styles.dateStripContainer}>
              {weekDays.map((item, index) => {
                const isSelected = isSameDay(item.fullDate, selectedDate);
                const scanInfo = getDayScanInfo(item.fullDate);
                const hasScans = Boolean(scanInfo && scanInfo.total > 0);

                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.dateCol}
                    onPress={() => handleSelectDate(item.fullDate)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.label} ${item.dateNumber}`}
                  >
                    <Text
                      style={[
                        styles.dayLabel,
                        isSelected && styles.dayLabelSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                    <View
                      style={[
                        styles.dateCircle,
                        isSelected && styles.dateCircleSelected,
                        !isSelected && item.isToday && styles.dateCircleTodayOutline,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateNumber,
                          isSelected && styles.dateNumberSelected,
                        ]}
                      >
                        {item.dateNumber}
                      </Text>
                    </View>

                    {/* Scan indicator dot */}
                    {hasScans ? (
                      <View
                        style={[
                          styles.scanIndicatorDot,
                          scanInfo?.hasDanger
                            ? styles.scanDotDanger
                            : styles.scanDotSafe,
                        ]}
                      />
                    ) : item.isToday && !isSelected ? (
                      <View style={styles.todayDot} />
                    ) : (
                      <View style={styles.emptyDot} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            /* Mode 2: Full Monthly Calendar Grid */
            <View style={styles.monthGridContainer}>
              {/* Day column headers */}
              <View style={styles.monthDaysHeaderRow}>
                {weekdayLabels.map((col, idx) => (
                  <Text key={idx} style={styles.monthHeaderDayLabel}>
                    {col}
                  </Text>
                ))}
              </View>

              {/* Month dates grid */}
              <View style={styles.monthCellsGrid}>
                {monthDays.map((item, idx) => {
                  if (item.isEmpty) {
                    return <View key={idx} style={styles.monthCellEmpty} />;
                  }

                  const isSelected = isSameDay(item.fullDate, selectedDate);
                  const scanInfo = getDayScanInfo(item.fullDate);
                  const hasScans = Boolean(scanInfo && scanInfo.total > 0);

                  return (
                    <TouchableOpacity
                      key={idx}
                      style={styles.monthCell}
                      onPress={() => handleSelectDate(item.fullDate)}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.monthCellCircle,
                          isSelected && styles.dateCircleSelected,
                          !isSelected && item.isToday && styles.dateCircleTodayOutline,
                        ]}
                      >
                        <Text
                          style={[
                            styles.monthCellText,
                            isSelected && styles.dateNumberSelected,
                          ]}
                        >
                          {item.dateNumber}
                        </Text>
                      </View>

                      {/* Dot marker showing if this day has scans */}
                      {hasScans ? (
                        <View
                          style={[
                            styles.scanIndicatorDot,
                            scanInfo?.hasDanger
                              ? styles.scanDotDanger
                              : styles.scanDotSafe,
                          ]}
                        />
                      ) : item.isToday && !isSelected ? (
                        <View style={styles.todayDot} />
                      ) : (
                        <View style={styles.emptyDot} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Legend guide */}
              <View style={styles.calendarLegendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.scanIndicatorDot, styles.scanDotSafe, { marginRight: 5 }]} />
                  <Text style={styles.legendText}>
                    {language === "id" ? "Ada Scan (Aman)" : "Scanned (Clean)"}
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.scanIndicatorDot, styles.scanDotDanger, { marginRight: 5 }]} />
                  <Text style={styles.legendText}>
                    {language === "id" ? "Ada Alergen" : "Flagged"}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Stats Card: 3 Columns for selected date */}
        <View style={styles.statsCard}>
          <View style={styles.statCol}>
            <View style={styles.statTopRow}>
              <Ionicons
                name="barcode-outline"
                size={18}
                color={colors.primary}
                style={styles.statIcon}
              />
              <Text style={styles.statNumber}>{stats.total}</Text>
            </View>
            <Text style={styles.statLabel}>{t("dashboard.totalScans") || "Total Scans"}</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statCol}>
            <View style={styles.statTopRow}>
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={colors.safe}
                style={styles.statIcon}
              />
              <Text style={styles.statNumber}>{stats.clean}</Text>
            </View>
            <Text style={styles.statLabel}>{t("dashboard.clean") || "Clean"}</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statCol}>
            <View style={styles.statTopRow}>
              <Ionicons
                name="warning"
                size={17}
                color={colors.danger}
                style={styles.statIcon}
              />
              <Text style={styles.statNumber}>{stats.flagged}</Text>
            </View>
            <Text style={styles.statLabel}>{t("dashboard.flagged") || "Flagged"}</Text>
          </View>
        </View>

        {/* Primary CTA Card: Scan a Product */}
        <TouchableOpacity
          style={styles.scanPrimaryCard}
          onPress={onStartScan}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel={t("dashboard.scanProduct") || "Scan a Product"}
        >
          <View style={styles.scanCardTextContainer}>
            <Text style={styles.scanCardTitle}>
              {t("dashboard.scanProduct") || "Scan a Product"}
            </Text>
            <Text style={styles.scanCardSubtitle}>
              {t("dashboard.scanProductSubtitle") || "Check ingredients and packaging"}
            </Text>
          </View>
          <View style={styles.scanCardIconWrapper}>
            <Ionicons name="scan" size={30} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        {/* Secondary Navigation Card: Scan History */}
        <TouchableOpacity
          style={styles.historyCard}
          onPress={onOpenHistory}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel={t("dashboard.scanHistory") || "Scan History"}
        >
          <View style={styles.historyCardTextContainer}>
            <Text style={styles.historyCardTitle}>
              {t("dashboard.scanHistory") || "Scan History"}
            </Text>
            <Text style={styles.historyCardSubtitle}>
              {selectedDateScans.length > 0
                ? `${selectedDateScans.length} ${language === 'id' ? 'produk pada tanggal ini' : 'products on this date'}`
                : t("dashboard.scanHistorySubtitle") || "View all your past scans"}
            </Text>
          </View>
          <View style={styles.historyCardRight}>
            <MaterialCommunityIcons
              name="history"
              size={24}
              color={colors.primary}
              style={{ marginRight: 6 }}
            />
            <Feather name="chevron-right" size={20} color={colors.textMuted} />
          </View>
        </TouchableOpacity>

        {/* Info Card: Did You Know? */}
        <TouchableOpacity
          style={styles.infoCard}
          onPress={handleNextTip}
          activeOpacity={0.92}
        >
          <View style={styles.infoHeader}>
            <Ionicons name="bulb" size={20} color="#F59E0B" />
            <Text style={styles.infoTitle}>
              {t("dashboard.didYouKnow") || "Did You Know?"}
            </Text>
          </View>
          <Text style={styles.infoBodyText}>{tips[activeTipIndex]}</Text>

          {/* Pagination dots */}
          <View style={styles.paginationRow}>
            {tips.map((_, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => setActiveTipIndex(idx)}
                style={[
                  styles.paginationDot,
                  idx === activeTipIndex && styles.paginationDotActive,
                ]}
              />
            ))}
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl + 40,
  },
  header: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  headerTitles: {
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.textPrimary,
    letterSpacing: -0.6,
  },
  greetingSubtitle: {
    fontSize: 15,
    fontWeight: "400",
    color: colors.textSecondary,
    marginTop: 3,
  },

  // Calendar Section
  calendarSection: {
    marginBottom: spacing.md,
  },
  calendarHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.sm,
  },
  monthTitleText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  monthNavRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  monthNavButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  modeTogglePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryLight,
  },
  modeToggleText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primaryDark,
  },

  // Week Date Strip
  dateStripContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  dateCol: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    paddingVertical: 2,
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textMuted,
    marginBottom: 6,
  },
  dayLabelSelected: {
    color: colors.primaryDark,
    fontWeight: "700",
  },
  dateCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dateCircleSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  dateCircleTodayOutline: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateNumber: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  dateNumberSelected: {
    fontWeight: "800",
    color: colors.primaryDark,
  },

  // Scan indicator dots
  scanIndicatorDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 4,
  },
  scanDotSafe: {
    backgroundColor: colors.safe,
  },
  scanDotDanger: {
    backgroundColor: colors.danger,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
    marginTop: 4,
  },
  emptyDot: {
    width: 4,
    height: 4,
    marginTop: 4,
  },

  // Monthly Grid
  monthGridContainer: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.sm,
  },
  monthDaysHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  monthHeaderDayLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textMuted,
    width: 38,
    textAlign: "center",
  },
  monthCellsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
  },
  monthCell: {
    width: "14.28%", // 100% / 7 columns
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 5,
  },
  monthCellEmpty: {
    width: "14.28%",
    paddingVertical: 5,
  },
  monthCellCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  monthCellText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  calendarLegendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  legendText: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
  },

  // Stats Card
  statsCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  statCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  statTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  statIcon: {
    marginRight: 6,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textMuted,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.borderLight,
  },

  // Primary CTA Card: Scan a Product
  scanPrimaryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.primary,
    borderRadius: radii.xl,
    paddingVertical: 18,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  scanCardTextContainer: {
    flex: 1,
    paddingRight: spacing.md,
  },
  scanCardTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.textInverse,
    letterSpacing: -0.2,
  },
  scanCardSubtitle: {
    fontSize: 13,
    fontWeight: "400",
    color: "rgba(255, 255, 255, 0.9)",
    marginTop: 4,
  },
  scanCardIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },

  // Secondary Card: Scan History
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingVertical: 18,
    paddingHorizontal: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  historyCardTextContainer: {
    flex: 1,
    paddingRight: spacing.md,
  },
  historyCardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  historyCardSubtitle: {
    fontSize: 13,
    fontWeight: "400",
    color: colors.textSecondary,
    marginTop: 4,
  },
  historyCardRight: {
    flexDirection: "row",
    alignItems: "center",
  },

  // Info Card: Did You Know?
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.xl,
    ...shadows.sm,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textSecondary,
    marginLeft: 8,
    letterSpacing: -0.2,
  },
  infoBodyText: {
    fontSize: 17,
    lineHeight: 25,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.3,
    marginBottom: 20,
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#E2E8F0",
  },
  paginationDotActive: {
    width: 16,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
});
