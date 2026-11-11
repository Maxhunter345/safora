import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const BIOMETRIC_STORAGE_KEY = '@safora_biometric_lock_enabled';

export interface BiometricCapability {
  hasHardware: boolean;
  isEnrolled: boolean;
  supportedTypes: LocalAuthentication.AuthenticationType[];
  typeName: string;
}

class BiometricService {
  /**
   * Check if the device hardware supports biometrics and has enrolled records.
   */
  async getCapabilities(): Promise<BiometricCapability> {
    if (Platform.OS === 'web') {
      return {
        hasHardware: false,
        isEnrolled: false,
        supportedTypes: [],
        typeName: 'None',
      };
    }

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

      let typeName = 'Biometrics';
      if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        typeName = Platform.OS === 'ios' ? 'Face ID' : 'Face Unlock';
      } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        typeName = 'Fingerprint / Sidik Jari';
      }

      return {
        hasHardware,
        isEnrolled,
        supportedTypes,
        typeName,
      };
    } catch (e) {
      console.warn('[BiometricService] Failed to check capabilities', e);
      return {
        hasHardware: false,
        isEnrolled: false,
        supportedTypes: [],
        typeName: 'Unavailable',
      };
    }
  }

  /**
   * Check whether user enabled biometric lock in settings.
   */
  async isLockEnabled(): Promise<boolean> {
    try {
      const val = await AsyncStorage.getItem(BIOMETRIC_STORAGE_KEY);
      return val === 'true';
    } catch {
      return false;
    }
  }

  /**
   * Update biometric lock setting in persistent storage.
   */
  async setLockEnabled(enabled: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(BIOMETRIC_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch (e) {
      console.warn('[BiometricService] Failed to save lock state', e);
    }
  }

  /**
   * Prompt the user for biometric or device PIN/passcode authentication.
   */
  async authenticate(promptMessage: string = 'Scan your fingerprint or face to authenticate'): Promise<boolean> {
    if (Platform.OS === 'web') {
      return true; // Bypass on web
    }

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        return false;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        cancelLabel: 'Batal',
        fallbackLabel: 'Gunakan PIN / Pola',
        disableDeviceFallback: false,
      });

      return result.success;
    } catch (e) {
      console.warn('[BiometricService] Authentication failed', e);
      return false;
    }
  }
}

export const biometricService = new BiometricService();
