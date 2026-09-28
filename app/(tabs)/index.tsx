import React, { useState } from 'react';
import { View, Modal, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ScannerScreen } from '@/src/screens/ScannerScreen';
import { DashboardScreen } from '@/src/screens/DashboardScreen';
import { ResultScreen } from '@/src/screens/ResultScreen';
import { useProfiles } from '@/src/hooks/useProfiles';
import { analyzeAllergens } from '@/src/hooks/useAllergenMatch';
import { useScanHistory } from '@/src/hooks/useScanHistory';
import { AllergenAnalysisResult } from '@/src/types/allergen';

export default function ScannerTabScreen() {
  const router = useRouter();
  const { account, activeProfile, activeAllergens } = useProfiles();
  const { addRecord, history } = useScanHistory();

  const [currentResult, setCurrentResult] = useState<AllergenAnalysisResult | null>(null);
  const [isResultOpen, setIsResultOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const handleScanComplete = (text: string, source: 'CAMERA_OCR' | 'MANUAL_INPUT') => {
    const result: AllergenAnalysisResult = {
      ...analyzeAllergens(text, activeAllergens, activeProfile?.customAllergens ?? []),
      sourceType: source,
    };
    setCurrentResult(result);
    setIsScannerOpen(false);
    setIsResultOpen(true);

    void addRecord({
      id: `scan-${Date.now()}`,
      profileId: activeProfile?.id || 'default-profile',
      profileName: activeProfile?.name || (account.name || 'Guest'),
      productName: text.slice(0, 32).replace(/^ingredients?:?/i, '').trim() || 'Scanned Label',
      timestamp: Date.now(),
      result,
    });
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
        visible={isResultOpen && currentResult !== null}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setIsResultOpen(false)}
      >
        {currentResult && (
          <ResultScreen
            result={currentResult}
            profileName={activeProfile?.name || (account.name || 'Guest')}
            onGoBack={() => setIsResultOpen(false)}
          />
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});