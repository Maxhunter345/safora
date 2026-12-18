import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { useLanguage } from '../../i18n/LanguageContext';
import { radii, spacing, typography } from '../../constants/theme';

export const OfflineBanner: React.FC = () => {
  const { isOffline } = useNetworkStatus();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  if (!isOffline) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={[
        styles.overlay,
        { top: insets.top > 0 ? insets.top + 6 : spacing.sm },
      ]}
    >
      <View style={styles.pill}>
        <View style={styles.indicatorDot} />
        <Text style={styles.bannerText}>{t('common.offlineMode')}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A', // Deep slate neutral
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
  },
  indicatorDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#F59E0B', // Subtle amber offline status dot
    marginRight: 7,
  },
  bannerText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
    color: '#F8FAFC',
    letterSpacing: 0.3,
  },
});
