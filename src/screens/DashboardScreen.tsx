import { Feather, Ionicons } from "@expo/vector-icons";
import React from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, radii, spacing, typography } from "../constants/theme";
import { useLanguage } from "../i18n/LanguageContext";
import { ScanHistoryRecord } from "../types/history";

type DashboardScreenProps = {
  accountName: string;
  history: ScanHistoryRecord[];
  onStartScan: () => void;
  onOpenProfile: () => void;
  onOpenHistory: () => void;
};

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  accountName,
  history,
  onStartScan,
  onOpenProfile,
  onOpenHistory,
}) => {
  const { t } = useLanguage();

  function riskLabel(record: ScanHistoryRecord) {
    if (record.result.overallRisk === "SAFE") return t("dashboard.risk.safe");
    if (record.result.overallRisk === "DANGER")
      return t("dashboard.risk.danger");
    return t("dashboard.risk.warning");
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              {t("dashboard.greeting")}
              {accountName}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.profileButton}
            onPress={onOpenProfile}
            accessibilityLabel={t("tab.profile")}
          >
            <Feather name="user" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.scanCard}
          onPress={onStartScan}
          activeOpacity={0.9}
        >
          <View style={styles.scanIconCircle}>
            <Ionicons name="scan-outline" size={34} color="#111827" />
          </View>
          <Text style={styles.scanTitle}>{t("dashboard.scanProduct")}</Text>
        </TouchableOpacity>

        <View style={styles.recentHeader}>
          <Text style={styles.recentTitle}>{t("dashboard.recentScans")}</Text>
          <TouchableOpacity onPress={onOpenHistory}>
            <Text style={styles.historyLink}>{t("dashboard.viewHistory")}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.recentList}>
          {history.slice(0, 2).map((record) => (
            <TouchableOpacity
              key={record.id}
              style={styles.recentRow}
              onPress={onOpenHistory}
            >
              <View style={styles.productIcon}>
                <Feather name="package" size={20} color="#64748B" />
              </View>
              <View style={styles.recentText}>
                <Text style={styles.productName} numberOfLines={1}>
                  {record.productName}
                </Text>
                <Text style={styles.productTime}>
                  {new Date(record.timestamp).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  record.result.overallRisk === "SAFE"
                    ? styles.safeBadge
                    : styles.warningBadge,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    record.result.overallRisk === "SAFE"
                      ? styles.safeText
                      : styles.warningText,
                  ]}
                >
                  {riskLabel(record)}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  content: { padding: spacing.lg, paddingBottom: 32 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  greeting: {
    ...typography.titlePage,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: colors.border,
  },
  scanCard: {
    minHeight: 148,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: "#111827",
  },
  scanIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    marginBottom: spacing.sm,
  },
  scanTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  recentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
  },
  recentTitle: {
    ...typography.titleSection,
  },
  historyLink: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  recentList: {
    gap: spacing.sm,
  },
  recentRow: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: "#FFFFFF",
  },
  productIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
  },
  recentText: {
    flex: 1,
  },
  productName: {
    ...typography.titleCard,
  },
  productTime: {
    ...typography.caption,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  warningBadge: {
    backgroundColor: colors.dangerLight,
    borderColor: colors.dangerBorder,
  },
  safeBadge: {
    backgroundColor: colors.safeLight,
    borderColor: colors.safeBorder,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  warningText: {
    color: colors.danger,
  },
  safeText: {
    color: colors.safeDark,
  },
});
