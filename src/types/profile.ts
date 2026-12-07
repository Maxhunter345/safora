/**
 * User and sub-profile types.
 */

export interface CustomAllergen {
  id: string;
  name: string;
  derivatives: string[];
  icon?: string;
  description?: string;
  enabled?: boolean;
}

export interface SubProfile {
  id: string;
  name: string;
  avatar: string;
  relationship: 'Self' | 'Child' | 'Partner' | 'Friend' | 'Other';
  allergens: string[]; // List of standard allergen IDs
  customAllergens?: CustomAllergen[]; // User-defined custom allergens
  notes?: string;
  createdAt: number;
  enabled?: boolean; // When true or undefined, profile is active for scanning
}

export type AuthProviderType = 'google' | 'password' | 'guest';

export interface UserProfile {
  id: string;
  email?: string;
  displayName?: string;
  authProvider?: AuthProviderType;
  isGuest: boolean;
  activeSubProfileId: string;
  subProfiles: SubProfile[];
}

export interface AuthState {
  isAuthenticated: boolean;
  isGuest: boolean;
  user: UserProfile | null;
  isLoading: boolean;
}