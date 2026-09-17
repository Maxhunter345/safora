import React, { useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

import { colors, radii, spacing, typography } from '../constants/theme';
import { ManualInputModal } from '../components/scanner/ManualInputModal';
import { OCR_TEST_PRESETS, recognizeTextFromImage } from '../services/ocrService';

export interface ScannerScreenProps {
  onScanComplete: (extractedText: string, sourceType: 'CAMERA_OCR' | 'MANUAL_INPUT') => void;
  onClose?: () => void;
}

export const ScannerScreen: React.FC<ScannerScreenProps> = ({ onScanComplete, onClose }) => {
  const { width } = useWindowDimensions();
  const [torchOn, setTorchOn] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);

  const handleCaptureOCR = async (samplePresetText?: string) => {
    setIsProcessingOCR(true);
    try {
      if (samplePresetText) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        onScanComplete(samplePresetText, 'CAMERA_OCR');
      } else {
        const result = await recognizeTextFromImage('dummy_camera_frame_uri');
        onScanComplete(result.rawText, 'CAMERA_OCR');
      }
    } finally {
      setIsProcessingOCR(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <View style={styles.topControls}>
        <TouchableOpacity style={styles.roundControl} onPress={onClose} accessibilityLabel="Tutup scanner">
          <Feather name="x" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.roundControl, torchOn && styles.roundControlActive]} onPress={() => setTorchOn((value) => !value)} accessibilityLabel="Nyalakan lampu">
          <Feather name="zap" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.focusArea}>
        <View style={[styles.reticle, { width: Math.min(width - 88, 280) }]}>
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
          <View style={styles.centerLine} />
        </View>
        <Text style={styles.promptTitle}>Point camera at ingredient label</Text>
        <Text style={styles.promptSubtitle}>Ensure text is clear and well-lit</Text>
      </View>

      <View style={styles.bottomPanel}>
        <TouchableOpacity style={styles.manualButton} onPress={() => setIsManualModalOpen(true)}>
          <Feather name="edit-3" size={22} color="#FFFFFF" />
          <Text style={styles.manualLabel}>Type text</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.captureButton}
          onPress={() => handleCaptureOCR(OCR_TEST_PRESETS[0].text)}
          disabled={isProcessingOCR}
          accessibilityLabel="Ambil gambar ingredient"
        >
          {isProcessingOCR ? <ActivityIndicator size="large" color="#111827" /> : <View style={styles.captureInner} />}
        </TouchableOpacity>
        <View style={styles.manualButton}>
          <Feather name="check-circle" size={22} color="#CBD5E1" />
          <Text style={styles.manualLabel}>Ready</Text>
        </View>
      </View>

      <View style={styles.presetStrip}>
        <Text style={styles.presetLabel}>Quick test presets</Text>
        <View style={styles.presetRow}>
          {OCR_TEST_PRESETS.map((preset) => (
            <TouchableOpacity key={preset.id} style={styles.presetChip} onPress={() => handleCaptureOCR(preset.text)}>
              <Text style={styles.presetText}>{preset.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ManualInputModal visible={isManualModalOpen} onClose={() => setIsManualModalOpen(false)} onSubmitText={(text) => onScanComplete(text, 'MANUAL_INPUT')} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827', paddingBottom: 30 },
  topControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: 56 },
  roundControl: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#293244' },
  roundControlActive: { backgroundColor: '#F59E0B' },
  focusArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg },
  reticle: { aspectRatio: 1.08, position: 'relative', marginBottom: spacing.lg },
  corner: { position: 'absolute', width: 44, height: 44, borderColor: '#FFFFFF' },
  topLeft: { left: 0, top: 0, borderLeftWidth: 3, borderTopWidth: 3, borderTopLeftRadius: 24 },
  topRight: { right: 0, top: 0, borderRightWidth: 3, borderTopWidth: 3, borderTopRightRadius: 24 },
  bottomLeft: { left: 0, bottom: 0, borderLeftWidth: 3, borderBottomWidth: 3, borderBottomLeftRadius: 24 },
  bottomRight: { right: 0, bottom: 0, borderRightWidth: 3, borderBottomWidth: 3, borderBottomRightRadius: 24 },
  centerLine: { position: 'absolute', left: 20, right: 20, top: '50%', height: 2, backgroundColor: '#94A3B8' },
  promptTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  promptSubtitle: { ...typography.subtitle, color: '#CBD5E1', marginTop: 4 },
  bottomPanel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl },
  manualButton: { width: 72, alignItems: 'center', gap: 5 },
  manualLabel: { fontSize: 12, color: '#E2E8F0', fontWeight: '600' },
  captureButton: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#E2E8F0' },
  captureInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#111827' },
  presetStrip: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  presetLabel: { fontSize: 11, color: '#CBD5E1', fontWeight: '700', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 0.5 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  presetChip: { borderWidth: 1, borderColor: '#475569', borderRadius: radii.pill, paddingHorizontal: 12, paddingVertical: 6 },
  presetText: { color: '#E2E8F0', fontSize: 11, fontWeight: '600' },
});
