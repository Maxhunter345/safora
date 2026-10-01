import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii, shadows, spacing, typography } from '../../constants/theme';
import { Button } from '../common/Button';
import { OCR_TEST_PRESETS } from '../../services/ocrService';
import { useLanguage } from '../../i18n/LanguageContext';

export interface ManualInputModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitText: (text: string) => void;
}

export const ManualInputModal: React.FC<ManualInputModalProps> = ({
  visible,
  onClose,
  onSubmitText,
}) => {
  const { t } = useLanguage();
  const [inputText, setInputText] = useState('');

  const handleAnalyze = () => {
    if (inputText.trim()) {
      onSubmitText(inputText.trim());
      onClose();
    }
  };

  const handleApplyPreset = (text: string) => {
    setInputText(getPresetPreview(text));
  };

  const getPresetPreview = (text: string) =>
    text.replace(/^ingredients\b/i, `${t('result.ingredientsLabel')}`);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.container}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('scanner.manualTitle')}</Text>
            <View style={{ width: 36 }} />
          </View>

          <ScrollView style={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <Text style={styles.instruction}>
              {t('scanner.manualInstruction')}
            </Text>

            {/* Multiline Input Area */}
            <TextInput
              style={styles.textInput}
              placeholder="e.g. INGREDIENTS: Wheat flour, sugar, roasted peanuts, whey, salt..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              value={inputText}
              onChangeText={setInputText}
            />

            {/* Quick Test Presets */}
            <Text style={styles.presetLabel}>{t('scanner.quickPresets')}</Text>
            <View style={styles.presetsList}>
              {OCR_TEST_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset.id}
                  style={styles.presetCard}
                  onPress={() => handleApplyPreset(preset.text)}
                >
                  <Text style={styles.presetTitle}>{preset.title}</Text>
                  <Text style={styles.presetSnippet} numberOfLines={2}>
                    {getPresetPreview(preset.text)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* Action Footer */}
          <View style={styles.footer}>
            <Button
              title={t('scanner.analyzeIngredients')}
              onPress={handleAnalyze}
              disabled={!inputText.trim()}
              size="lg"
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  headerTitle: {
    ...typography.h3,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  instruction: {
    ...typography.body,
    marginBottom: spacing.md,
  },
  textInput: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1.5,
    borderRadius: radii.lg,
    padding: spacing.md,
    fontSize: 14,
    color: colors.textPrimary,
    minHeight: 130,
    marginBottom: spacing.lg,
  },
  presetLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
  },
  presetsList: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  presetCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  presetTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  presetSnippet: {
    ...typography.caption,
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
