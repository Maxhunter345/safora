import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from 'expo-router';

import { radii, spacing, typography } from '../constants/theme';
import { useLanguage } from '../i18n/LanguageContext';
import { ManualInputModal } from '../components/scanner/ManualInputModal';
import { recognizeTextFromImage } from '../services/ocrService';
import { hapticService } from '../services/hapticService';

export interface ScannerScreenProps {
  onScanComplete: (extractedText: string, sourceType: 'CAMERA_OCR' | 'MANUAL_INPUT') => void;
  onClose?: () => void;
}

export const ScannerScreen: React.FC<ScannerScreenProps> = ({ onScanComplete, onClose }) => {
  const { width } = useWindowDimensions();
  const { t } = useLanguage();
  const isFocused = useIsFocused();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);

  useEffect(() => {
    if (!permission) {
      void requestPermission();
    } else if (!permission.granted && permission.canAskAgain) {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  const cameraAvailable = Platform.OS !== 'web' && !!permission?.granted && !cameraError && isFocused;

  const handleCaptureOCR = async () => {
    if (!cameraReady || !cameraRef.current || isProcessingOCR) return;
    hapticService.impact();
    setIsProcessingOCR(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.9 });
      if (!photo?.uri) throw new Error(t('scanner.captureFailed'));
      const result = await recognizeTextFromImage(photo.uri);
      if (!result.rawText) {
        Alert.alert(t('scanner.ocrErrorTitle'), t('scanner.noText'));
        return;
      }

      // Check for blurry or very sparse text recognition
      const words = result.rawText.split(/\s+/).filter((w) => w.length > 1);
      if (words.length < 3) {
        Alert.alert(
          t('scanner.blurryTitle'),
          t('scanner.blurryMessage'),
          [
            { text: t('scanner.retake'), style: 'cancel' },
            { text: t('scanner.analyzeAll'), onPress: () => onScanComplete(result.rawText, 'CAMERA_OCR') },
          ]
        );
        return;
      }

      if (!result.hasIngredientHeading) {
        Alert.alert(
          t('scanner.headingMissingTitle'),
          t('scanner.headingMissing'),
          [
            { text: t('scanner.retake'), style: 'cancel' },
            { text: t('scanner.analyzeAll'), onPress: () => onScanComplete(result.rawText, 'CAMERA_OCR') },
          ]
        );
        return;
      }
      onScanComplete(result.rawText, 'CAMERA_OCR');
    } catch (error) {
      console.warn('[Scanner] OCR failed', error);
      Alert.alert(
        t('scanner.ocrErrorTitle'),
        error instanceof Error && error.message === 'ML_KIT_NATIVE_MODULE_MISSING'
          ? t('scanner.nativeBuildRequired')
          : error instanceof Error ? error.message : t('scanner.ocrFailed')
      );
    } finally {
      setIsProcessingOCR(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      {cameraAvailable && (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torchOn}
          onCameraReady={() => setCameraReady(true)}
          onMountError={(error) => {
            setCameraReady(false);
            setCameraError(error.message);
          }}
        />
      )}

      <View style={styles.topControls}>
        <TouchableOpacity style={styles.roundControl} onPress={onClose} accessibilityLabel={t('common.back')}>
          <Feather name="x" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.roundControl, torchOn && styles.roundControlActive]}
          onPress={() => setTorchOn((value) => !value)}
          disabled={!cameraAvailable || !cameraReady}
          accessibilityLabel={t('scanner.torch')}
        >
          <Feather name="zap" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.focusArea}>
        {cameraAvailable ? (
          <>
            <View style={[styles.reticle, { width: Math.min(width - 88, 280) }]}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
              <View style={styles.centerLine} />
            </View>
            <Text style={styles.promptTitle}>{t('scanner.title')}</Text>
            <Text style={styles.promptSubtitle}>{t('scanner.subtitle')}</Text>
          </>
        ) : (
          <View style={styles.permissionCard}>
            <Feather name="camera-off" size={34} color="#FFFFFF" />
            <Text style={styles.promptTitle}>
              {cameraError || Platform.OS === 'web'
                ? t('scanner.cameraUnavailable')
                : permission && !permission.granted
                ? t('scanner.cameraPermissionDenied')
                : t('scanner.cameraPermission')}
            </Text>
            {Platform.OS !== 'web' && !cameraError && (
              <View style={styles.permissionActions}>
                {permission?.canAskAgain && (
                  <TouchableOpacity
                    style={styles.permissionButton}
                    onPress={() => void requestPermission()}
                    accessibilityRole="button"
                    accessibilityLabel={t('scanner.grantPermission')}
                  >
                    <Text style={styles.permissionButtonText}>{t('scanner.grantPermission')}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.permissionButton, styles.settingsButton]}
                  onPress={() => void Linking.openSettings()}
                  accessibilityRole="button"
                  accessibilityLabel={t('scanner.openSettings')}
                >
                  <Feather name="settings" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={[styles.permissionButtonText, styles.settingsButtonText]}>
                    {t('scanner.openSettings')}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </View>

      <View style={styles.bottomPanel}>
        <TouchableOpacity style={styles.manualButton} onPress={() => setIsManualModalOpen(true)}>
          <Feather name="edit-3" size={22} color="#FFFFFF" />
          <Text style={styles.manualLabel}>{t('scanner.manualInput')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.captureButton, (!cameraReady || isProcessingOCR) && styles.captureDisabled]}
          onPress={handleCaptureOCR}
          disabled={!cameraAvailable || !cameraReady || isProcessingOCR}
          accessibilityLabel={t('scanner.scanNow')}
        >
          {isProcessingOCR
            ? <ActivityIndicator size="large" color="#111827" />
            : <View style={styles.captureInner} />}
        </TouchableOpacity>
        <View style={styles.manualButton}>
          <Feather name={cameraReady ? 'check-circle' : 'clock'} size={22} color="#CBD5E1" />
          <Text style={styles.manualLabel}>
            {isProcessingOCR ? t('scanner.processing') : cameraReady ? t('scanner.ready') : ''}
          </Text>
        </View>
      </View>

      <ManualInputModal
        visible={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onSubmitText={(text) => onScanComplete(text, 'MANUAL_INPUT')}
      />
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
  promptTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', marginTop: spacing.md },
  promptSubtitle: { ...typography.subtitle, color: '#CBD5E1', marginTop: 4, textAlign: 'center' },
  permissionCard: { alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg },
  permissionActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm, flexWrap: 'wrap', justifyContent: 'center' },
  permissionButton: { backgroundColor: '#FFFFFF', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radii.md },
  permissionButtonText: { color: '#111827', fontWeight: '700' },
  settingsButton: { backgroundColor: '#334155', borderWidth: 1, borderColor: '#475569', flexDirection: 'row', alignItems: 'center' },
  settingsButtonText: { color: '#FFFFFF' },
  bottomPanel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl },
  manualButton: { width: 88, alignItems: 'center', gap: 5 },
  manualLabel: { fontSize: 12, color: '#E2E8F0', fontWeight: '600', textAlign: 'center' },
  captureButton: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#E2E8F0' },
  captureDisabled: { opacity: 0.5 },
  captureInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#111827' },
});
