import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  LayoutChangeEvent,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radii, spacing } from '../constants/theme';
import { useLanguage } from '../i18n/LanguageContext';
import { ManualInputModal } from '../components/scanner/ManualInputModal';
import { recognizeTextFromImage } from '../services/ocrService';
import { extractIngredientText, IngredientSections } from '../services/ingredientText';
import { correctOcrText } from '../services/symSpellCorrector';
import { calculateReticleCropRect, Rect2D, Size2D } from '../services/reticleCrop';
import { hapticService } from '../services/hapticService';

const MASK_COLOR = 'rgba(15, 23, 42, 0.62)';

export interface ScannerScreenProps {
  onScanComplete: (
    extractedText: string,
    sourceType: 'CAMERA_OCR' | 'MANUAL_INPUT',
    sections?: IngredientSections
  ) => void;
  onClose?: () => void;
  customAllergenWords?: string[];
}

export const ScannerScreen: React.FC<ScannerScreenProps> = ({
  onScanComplete,
  onClose,
  customAllergenWords,
}) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const isFocused = useIsFocused();
  const cameraRef = useRef<CameraView>(null);
  const previewSizeRef = useRef<Size2D | null>(null);
  const focusAreaOriginRef = useRef<{ x: number; y: number } | null>(null);
  const reticleLayoutRef = useRef<Rect2D | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);

  const isLandscape = width > height;
  const topInset = Math.max(insets.top, 14);
  const bottomInset = Math.max(insets.bottom, 20);
  const leftInset = Math.max(insets.left, 16);
  const rightInset = Math.max(insets.right, 16);

  const bottomControlsHeight = 112 + bottomInset;
  const sideControlsWidth = 104 + rightInset;
  const topControlsHeight = topInset + 56;

  // Sesuaikan ukuran kotak bidik: lebih tinggi saat portrait, lebih lebar saat landscape.
  const reticleSize: Size2D = isLandscape
    ? (() => {
        const availableWidth = Math.max(220, width - leftInset - 56 - sideControlsWidth - 24);
        const availableHeight = Math.max(150, height - topInset - bottomInset - 24);
        const frameHeight = Math.min(availableHeight, 250);
        const frameWidth = Math.min(availableWidth, Math.max(frameHeight * 2.1, 320));
        return { width: Math.round(frameWidth), height: Math.round(frameHeight) };
      })()
    : (() => {
        const availableWidth = Math.max(200, width - 48);
        const availableHeight = Math.max(220, height - topControlsHeight - bottomControlsHeight - 28);
        const frameWidth = Math.min(availableWidth, 300);
        const frameHeight = Math.min(availableHeight, Math.max(frameWidth * 1.28, 300));
        return { width: Math.round(frameWidth), height: Math.round(frameHeight) };
      })();

  // Catat dimensi pratinjau dan kotak bidik untuk pemetaan koordinat crop.
  const handleContainerLayout = (event: LayoutChangeEvent) => {
    const { width: containerW, height: containerH } = event.nativeEvent.layout;
    previewSizeRef.current = { width: containerW, height: containerH };
  };

  const handleFocusAreaLayout = (event: LayoutChangeEvent) => {
    const { x, y } = event.nativeEvent.layout;
    focusAreaOriginRef.current = { x, y };
  };

  const handleReticleLayout = (event: LayoutChangeEvent) => {
    const { x, y, width: reticleW, height: reticleH } = event.nativeEvent.layout;
    reticleLayoutRef.current = { x, y, width: reticleW, height: reticleH };
  };

  useEffect(() => {
    if (!permission) {
      void requestPermission();
    } else if (!permission.granted && permission.canAskAgain) {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  // Kamera hanya aktif di perangkat mobile saat izin diberikan dan layar sedang fokus.
  const cameraAvailable = Platform.OS !== 'web' && !!permission?.granted && !cameraError && isFocused;

  // Ambil foto, hitung area crop kotak bidik, jalankan OCR, lalu validasi kualitas teks.
  const handleCaptureOCR = async () => {
    if (!cameraReady || !cameraRef.current || isProcessingOCR) return;
    hapticService.impact();
    setIsProcessingOCR(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.9 });
      if (!photo?.uri) throw new Error(t('scanner.captureFailed'));

      let cropRect = null;
      if (
        photo.width > 0 &&
        photo.height > 0 &&
        previewSizeRef.current &&
        focusAreaOriginRef.current &&
        reticleLayoutRef.current
      ) {
        cropRect = calculateReticleCropRect({
          photoSize: { width: photo.width, height: photo.height },
          previewSize: previewSizeRef.current,
          reticleRect: {
            x: focusAreaOriginRef.current.x + reticleLayoutRef.current.x,
            y: focusAreaOriginRef.current.y + reticleLayoutRef.current.y,
            width: reticleLayoutRef.current.width,
            height: reticleLayoutRef.current.height,
          },
          paddingRatio: 0.08,
        });
      }

      const result = await recognizeTextFromImage(photo.uri, {
        cropRect,
        extraDictionaryWords: customAllergenWords,
      });
      const extractedSections: IngredientSections = {
        ingredientsText: result.ingredientsText,
        precautionaryText: result.precautionaryText,
      };

      if (!result.rawText) {
        Alert.alert(t('scanner.ocrErrorTitle'), t('scanner.noText'));
        return;
      }

      // Tolak hasil jika foto terlalu buram atau kata terbaca kurang dari 3.
      const readableWords = result.rawText
        .split(/\s+/)
        .filter((word) => word.replace(/[^a-zA-Z0-9]/g, '').length > 1);
      if (readableWords.length < 3) {
        Alert.alert(
          t('scanner.blurryTitle'),
          t('scanner.blurryMessage'),
          [
            { text: t('scanner.retake'), style: 'cancel' },
            {
              text: t('scanner.analyzeAll'),
              onPress: () => onScanComplete(result.rawText, 'CAMERA_OCR', extractedSections),
            },
          ]
        );
        return;
      }

      // Minta konfirmasi jika judul komposisi/ingredients tidak terdeteksi.
      if (!result.hasIngredientHeading) {
        Alert.alert(
          t('scanner.headingMissingTitle'),
          t('scanner.headingMissing'),
          [
            { text: t('scanner.retake'), style: 'cancel' },
            {
              text: t('scanner.analyzeAll'),
              onPress: () => onScanComplete(result.rawText, 'CAMERA_OCR', extractedSections),
            },
          ]
        );
        return;
      }
      onScanComplete(result.rawText, 'CAMERA_OCR', extractedSections);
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
    <View style={styles.container} onLayout={handleContainerLayout}>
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

      {cameraAvailable ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {!isLandscape && <View style={{ height: topControlsHeight, backgroundColor: MASK_COLOR }} />}
          <View style={styles.maskBand} />
          <View style={styles.maskMiddleRow} onLayout={handleFocusAreaLayout}>
            {isLandscape && <View style={{ width: leftInset + 48, backgroundColor: MASK_COLOR }} />}
            <View style={styles.maskSide} />
            <View
              style={[
                styles.reticle,
                { width: reticleSize.width, height: reticleSize.height },
              ]}
              onLayout={handleReticleLayout}
            >
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
            </View>
            <View style={styles.maskSide} />
            {isLandscape && <View style={{ width: sideControlsWidth, backgroundColor: MASK_COLOR }} />}
          </View>
          <View style={styles.maskBand} />
          {!isLandscape && <View style={{ height: bottomControlsHeight, backgroundColor: MASK_COLOR }} />}
        </View>
      ) : (
        <View style={styles.permissionWrap}>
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
        </View>
      )}

      <View
        style={[
          styles.topControls,
          { paddingTop: topInset + 8, paddingLeft: leftInset },
        ]}
      >
        <TouchableOpacity
          style={styles.roundControl}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
        >
          <Feather name="x" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View
        style={
          isLandscape
            ? [
                styles.sideControlPanel,
                { width: sideControlsWidth, paddingRight: rightInset, paddingVertical: topInset },
              ]
            : [
                styles.bottomPanel,
                { paddingBottom: bottomInset + 10 },
              ]
        }
      >
        {isLandscape ? (
          <>
            <TouchableOpacity
              style={styles.sideActionButton}
              onPress={() => setTorchOn((value) => !value)}
              disabled={!cameraAvailable || !cameraReady}
              accessibilityRole="button"
              accessibilityLabel={t('scanner.torch')}
              accessibilityState={{ selected: torchOn, disabled: !cameraAvailable || !cameraReady }}
            >
              <View style={[styles.actionIconCircle, torchOn && styles.actionIconCircleActive]}>
                <Feather
                  name={torchOn ? 'zap' : 'zap-off'}
                  size={20}
                  color={torchOn ? '#111827' : '#FFFFFF'}
                />
              </View>
              <Text style={styles.actionLabel}>{t('scanner.flash')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.captureButton, (!cameraReady || isProcessingOCR) && styles.captureDisabled]}
              onPress={handleCaptureOCR}
              disabled={!cameraAvailable || !cameraReady || isProcessingOCR}
              accessibilityRole="button"
              accessibilityLabel={t('scanner.scanNow')}
              accessibilityState={{ disabled: !cameraAvailable || !cameraReady || isProcessingOCR }}
            >
              {isProcessingOCR
                ? <ActivityIndicator size="large" color="#111827" />
                : <View style={styles.captureInner} />}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sideActionButton}
              onPress={() => setIsManualModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('scanner.manualInput')}
            >
              <View style={styles.actionIconCircle}>
                <Feather name="edit-3" size={20} color="#FFFFFF" />
              </View>
              <Text style={styles.actionLabel}>{t('scanner.manualShort')}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={styles.sideActionButton}
              onPress={() => setIsManualModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('scanner.manualInput')}
            >
              <View style={styles.actionIconCircle}>
                <Feather name="edit-3" size={20} color="#FFFFFF" />
              </View>
              <Text style={styles.actionLabel}>{t('scanner.manualShort')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.captureButton, (!cameraReady || isProcessingOCR) && styles.captureDisabled]}
              onPress={handleCaptureOCR}
              disabled={!cameraAvailable || !cameraReady || isProcessingOCR}
              accessibilityRole="button"
              accessibilityLabel={t('scanner.scanNow')}
              accessibilityState={{ disabled: !cameraAvailable || !cameraReady || isProcessingOCR }}
            >
              {isProcessingOCR
                ? <ActivityIndicator size="large" color="#111827" />
                : <View style={styles.captureInner} />}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sideActionButton}
              onPress={() => setTorchOn((value) => !value)}
              disabled={!cameraAvailable || !cameraReady}
              accessibilityRole="button"
              accessibilityLabel={t('scanner.torch')}
              accessibilityState={{ selected: torchOn, disabled: !cameraAvailable || !cameraReady }}
            >
              <View style={[styles.actionIconCircle, torchOn && styles.actionIconCircleActive]}>
                <Feather
                  name={torchOn ? 'zap' : 'zap-off'}
                  size={20}
                  color={torchOn ? '#111827' : '#FFFFFF'}
                />
              </View>
              <Text style={styles.actionLabel}>{t('scanner.flash')}</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <ManualInputModal
        visible={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onSubmitText={(text) => {
          const extraction = extractIngredientText(text);
          const correctedIngredients = correctOcrText(
            extraction.ingredientsText,
            customAllergenWords,
          );
          const correctedPrecautionary = correctOcrText(
            extraction.precautionaryText,
            customAllergenWords,
          );
          const combined =
            [correctedIngredients, correctedPrecautionary]
              .filter(Boolean)
              .join(' ')
              .trim() || text.trim();
          onScanComplete(combined, 'MANUAL_INPUT', {
            ingredientsText: correctedIngredients,
            precautionaryText: correctedPrecautionary,
          });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },
  maskBand: { flex: 1, backgroundColor: MASK_COLOR },
  maskMiddleRow: { flexDirection: 'row', alignItems: 'stretch' },
  maskSide: { flex: 1, backgroundColor: MASK_COLOR },
  reticle: {
    position: 'relative',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    backgroundColor: 'transparent',
  },
  corner: { position: 'absolute', width: 28, height: 28, borderColor: '#FFFFFF' },
  topLeft: { left: -1, top: -1, borderLeftWidth: 3.5, borderTopWidth: 3.5, borderTopLeftRadius: 14 },
  topRight: { right: -1, top: -1, borderRightWidth: 3.5, borderTopWidth: 3.5, borderTopRightRadius: 14 },
  bottomLeft: { left: -1, bottom: -1, borderLeftWidth: 3.5, borderBottomWidth: 3.5, borderBottomLeftRadius: 14 },
  bottomRight: { right: -1, bottom: -1, borderRightWidth: 3.5, borderBottomWidth: 3.5, borderBottomRightRadius: 14 },
  topControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  roundControl: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
  },
  permissionWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg },
  promptTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', marginTop: spacing.md },
  permissionCard: { alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg },
  permissionActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm, flexWrap: 'wrap', justifyContent: 'center' },
  permissionButton: { backgroundColor: '#FFFFFF', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radii.md },
  permissionButtonText: { color: '#111827', fontWeight: '700' },
  settingsButton: { backgroundColor: '#334155', borderWidth: 1, borderColor: '#475569', flexDirection: 'row', alignItems: 'center' },
  settingsButtonText: { color: '#FFFFFF' },
  bottomPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
  },
  sideControlPanel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  sideActionButton: { width: 76, alignItems: 'center', gap: 6 },
  actionIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  actionIconCircleActive: {
    backgroundColor: '#F59E0B',
    borderColor: '#FBBF24',
  },
  actionLabel: { fontSize: 12, color: '#E2E8F0', fontWeight: '600', textAlign: 'center' },
  captureButton: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#E2E8F0' },
  captureDisabled: { opacity: 0.5 },
  captureInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#111827' },
});
