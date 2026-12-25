import type { Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';
import { isSupabaseConfigured, supabase } from '../services/supabase';

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  error: string | null;
  initialized: boolean;
  initAuth: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (email: string, password: string, username: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  loading: false,
  error: null,
  initialized: false,

  initAuth: async () => {
    if (!isSupabaseConfigured || !supabase) {
      set({ initialized: true, loading: false });
      return;
    }

    set({ loading: true });
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      set({ error: error.message, loading: false, initialized: true });
      return;
    }

    set({
      session: data.session,
      user: data.session?.user ?? null,
      loading: false,
      initialized: true,
    });

    supabase.auth.onAuthStateChange((_event, nextSession) => {
      set({
        session: nextSession,
        user: nextSession?.user ?? null,
      });
    });
  },

  signIn: async (email, password) => {
    if (!supabase) {
      set({ error: 'Supabase authentication is not configured in this environment.' });
      return false;
    }
    set({ loading: true, error: null });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      set({ loading: false, error: error.message });
      return false;
    }
    set({ session: data.session, user: data.user, loading: false });
    return true;
  },

  signUp: async (email, password, username) => {
    if (!supabase) {
      set({ error: 'Supabase authentication is not configured in this environment.' });
      return false;
    }
    set({ loading: true, error: null });
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
      },
    });
    if (error) {
      set({ loading: false, error: error.message });
      return false;
    }
    set({ session: data.session, user: data.user, loading: false });
    return true;
  },

  signOut: async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    set({ session: null, user: null, error: null });
  },

  clearError: () => set({ error: null }),
}));
