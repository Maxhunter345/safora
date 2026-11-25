import React, { useState } from 'react';
import { View, Modal, StyleSheet } from 'react-native';
import { HistoryScreen } from '@/src/screens/HistoryScreen';
import { ResultScreen } from '@/src/screens/ResultScreen';
import { ScanHistoryRecord } from '@/src/types/history';

export default function HistoryTabScreen() {
  const [selectedRecord, setSelectedRecord] = useState<ScanHistoryRecord | null>(null);

  return (
    <View style={styles.container}>
      <HistoryScreen onSelectRecord={(record) => setSelectedRecord(record)} />

      {/* Detail Modal for Selected History Item */}
      {selectedRecord && (
        <Modal visible={!!selectedRecord} animationType="slide" presentationStyle="pageSheet">
          <ResultScreen
            result={selectedRecord.result}
            profileName={selectedRecord.profileName}
            productName={selectedRecord.productName}
            onGoBack={() => setSelectedRecord(null)}
          />
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
