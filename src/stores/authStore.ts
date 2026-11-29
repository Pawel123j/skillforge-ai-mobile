import { create } from 'zustand';
import { authService } from '@/services/authService';
import { profileService } from '@/services/profileService';
import { progressService } from '@/services/progressService';
import { Profile, UserProgress } from '@/types';
import { IS_MOCK_MODE } from '@/lib/supabase';
import { MOCK_USER_ID, MOCK_PROFILE, MOCK_PROGRESS } from '@/lib/mockData';
import { useTaskStore } from './taskStore';
import { useProjectStore } from './projectStore';

// Task and project lists belong to one account. Clear them whenever the account
// changes so the next account never sees them, even if its own load fails.
const clearAccountLists = () => {
  useTaskStore.setState({ tasks: [], error: null });
  useProjectStore.setState({ projects: [], error: null });
};

interface AuthState {
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  progress: UserProgress | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  // Actions
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<'signedIn' | 'confirmationRequired'>;
  signOut: () => Promise<void>;
  sessionEnded: () => boolean;
  loadProfile: (userId: string) => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => void;
  updateProgress: (progress: UserProgress) => void;
  clearError: () => void;
}

// True while signOut() runs: Supabase emits SIGNED_OUT inside that call, and
// signOut() itself owns clearing the account and navigating away.
let signingOut = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  userId: null,
  email: null,
  profile: null,
  progress: null,
  isLoading: false,
  isInitialized: false,
  error: null,

  initialize: async () => {
    set({ isLoading: true });
    try {
      if (IS_MOCK_MODE) {
        set({
          userId: MOCK_USER_ID,
          email: 'demo@skillforge.ai',
          profile: MOCK_PROFILE,
          progress: MOCK_PROGRESS,
          isInitialized: true,
          isLoading: false,
        });
        return;
      }

      const session = await authService.getSession();
      if (session) {
        await get().loadProfile(session.userId);
        set({ userId: session.userId, email: session.email });
      }
    } catch {
      // Session not found — user needs to log in
    } finally {
      set({ isInitialized: true, isLoading: false });
    }
  },

  signIn: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authService.signIn({ email, password });
      await get().loadProfile(result.userId);
      clearAccountLists();
      set({ userId: result.userId, email: result.email });
    } catch (err: any) {
      set({ error: err.message ?? 'Login failed' });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  signUp: async (email, password, fullName) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authService.signUp({ email, password, fullName });
      if (result.requiresEmailConfirmation) {
        clearAccountLists();
        set({ userId: null, email: null, profile: null, progress: null });
        // supabase.auth.signUp() keeps a previously stored session when the new
        // account still needs confirmation. Drop it locally so the store and the
        // persisted session agree that nobody is signed in.
        await authService.endLocalSession();
        return 'confirmationRequired';
      }
      // The database trigger creates profile/progress atomically with auth.users.
      // A second INSERT fails with a unique constraint (or RLS without a session).
      await get().loadProfile(result.userId);
      clearAccountLists();
      set({ userId: result.userId, email: result.email });
      return 'signedIn';
    } catch (err: any) {
      set({ error: err.message ?? 'Registration failed' });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    set({ isLoading: true, error: null });
    signingOut = true;
    try {
      await authService.signOut();
      clearAccountLists();
      set({ userId: null, email: null, profile: null, progress: null });
    } catch (err: any) {
      set({ error: err.message ?? 'Logout failed' });
    } finally {
      signingOut = false;
      set({ isLoading: false });
    }
  },

  // Called when Supabase reports that its stored session is gone (for example
  // a rejected refresh token). Returns true when an active account was cleared,
  // i.e. when the caller should send the user back to the login screen.
  sessionEnded: () => {
    if (signingOut || !get().userId) return false;
    clearAccountLists();
    set({ userId: null, email: null, profile: null, progress: null });
    return true;
  },

  loadProfile: async (userId) => {
    const [profile, progress] = await Promise.all([
      profileService.getProfile(userId),
      progressService.getProgress(userId),
    ]);
    set({ profile, progress });
  },

  updateProfile: (updates) => {
    const current = get().profile;
    if (current) set({ profile: { ...current, ...updates } });
  },

  updateProgress: (progress) => set({ progress }),

  clearError: () => set({ error: null }),
}));
