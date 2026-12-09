import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Layanan umpan balik getar (haptik) untuk status bahaya, peringatan, aman, dan interaksi tombol.
class HapticService {
  /**
   * Strong tactile warning when critical allergens are detected.
   */
  async danger(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch {
      // Gracefully ignore on unsupported devices
    }
  }

  /**
   * Moderate tactile notification for cautionary/warning allergens.
   */
  async warning(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch {
      // Gracefully ignore on unsupported devices
    }
  }

  /**
   * Positive tactile confirmation when product is confirmed 100% safe.
   */
  async success(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Gracefully ignore on unsupported devices
    }
  }

  /**
   * Light tactile tap when toggling buttons, filters, or tabs.
   */
  async selection(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Haptics.selectionAsync();
    } catch {
      // Gracefully ignore on unsupported devices
    }
  }

  /**
   * Medium impact sensation when snapping photo or triggering scan analysis.
   */
  async impact(style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Haptics.impactAsync(style);
    } catch {
      // Gracefully ignore on unsupported devices
    }
  }
}

export const hapticService = new HapticService();
