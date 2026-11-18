import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import { DashboardScreen } from '@/src/screens/DashboardScreen';
import { useProfiles } from '@/src/hooks/useProfiles';
import { useScanHistory } from '@/src/hooks/useScanHistory';
import { useAuth } from '@/src/hooks/useAuth';

export default function HomeTabScreen() {
  const router = useRouter();
  const { account, activeProfile } = useProfiles();
  const { user } = useAuth();
  const { history } = useScanHistory();

  // Resolve user's actual name without generic "Guest" placeholder
  const displayName =
    account.name?.trim() ||
    activeProfile?.name?.trim() ||
    user?.displayName?.trim() ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'Almer';

  return (
    <View style={styles.container}>
      <DashboardScreen
        accountName={displayName}
        history={history}
        onStartScan={() => router.push('/scanner')}
        onOpenProfile={() => router.navigate('/profile')}
        onOpenHistory={() => router.navigate('/explore')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
