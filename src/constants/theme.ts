/**
 * Food Allergen Detector App - Safety Design System
 * Focuses on high-contrast, instant visual feedback for safety and allergen risks.
 */

import { Platform } from 'react-native';

export const colors = {
  // Brand identity (Medical trust & health)
  primary: '#0284C7',
  primaryDark: '#0369A1',
  primaryLight: '#E0F2FE',
  primaryMuted: 'rgba(2, 132, 199, 0.12)',

  // Risk levels
  danger: '#DC2626',
  dangerDark: '#991B1B',
  dangerLight: '#FEF2F2',
  dangerBorder: '#FCA5A5',

  warning: '#D97706',
  warningDark: '#92400E',
  warningLight: '#FFFBEB',
  warningBorder: '#FDE68A',

  safe: '#059669',
  safeDark: '#065F46',
  safeLight: '#ECFDF5',
  safeBorder: '#A7F3D0',

  // Surfaces & Backgrounds
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  cardBg: '#FFFFFF',
  overlayDark: 'rgba(15, 23, 42, 0.7)',
  glassDark: 'rgba(15, 23, 42, 0.85)',

  // Typography hierarchy
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',

  // Borders & Dividers
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  borderFocus: '#0284C7',

  // Scanner UI
  reticleYellow: '#FBBF24',
  reticleRed: '#EF4444',
  reticleGreen: '#10B981',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
  round: 9999,
  full: 9999,
};

export const typography = {
  // Semantic Headings
  titlePage: {
    fontSize: 24,
    fontWeight: '800' as const,
    lineHeight: 30,
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  titleSection: {
    fontSize: 17,
    fontWeight: '700' as const,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  titleCard: {
    fontSize: 15,
    fontWeight: '700' as const,
    lineHeight: 20,
    color: colors.textPrimary,
  },

  // Supporting & Subtitles
  subtitle: {
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  subtitleBold: {
    fontSize: 13,
    fontWeight: '700' as const,
    lineHeight: 18,
    color: colors.textPrimary,
  },

  // Standard Body
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  bodyBold: {
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
    color: colors.textPrimary,
  },

  // Small & Details
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    lineHeight: 16,
    color: colors.textMuted,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700' as const,
    lineHeight: 16,
  },
  button: {
    fontSize: 15,
    fontWeight: '700' as const,
    lineHeight: 20,
  },

  // Legacy aliases for backward compatibility
  h1: {
    fontSize: 24,
    fontWeight: '800' as const,
    lineHeight: 30,
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  h2: {
    fontSize: 18,
    fontWeight: '700' as const,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  h3: {
    fontSize: 15,
    fontWeight: '700' as const,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: '800' as const,
    letterSpacing: 0.5,
  },
};

export const shadows = {
  sm: Platform.select({
    web: {
      boxShadow: '0 1px 2px rgba(15, 23, 42, 0.05)',
    } as any,
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    },
  }),
  md: Platform.select({
    web: {
      boxShadow: '0 4px 8px rgba(15, 23, 42, 0.08)',
    } as any,
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 4,
    },
  }),
  lg: Platform.select({
    web: {
      boxShadow: '0 8px 16px rgba(15, 23, 42, 0.14)',
    } as any,
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 16,
      elevation: 8,
    },
  }),
  dangerAlert: Platform.select({
    web: {
      boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)',
    } as any,
    default: {
      shadowColor: colors.danger,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 12,
      elevation: 6,
    },
  }),
};
