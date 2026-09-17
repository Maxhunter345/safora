import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';

import { colors, radii, spacing, typography } from '../constants/theme';
import { ScanHistoryRecord } from '../types/history';

type DashboardScreenProps = {
  accountName: string;
  history: ScanHistoryRecord[];
  onStartScan: () => void;
  onOpenProfile: () => void;
  onOpenHistory: () => void;
};

function riskLabel(record: ScanHistoryRecord) {
  return record.result.overallRisk === 'DANGER' ? 'WARNING' : record.result.overallRisk;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  accountName,
  history,
  onStartScan,
  onOpenProfile,
  onOpenHistory,
}) => (
  <SafeAreaView style={styles.safeArea}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hi, {accountName}</Text>
          <Text style={styles.subGreeting}>Check ingredients before you buy.</Text>
        </View>
        <TouchableOpacity style={styles.profileButton} onPress={onOpenProfile} accessibilityLabel="Buka profile">
          <Feather name="user" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.scanCard} onPress={onStartScan} activeOpacity={0.9}>
        <View style={styles.scanIconCircle}><Ionicons name="scan-outline" size={34} color="#111827" /></View>
        <Text style={styles.scanTitle}>Scan Product</Text>
        <Text style={styles.scanDescription}>Extract and cross-reference ingredients instantly</Text>
      </TouchableOpacity>

      <View style={styles.recentHeader}>
        <Text style={styles.recentTitle}>Recent Scans</Text>
        <TouchableOpacity onPress={onOpenHistory}><Text style={styles.historyLink}>View History</Text></TouchableOpacity>
      </View>

      <View style={styles.recentList}>
        {history.slice(0, 2).map((record) => (
          <TouchableOpacity key={record.id} style={styles.recentRow} onPress={onOpenHistory}>
            <View style={styles.productIcon}><Feather name="package" size={20} color="#64748B" /></View>
            <View style={styles.recentText}>
              <Text style={styles.productName} numberOfLines={1}>{record.productName}</Text>
              <Text style={styles.productTime}>{new Date(record.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text>
            </View>
            <View style={[styles.statusBadge, record.result.overallRisk === 'SAFE' ? styles.safeBadge : styles.warningBadge]}>
              <Text style={[styles.statusText, record.result.overallRisk === 'SAFE' ? styles.safeText : styles.warningText]}>{riskLabel(record)}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  </SafeAreaView>
);

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { padding: spacing.lg, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm, marginBottom: spacing.xl },
  greeting: {
    ...typography.titlePage,
  },
  subGreeting: {
    ...typography.subtitle,
    marginTop: 3,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
  },
  scanCard: {
    minHeight: 186,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: '#111827',
  },
  scanIconCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginBottom: spacing.md,
  },
  scanTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  scanDescription: {
    ...typography.subtitle,
    color: '#E2E8F0',
    textAlign: 'center',
    marginTop: 6,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
  },
  recentTitle: {
    ...typography.titleSection,
  },
  historyLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  recentList: {
    gap: spacing.sm,
  },
  recentRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: '#FFFFFF',
  },
  productIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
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
    fontWeight: '800',
  },
  warningText: {
    color: colors.danger,
  },
  safeText: {
    color: colors.safeDark,
  },
});
