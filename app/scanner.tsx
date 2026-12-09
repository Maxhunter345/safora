import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import { ScannerScreen } from '@/src/screens/ScannerScreen';
import { ResultScreen } from '@/src/screens/ResultScreen';
import { useProfiles } from '@/src/hooks/useProfiles';
import { analyzeAllergensForProfiles } from '@/src/hooks/useAllergenMatch';
import { useScanHistory } from '@/src/hooks/useScanHistory';
import { IngredientSections } from '@/src/services/ingredientText';
import { AllergenAnalysisResult } from '@/src/types/allergen';

export default function ScannerRouteScreen() {
  const router = useRouter();
  const { account, activeProfile, enabledProfiles } = useProfiles();
  const { addRecord } = useScanHistory();
  const [currentResult, setCurrentResult] = useState<AllergenAnalysisResult | null>(null);
  const [scannedProductName, setScannedProductName] = useState<string>('');

  const activeNames =
    enabledProfiles.length > 0
      ? enabledProfiles.map((p) => p.name).join(', ')
      : (activeProfile?.name || account.name || 'Semua Profil Nonaktif');

  // Kumpulkan kata alergen kustom dari profil aktif untuk kamus koreksi OCR.
  const customAllergenWords = enabledProfiles.flatMap((profile) =>
    (profile.customAllergens || [])
      .filter((ca) => ca.enabled !== false)
      .flatMap((ca) => [ca.name, ...(ca.derivatives || [])])
  );

  // Analisis teks hasil scan terhadap profil aktif lalu simpan ke riwayat.
  const handleScanComplete = async (
    text: string,
    source: 'CAMERA_OCR' | 'MANUAL_INPUT',
    sections?: IngredientSections
  ) => {
    const result: AllergenAnalysisResult = {
      ...analyzeAllergensForProfiles(text, enabledProfiles, sections),
      sourceType: source,
    };

    const firstLine = (sections?.ingredientsText || text).split('\n')[0] || '';
    const cleanName = firstLine
      .replace(/^(?:komposisi|ingredients?|daftar\s+bahan|bahan[-\s]*bahan)\s*[:：\-\.]?\s*/i, '')
      .replace(/^[•\-\*~|:\.\s]+/, '')
      .trim();
    const productName = cleanName.length > 0 ? cleanName.slice(0, 36) : 'Produk Pemindaian';

    setScannedProductName(productName);
    setCurrentResult(result);

    try {
      await addRecord({
        id: `scan-${Date.now()}`,
        profileId: activeProfile?.id || 'default-profile',
        profileName: activeNames,
        productName,
        timestamp: Date.now(),
        result,
      });
    } catch (e) {
      console.warn('[Scanner] Failed to save history record', e);
    }
  };

  if (currentResult) {
    return (
      <View style={styles.container}>
        <ResultScreen
          result={currentResult}
          profileName={activeNames}
          productName={scannedProductName}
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
        customAllergenWords={customAllergenWords}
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
