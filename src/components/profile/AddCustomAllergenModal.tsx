import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  LayoutAnimation,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  UIManager,
  View,
  useWindowDimensions,
} from "react-native";

import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";
import { fetchCustomAllergenDerivatives } from "../../services/openFoodFactsService";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const PRESET_ICONS = [
  "☕", "🍓", "🍫", "🥑", "🍯", "🥩", "🐟", "🌶️",
  "🍵", "🧀", "🍤", "🍄", "🥜", "🥛", "🍞", "🥝",
  "🍍", "🥥", "🌽", "🧄", "🧅", "🍎", "🍌", "🍗",
  "🍷", "🍺", "🏷️",
];

export interface AddCustomAllergenModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (name: string, icon: string, description: string, derivatives: string[]) => void;
}

export const AddCustomAllergenModal: React.FC<AddCustomAllergenModalProps> = ({
  visible,
  onClose,
  onSave,
}) => {
  const { t } = useLanguage();
  const { height: windowHeight } = useWindowDimensions();
  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("☕");
  const [derivativesText, setDerivativesText] = useState("");
  const [description, setDescription] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isFetchingDerivatives, setIsFetchingDerivatives] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const fetchRequestIdRef = useRef(0);
  const fetchedForNameRef = useRef("");
  const fetchedDerivativesRef = useRef<string[]>([]);
  const userEditedDerivativesRef = useRef(false);

  const handleNameChange = (nextValue: string) => {
    setName(nextValue);
    if (nextValue.trim().length < 2) {
      fetchRequestIdRef.current += 1;
      fetchedForNameRef.current = "";
      fetchedDerivativesRef.current = [];
      setIsFetchingDerivatives(false);
      if (!userEditedDerivativesRef.current) {
        setDerivativesText("");
      }
    }
  };

  useEffect(() => {
    if (!visible) return;
    const trimmed = name.trim();
    if (trimmed.length < 2) return;

    const requestId = ++fetchRequestIdRef.current;
    const timer = setTimeout(() => {
      setIsFetchingDerivatives(true);
      void fetchCustomAllergenDerivatives(trimmed)
        .then((results) => {
          if (fetchRequestIdRef.current !== requestId) return;
          const distinct = results.filter(
            (item) => item.toLowerCase() !== trimmed.toLowerCase()
          );
          fetchedForNameRef.current = trimmed.toLowerCase();
          fetchedDerivativesRef.current = distinct;
          if (!userEditedDerivativesRef.current) {
            setDerivativesText(distinct.join(", "));
          }
        })
        .finally(() => {
          if (fetchRequestIdRef.current === requestId) {
            setIsFetchingDerivatives(false);
          }
        });
    }, 550);

    return () => clearTimeout(timer);
  }, [name, visible]);

  const resetForm = () => {
    fetchRequestIdRef.current += 1;
    fetchedForNameRef.current = "";
    fetchedDerivativesRef.current = [];
    userEditedDerivativesRef.current = false;
    setIsFetchingDerivatives(false);
    setIsSaving(false);
    setName("");
    setDerivativesText("");
    setDescription("");
    setSelectedIcon("☕");
  };

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      } catch {
        // Fallback
      }
      setKeyboardHeight(e.endCoordinates.height);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      } catch {
        // Fallback
      }
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName || isSaving) return;
    Keyboard.dismiss();

    const parsedManual = derivativesText
      .split(/[,;\n]/)
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);

    let autoDerivatives = fetchedDerivativesRef.current;
    if (fetchedForNameRef.current !== trimmedName.toLowerCase()) {
      setIsSaving(true);
      try {
        autoDerivatives = await fetchCustomAllergenDerivatives(trimmedName);
      } finally {
        setIsSaving(false);
      }
    }

    const mergedDerivatives = Array.from(
      new Set([...autoDerivatives, ...parsedManual])
    );

    onSave(trimmedName, selectedIcon, description.trim(), mergedDerivatives);
    resetForm();
    onClose();
  };

  const handleCancel = () => {
    if (isSaving) return;
    Keyboard.dismiss();
    resetForm();
    onClose();
  };

  const isFloating = keyboardHeight > 0;
  const floatingMaxHeight = isFloating
    ? Math.max(280, windowHeight - keyboardHeight - 40)
    : "92%";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent={true}
      onRequestClose={handleCancel}
    >
      <View
        style={[
          styles.overlay,
          isFloating && {
            justifyContent: "flex-end",
            paddingBottom: keyboardHeight + (Platform.OS === "android" ? 14 : 8),
          },
        ]}
      >
        {/* Backdrop: Tap anywhere outside to dismiss keyboard */}
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <View
          style={[
            styles.card,
            { maxHeight: floatingMaxHeight },
            isFloating && styles.cardFloating,
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerTitleWrap}>
              <Text style={styles.title}>{t("profile.addCustomBtnTitle")}</Text>
            </View>
            <TouchableOpacity
              onPress={handleCancel}
              hitSlop={12}
              accessibilityLabel={t("common.close")}
              style={styles.closeIconBtn}
            >
              <Feather name="x" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollView}
            showsVerticalScrollIndicator={true}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* Field 1: Nama Alergen */}
            <View style={styles.formGroup}>
              <Text style={styles.fieldLabel}>
                {t("profile.customNameLabel")}
              </Text>
              <TextInput
                style={styles.input}
                placeholder={t("profile.customNamePlaceholder")}
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={handleNameChange}
                autoFocus={false}
                returnKeyType="next"
                onFocus={() => {
                  scrollViewRef.current?.scrollTo({ y: 0, animated: true });
                }}
              />
            </View>

            <View style={styles.formGroup}>
              <View style={styles.iconHeaderRow}>
                <Text style={styles.fieldLabel}>
                  {t("profile.customIconLabel")}
                </Text>
                <Text style={styles.selectedIconPreview}>
                  {selectedIcon}
                </Text>
              </View>
              <View style={styles.iconGrid}>
                {PRESET_ICONS.map((icon) => {
                  const isSelected = selectedIcon === icon;
                  return (
                    <TouchableOpacity
                      key={icon}
                      style={[
                        styles.iconChoice,
                        isSelected && styles.iconChoiceSelected,
                      ]}
                      onPress={() => setSelectedIcon(icon)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.iconEmoji}>{icon}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.formGroup}>
              <View style={styles.derivativesHeaderRow}>
                <Text style={styles.fieldLabel}>
                  {t("profile.customDerivativesLabel")}
                </Text>
                {isFetchingDerivatives && (
                  <View style={styles.fetchingBadge}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text style={styles.fetchingText}>Open Food Facts...</Text>
                  </View>
                )}
              </View>
              <Text style={styles.fieldHint}>
                {t("profile.customDerivativesHint")}
              </Text>
              <TextInput
                style={[styles.input, styles.derivativesInput]}
                placeholder={t("profile.customDerivativesPlaceholder")}
                placeholderTextColor={colors.textMuted}
                value={derivativesText}
                onChangeText={(value) => {
                  userEditedDerivativesRef.current = value.trim().length > 0;
                  setDerivativesText(value);
                }}
                multiline={true}
                numberOfLines={2}
                textAlignVertical="top"
                autoCapitalize="none"
                returnKeyType="next"
                onFocus={() => {
                  setTimeout(() => {
                    scrollViewRef.current?.scrollTo({ y: 160, animated: true });
                  }, 120);
                }}
              />
            </View>

            {/* Field 4: Penjelasan / Deskripsi (Opsional) */}
            <View style={styles.formGroup}>
              <Text style={styles.fieldLabel}>
                {t("profile.customDescLabel")}
              </Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder={t("profile.customDescPlaceholder")}
                placeholderTextColor={colors.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline={true}
                numberOfLines={3}
                textAlignVertical="top"
                onFocus={() => {
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 120);
                }}
              />
            </View>
          </ScrollView>

          {/* Actions */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={handleCancel}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelBtnText}>{t("common.cancel")}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveBtn,
                (!name.trim() || isSaving) && styles.saveBtnDisabled,
              ]}
              onPress={() => void handleSave()}
              disabled={!name.trim() || isSaving}
              activeOpacity={0.8}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>{t("common.save")}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.md,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
  },
  card: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    display: "flex",
    flexDirection: "column",
  },
  cardFloating: {
    elevation: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.xs,
  },
  headerTitleWrap: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  title: {
    ...typography.titleSection,
    color: colors.textPrimary,
    fontSize: 17,
  },
  subtitle: {
    ...typography.subtitle,
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
  },
  closeIconBtn: {
    padding: spacing.xs,
  },
  scrollView: {
    flexGrow: 1,
    flexShrink: 1,
  },
  scrollContent: {
    paddingVertical: spacing.xs,
    paddingBottom: spacing.md,
  },
  formGroup: {
    marginBottom: spacing.sm,
  },
  fieldLabel: {
    ...typography.subtitleBold,
    color: colors.textPrimary,
    fontSize: 13,
    marginBottom: 4,
  },
  iconHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  selectedIconPreview: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  fieldHint: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingVertical: 2,
  },
  iconChoice: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  iconChoiceSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: "#E0F2FE",
  },
  iconEmoji: {
    fontSize: 22,
  },
  input: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: radii.sm,
    backgroundColor: "#F8FAFC",
    color: colors.textPrimary,
    fontSize: 14,
  },
  derivativesHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.xs,
  },
  fetchingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  fetchingText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: "600",
  },
  derivativesInput: {
    minHeight: 58,
  },
  textArea: {
    minHeight: 70,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  cancelBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  saveBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnDisabled: {
    backgroundColor: "#CBD5E1",
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
