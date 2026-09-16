import React, { useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { colors, radii, spacing, typography } from '../constants/theme';
import { getAllergenById } from '../constants/allergens';
import { AllergenDefinition } from '../types/allergen';
import { SubProfile } from '../types/profile';
import { useProfiles, AccountDetails } from '../hooks/useProfiles';
import { useAuth } from '../hooks/useAuth';

import { SubProfileSelector } from '../components/profile/SubProfileSelector';
import { ProfileAccountCard } from '../components/profile/ProfileAccountCard';
import { AllergenSwipeRow } from '../components/profile/AllergenSwipeRow';
import { AllergenCatalogGrid } from '../components/profile/AllergenCatalogGrid';
import { ProfileEditorModal } from '../components/profile/ProfileEditorModal';
import { AllergenInfoModal } from '../components/profile/AllergenInfoModal';

export const ProfileScreen: React.FC = () => {
  const {
    account,
    subProfiles,
    activeProfile,
    activeAllergens,
    activeProfileId,
    switchProfile,
    toggleAllergen,
    removeAllergen,
    addAllergen,
    addSubProfile,
    updateAccount,
    updateSubProfile,
  } = useProfiles();
  const { user, isGuest, logout } = useAuth();

  const [customAllergen, setCustomAllergen] = useState('');
  const [editorModalVisible, setEditorModalVisible] = useState(false);
  const [editorMode, setEditorMode] = useState<'account' | 'profile'>('account');
  const [profileDraft, setProfileDraft] = useState<SubProfile | null>(null);
  const [selectedInfoAllergen, setSelectedInfoAllergen] = useState<AllergenDefinition | null>(null);

  const handleAddCustom = () => {
    const trimmed = customAllergen.trim();
    if (!trimmed) return;
    if (!activeProfile) {
      Alert.alert(
        'Belum Ada Profil',
        'Silakan buat profil terlebih dahulu sebelum menambahkan alergen.',
        [
          { text: 'Buat Profil', onPress: handleOpenAddProfile },
          { text: 'Batal', style: 'cancel' },
        ]
      );
      return;
    }
    addAllergen(trimmed);
    setCustomAllergen('');
  };

  const handleToggleCatalogAllergen = (allergenId: string) => {
    if (!activeProfile) {
      Alert.alert(
        'Belum Ada Profil',
        'Silakan buat profil terlebih dahulu sebelum menambahkan alergen.',
        [
          { text: 'Buat Profil', onPress: handleOpenAddProfile },
          { text: 'Batal', style: 'cancel' },
        ]
      );
      return;
    }
    toggleAllergen(allergenId);
  };

  const handleOpenAccountEditor = () => {
    setEditorMode('account');
    setProfileDraft(null);
    setEditorModalVisible(true);
  };

  const handleOpenProfileEditor = (profile: SubProfile) => {
    setEditorMode('profile');
    setProfileDraft(profile);
    setEditorModalVisible(true);
  };

  const handleOpenAddProfile = () => {
    setEditorMode('profile');
    setProfileDraft({
      id: '',
      name: '',
      avatar: 'user',
      relationship: 'Child',
      allergens: [],
      createdAt: Date.now(),
    });
    setEditorModalVisible(true);
  };

  const handleSaveProfile = (draft: SubProfile) => {
    if (!draft.name.trim()) return;
    if (!draft.id) {
      addSubProfile(draft.name, draft.relationship);
    } else {
      updateSubProfile(draft.id, draft.name, draft.relationship);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Apakah Anda yakin ingin keluar dari akun?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: () => logout(),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Profile & Settings</Text>
          <Text style={styles.pageSubtitle}>
            Atur profil anggota keluarga dan daftar alergen yang ingin dihindari.
          </Text>
        </View>

        {/* 1. Modular Account Card */}
        <ProfileAccountCard
          account={account}
          isGuest={isGuest}
          userEmail={user?.email}
          onEditPress={handleOpenAccountEditor}
          onLogoutPress={handleLogout}
        />

        <View style={styles.divider} />

        {/* 2. Sub-Profiles Family Selector */}
        <SubProfileSelector
          profiles={subProfiles}
          activeProfileId={activeProfileId}
          onSelectProfile={switchProfile}
          onAddProfilePress={handleOpenAddProfile}
          onEditProfilePress={handleOpenProfileEditor}
        />

        {/* 3. Section Allergen */}
        <View style={styles.allergenSection}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                Allergen{activeProfile ? ` (${activeProfile.name})` : ''}
              </Text>
              <Text style={styles.sectionSubtitle}>
                Geser daftar alergen ke kiri untuk menghapusnya dari profil ini.
              </Text>
            </View>
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>{activeAllergens.length} Aktif</Text>
            </View>
          </View>

          {/* Custom Allergen Input Box */}
          <Text style={styles.inputLabel}>Tambah Alergen Kustom / Langka</Text>
          <View style={styles.customInputRow}>
            <TextInput
              style={styles.customInput}
              placeholder="Contoh: mustard, stroberi..."
              placeholderTextColor={colors.textMuted}
              value={customAllergen}
              onChangeText={setCustomAllergen}
              onSubmitEditing={handleAddCustom}
              returnKeyType="done"
            />
            <TouchableOpacity
              style={[styles.addButton, !customAllergen.trim() && styles.addButtonDisabled]}
              onPress={handleAddCustom}
              disabled={!customAllergen.trim()}
            >
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>

          {/* Active Saved Allergens List */}
          <View style={styles.savedSection}>
            <Text style={styles.subHeaderLabel}>Alergen Terdaftar:</Text>

            {!activeProfile ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Belum ada profil alergen. Buat profil untuk mulai menambahkan alergen.
                </Text>
                <TouchableOpacity
                  style={styles.createFirstProfileBtn}
                  onPress={handleOpenAddProfile}
                >
                  <Text style={styles.createFirstProfileBtnText}>+ Buat Profil Baru</Text>
                </TouchableOpacity>
              </View>
            ) : activeAllergens.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>Belum ada alergen yang ditambahkan ke profil ini.</Text>
              </View>
            ) : (
              <View style={styles.savedList}>
                {activeAllergens.map((allergenId) => {
                  const def = getAllergenById(allergenId);
                  const name = def?.name || allergenId.charAt(0).toUpperCase() + allergenId.slice(1);
                  return (
                    <AllergenSwipeRow
                      key={allergenId}
                      id={allergenId}
                      name={name}
                      onDelete={removeAllergen}
                    />
                  );
                })}
              </View>
            )}
          </View>

          {/* Catalog Grid */}
          <View style={styles.catalogWrap}>
            <Text style={styles.subHeaderLabel}>Pilih dari Alergen Populer:</Text>
            <AllergenCatalogGrid
              activeAllergens={activeAllergens}
              onToggleAllergen={handleToggleCatalogAllergen}
              onShowInfo={(def) => setSelectedInfoAllergen(def)}
            />
          </View>
        </View>
      </ScrollView>

      {/* Modular Modals */}
      <ProfileEditorModal
        visible={editorModalVisible}
        mode={editorMode}
        account={account}
        profileDraft={profileDraft}
        onSaveAccount={updateAccount}
        onSaveProfile={handleSaveProfile}
        onClose={() => setEditorModalVisible(false)}
      />

      <AllergenInfoModal
        allergen={selectedInfoAllergen}
        onClose={() => setSelectedInfoAllergen(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: 40,
  },
  pageHeader: {
    marginBottom: spacing.md,
  },
  pageTitle: {
    ...typography.titlePage,
  },
  pageSubtitle: {
    ...typography.subtitle,
    marginTop: 3,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.lg,
  },
  allergenSection: {
    marginTop: spacing.xl,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.titleSection,
  },
  sectionSubtitle: {
    ...typography.subtitle,
    marginTop: 2,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  countPillText: {
    ...typography.pillText,
    color: colors.textSecondary,
  },
  inputLabel: {
    ...typography.subtitleBold,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  customInputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  customInput: {
    flex: 1,
    height: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: '#F8FAFC',
    color: colors.textPrimary,
    fontSize: 14,
  },
  addButton: {
    minWidth: 72,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.sm,
    backgroundColor: '#111827',
  },
  addButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  savedSection: {
    marginBottom: spacing.lg,
  },
  subHeaderLabel: {
    ...typography.subtitleBold,
    marginBottom: spacing.xs,
  },
  emptyCard: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: '#F8FAFC',
  },
  emptyText: {
    ...typography.subtitle,
  },
  createFirstProfileBtn: {
    marginTop: spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    alignSelf: 'flex-start',
  },
  createFirstProfileBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  savedList: {
    gap: spacing.sm,
  },
  catalogWrap: {
    marginTop: spacing.md,
  },
});
