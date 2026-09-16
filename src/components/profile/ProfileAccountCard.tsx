import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

import { colors, radii, spacing, typography } from '../../constants/theme';
import { AccountDetails } from '../../hooks/useProfiles';

export interface ProfileAccountCardProps {
  account: AccountDetails;
  isGuest: boolean;
  userEmail?: string;
  onEditPress: () => void;
  onLogoutPress: () => void;
}

export const ProfileAccountCard: React.FC<ProfileAccountCardProps> = ({
  account,
  isGuest,
  userEmail,
  onEditPress,
  onLogoutPress,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.avatarWrap}>
        <Feather name="user" color={colors.textPrimary} size={26} />
      </View>

      <View style={styles.infoWrap}>
        <Text style={styles.name} numberOfLines={1}>
          {isGuest ? (account.name || 'Tamu (Guest)') : (account.name || userEmail?.split('@')[0] || 'User')}
        </Text>
        <Text style={styles.email} numberOfLines={1}>
          {isGuest ? 'Penyimpanan Lokal (Tanpa Akun)' : (userEmail || account.email || 'Akun Terhubung')}
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.editBtn} onPress={onEditPress} accessibilityLabel="Edit profile">
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={onLogoutPress}
          accessibilityLabel="Log out"
          hitSlop={8}
        >
          <Feather name="log-out" size={15} color={colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  infoWrap: {
    flex: 1,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },
  name: {
    ...typography.titleCard,
  },
  email: {
    ...typography.subtitle,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editBtn: {
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  logoutBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
