import { Feather } from "@expo/vector-icons";
import React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { AllergenDefinition } from "../../types/allergen";

export interface AllergenInfoModalProps {
  allergen: AllergenDefinition | null;
  onClose: () => void;
  onDelete?: (id: string) => void;
}

export const AllergenInfoModal: React.FC<AllergenInfoModalProps> = ({
  allergen,
  onClose,
  onDelete,
}) => {
  const { t } = useLanguage();
  if (!allergen) return null;

  const isCustom =
    allergen.id.startsWith("custom_") ||
    allergen.category === "Kustom" ||
    allergen.category === "Custom";
  const descriptionKey = `allergen.${allergen.id}.description`;
  const translatedDescription = t(descriptionKey);
  const displayDescription = isCustom
    ? allergen.description || t("allergen.defaultDescription")
    : translatedDescription !== descriptionKey
      ? translatedDescription
      : allergen.description || t("allergen.defaultDescription");

  const distinctDerivatives = (allergen.derivatives || []).filter(
    (d) =>
      d.trim().toLowerCase() !== allergen.name.trim().toLowerCase() &&
      d.trim().toLowerCase() !== allergen.id.toLowerCase()
  );

  return (
    <Modal
      visible={!!allergen}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              {allergen.icon ? (
                <View style={styles.modalIconBox}>
                  <Text style={styles.modalIconText}>{allergen.icon}</Text>
                </View>
              ) : null}
              <View style={styles.headerTextWrap}>
                <Text style={styles.title}>{allergen.name}</Text>
                {allergen.category ? (
                  <Text style={styles.categoryBadge}>{allergen.category}</Text>
                ) : null}
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={12}
              accessibilityLabel={t("common.close")}
              style={styles.closeIconBtn}
            >
              <Feather name="x" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.description}>
            {displayDescription}
          </Text>

          {distinctDerivatives.length > 0 && (
            <View style={styles.derivativesSection}>
              <Text style={styles.derivativesLabel}>
                {t("allergen.hiddenDerivatives")}
              </Text>
              <Text style={styles.derivativesText}>
                {distinctDerivatives.join(", ")}
              </Text>
            </View>
          )}

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>{t("allergen.understood")}</Text>
          </TouchableOpacity>

          {isCustom && onDelete && (
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => {
                onDelete(allergen.id);
                onClose();
              }}
            >
              <Feather name="trash-2" size={15} color={colors.danger} />
              <Text style={styles.deleteBtnText}>
                {t("allergen.deleteCustom")}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.lg,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  card: {
    padding: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  modalIconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  modalIconText: {
    fontSize: 18,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    ...typography.titleSection,
  },
  categoryBadge: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeIconBtn: {
    padding: spacing.xs,
  },
  description: {
    ...typography.body,
    lineHeight: 21,
    marginTop: spacing.xs,
  },
  derivativesSection: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: colors.border,
  },
  derivativesLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
    marginBottom: 4,
  },
  derivativesText: {
    ...typography.subtitle,
    lineHeight: 18,
  },
  closeBtn: {
    marginTop: spacing.lg,
    minHeight: 46,
    borderRadius: radii.sm,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  deleteBtn: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: spacing.sm,
  },
  deleteBtnText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: "600",
  },
});
