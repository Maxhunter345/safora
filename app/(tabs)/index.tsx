import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import { DashboardScreen } from '@/src/screens/DashboardScreen';
import { useProfiles } from '@/src/hooks/useProfiles';
import { useScanHistory } from '@/src/hooks/useScanHistory';
import { useAuth } from '@/src/hooks/useAuth';

export default function HomeTabScreen() {
  const router = useRouter();
  const { account, subProfiles } = useProfiles();
  const { user } = useAuth();
  const { history } = useScanHistory();

  const selfProfile =
    subProfiles.find((p) => p.relationship === 'Self' || p.id === 'sub-self') ??
    subProfiles[0];
  const selfProfileName = selfProfile?.name?.replace(/\s*\(Self\)$/i, '').trim();

  // Resolve account/primary user name without picking an unrelated or disabled family profile
  const displayName =
    account.name?.trim() ||
    user?.displayName?.trim() ||
    selfProfileName ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'Pengguna';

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
