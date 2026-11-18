import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import { ScannerScreen } from '@/src/screens/ScannerScreen';
import { ResultScreen } from '@/src/screens/ResultScreen';
import { useProfiles } from '@/src/hooks/useProfiles';
import { analyzeAllergens } from '@/src/hooks/useAllergenMatch';
import { useScanHistory } from '@/src/hooks/useScanHistory';
import { AllergenAnalysisResult } from '@/src/types/allergen';

export default function ScannerRouteScreen() {
  const router = useRouter();
  const { account, activeProfile, activeAllergens } = useProfiles();
  const { addRecord } = useScanHistory();
  const [currentResult, setCurrentResult] = useState<AllergenAnalysisResult | null>(null);

  const handleScanComplete = (text: string, source: 'CAMERA_OCR' | 'MANUAL_INPUT') => {
    const result: AllergenAnalysisResult = {
      ...analyzeAllergens(text, activeAllergens, activeProfile?.customAllergens ?? []),
      sourceType: source,
    };
    setCurrentResult(result);

    void addRecord({
      id: `scan-${Date.now()}`,
      profileId: activeProfile?.id || 'default-profile',
      profileName: activeProfile?.name || (account.name || 'Guest'),
      productName: text.slice(0, 32).replace(/^ingredients?:?/i, '').trim() || 'Scanned Label',
      timestamp: Date.now(),
      result,
    });
  };

  if (currentResult) {
    return (
      <View style={styles.container}>
        <ResultScreen
          result={currentResult}
          profileName={activeProfile?.name || (account.name || 'Guest')}
          onGoBack={() => router.back()}
          onScanAnother={() => setCurrentResult(null)}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScannerScreen
        onClose={() => router.back()}
        onScanComplete={handleScanComplete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
});
