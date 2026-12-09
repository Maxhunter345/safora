import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { HighlightToken } from "../../types/allergen";

export interface DangerHighlightTextProps {
  tokens: HighlightToken[];
  rawText: string;
}

// Render teks komposisi dengan penanda warna merah (bahaya) dan kuning (peringatan) pada alergen.
export const DangerHighlightText: React.FC<DangerHighlightTextProps> = ({
  tokens,
  rawText,
}) => {
  const { t } = useLanguage();
  const translateIngredientsLabel = (text: string) =>
    text.replace(/\bingredients\b/gi, t("result.ingredientsLabel"));

  if (!tokens || tokens.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.normalText}>
          {translateIngredientsLabel(rawText)}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.paragraph}>
        {tokens.map((token, index) => {
          if (token.isDangerous) {
            return (
              <Text key={`token-${index}`} style={styles.dangerHighlight}>
                {" "}{translateIngredientsLabel(token.text)}{" "}
              </Text>
            );
          }

          if (token.isWarning) {
            return (
              <Text key={`token-${index}`} style={styles.warningHighlight}>
                {" "}{translateIngredientsLabel(token.text)}{" "}
              </Text>
            );
          }

          return (
            <Text key={`token-${index}`} style={styles.normalText}>
              {translateIngredientsLabel(token.text)}
            </Text>
          );
        })}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#F8FAFC",
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  paragraph: {
    fontSize: 13.5,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  normalText: {
    fontSize: 13.5,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  dangerHighlight: {
    backgroundColor: "#FEE2E2",
    color: "#991B1B",
    fontWeight: "700",
    borderRadius: 4,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  warningHighlight: {
    backgroundColor: "#FEF3C7",
    color: "#92400E",
    fontWeight: "700",
    borderRadius: 4,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
});
