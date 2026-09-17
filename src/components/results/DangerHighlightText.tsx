import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radii, spacing, typography } from '../../constants/theme';
import { HighlightToken } from '../../types/allergen';

export interface DangerHighlightTextProps {
  tokens: HighlightToken[];
  rawText: string;
}

export const DangerHighlightText: React.FC<DangerHighlightTextProps> = ({
  tokens,
  rawText,
}) => {
  if (!tokens || tokens.length === 0) {
    return <Text style={styles.normalText}>{rawText}</Text>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.paragraph}>
        {tokens.map((token, index) => {
          if (token.isDangerous) {
            return (
              <Text key={`token-${index}`} style={styles.dangerHighlight}>
                {' '}{token.text}{' '}
              </Text>
            );
          }

          if (token.isWarning) {
            return (
              <Text key={`token-${index}`} style={styles.warningHighlight}>
                {' '}{token.text}{' '}
              </Text>
            );
          }

          return (
            <Text key={`token-${index}`} style={styles.normalText}>
              {token.text}
            </Text>
          );
        })}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    lineHeight: 24,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  normalText: {
    ...typography.body,
    color: colors.textPrimary,
    lineHeight: 24,
  },
  dangerHighlight: {
    backgroundColor: colors.danger,
    color: '#FFFFFF',
    fontWeight: '800',
    borderRadius: 4,
    overflow: 'hidden',
    paddingHorizontal: 4,
  },
  warningHighlight: {
    backgroundColor: colors.warningLight,
    color: colors.warningDark,
    fontWeight: '700',
    borderRadius: 4,
    overflow: 'hidden',
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
});
