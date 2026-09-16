/**
 * User and sub-profile types.
 */

export interface SubProfile {
  id: string;
  name: string;
  avatar: string;
  relationship: 'Self' | 'Child' | 'Partner' | 'Friend' | 'Other';
  allergens: string[]; // List of allergen IDs (e.g. ['peanut', 'gluten', 'dairy'])
  notes?: string;
  createdAt: number;
}

export interface UserProfile {
  id: string;
  email?: string;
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
