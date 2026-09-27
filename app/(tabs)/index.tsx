import React, { useState } from 'react';
import { View, Modal, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ScannerScreen } from '@/src/screens/ScannerScreen';
import { DashboardScreen } from '@/src/screens/DashboardScreen';
import { ResultScreen } from '@/src/screens/ResultScreen';
import { useProfiles } from '@/src/hooks/useProfiles';
import { useAllergenMatch } from '@/src/hooks/useAllergenMatch';
import { useScanHistory } from '@/src/hooks/useScanHistory';

export default function ScannerTabScreen() {
  const router = useRouter();
  const { account, activeProfile, activeAllergens } = useProfiles();
  const { addRecord, history } = useScanHistory();

  const [currentExtractedText, setCurrentExtractedText] = useState<string>('');
  const [isResultOpen, setIsResultOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [sourceType, setSourceType] = useState<'CAMERA_OCR' | 'MANUAL_INPUT'>('CAMERA_OCR');

  // Run the matching engine.
  const analysisResult = useAllergenMatch(currentExtractedText, activeAllergens, activeProfile?.customAllergens || []);

  const handleScanComplete = (text: string, source: 'CAMERA_OCR' | 'MANUAL_INPUT') => {
    setCurrentExtractedText(text);
    setSourceType(source);
    setIsScannerOpen(false);
    setIsResultOpen(true);

    // Automatically record the scan in history.
    // Deferred slightly so analysisResult is computed
    setTimeout(() => {
      addRecord({
        id: `scan-${Date.now()}`,
        profileId: activeProfile?.id || 'default-profile',
        profileName: activeProfile?.name || (account.name || 'Guest'),
        productName: text.slice(0, 32).replace(/^ingredients:?/i, '').trim() || 'Scanned Label',
        timestamp: Date.now(),
        result: {
          ...analysisResult,
          rawText: text,
          sourceType: source,
        },
      });
    }, 100);
  };

  return (
    <View style={styles.container}>
      <DashboardScreen
        accountName={account.name || 'Guest'}
        history={history}
        onStartScan={() => setIsScannerOpen(true)}
        onOpenProfile={() => router.navigate('/profile')}
        onOpenHistory={() => router.navigate('/explore')}
      />

      <Modal
        visible={isScannerOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setIsScannerOpen(false)}
      >
        <ScannerScreen onClose={() => setIsScannerOpen(false)} onScanComplete={handleScanComplete} />
      </Modal>

      <Modal
        visible={isResultOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setIsResultOpen(false)}
      >
        <ResultScreen
          result={{ ...analysisResult, sourceType }}
          profileName={activeProfile?.name || (account.name || 'Guest')}
          onGoBack={() => setIsResultOpen(false)}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
