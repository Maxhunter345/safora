import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, radii, spacing } from '../../constants/theme';

export interface BadgeProps {
  label: string;
  variant?: 'success' | 'warning' | 'danger' | 'neutral' | 'primary';
  size?: 'sm' | 'md';
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'neutral',
  size = 'md',
  style,
  textStyle,
  icon,
}) => {
  const getBadgeColors = () => {
    switch (variant) {
      case 'success':
        return { bg: colors.safeLight, text: colors.safeDark, border: colors.safeBorder };
      case 'warning':
        return { bg: colors.warningLight, text: colors.warningDark, border: colors.warningBorder };
      case 'danger':
        return { bg: colors.dangerLight, text: colors.danger, border: colors.dangerBorder };
      case 'primary':
        return { bg: colors.primaryLight, text: colors.primaryDark, border: '#BAE6FD' };
      case 'neutral':
      default:
        return { bg: colors.borderLight, text: colors.textSecondary, border: colors.border };
    }
  };

  const currentColors = getBadgeColors();
  const isSm = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: currentColors.bg,
          borderColor: currentColors.border,
          paddingVertical: isSm ? 2 : 4,
          paddingHorizontal: isSm ? spacing.sm : spacing.md,
        },
        style,
      ]}
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text
        style={[
          styles.text,
          {
            color: currentColors.text,
            fontSize: isSm ? 11 : 12,
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  iconContainer: {
    marginRight: 4,
  },
  text: {
    fontWeight: '700',
  },
});
