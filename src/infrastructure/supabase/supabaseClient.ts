import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { AuthError } from '@/domain/errors';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured =
  supabaseUrl.length > 0 &&
  supabaseAnonKey.length > 0 &&
  !supabaseUrl.includes('your-project-ref');

const fallbackUrl = 'https://placeholder.supabase.co';
const fallbackKey = 'placeholder-anon-key';

const safeStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return null;
    }
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return;
    }
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return;
    }
    await AsyncStorage.removeItem(key);
  },
};

export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured ? supabaseUrl : fallbackUrl,
  isSupabaseConfigured ? supabaseAnonKey : fallbackKey,
  {
    auth: {
      storage: safeStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);

/**
 * Crea un cliente aislado sin persistencia ni suscripción a la sesión principal.
 * Permite registrar cuentas de vendedor desde el perfil de un vendedor activo
 * sin sobrescribir ni cerrar su sesión actual.
 */
export function createEphemeralSupabaseClient(): SupabaseClient {
  assertSupabaseConfigured();

  const memoryStore = new Map<string, string>();
  const memoryStorage = {
    getItem: async (key: string): Promise<string | null> =>
      memoryStore.get(key) ?? null,
    setItem: async (key: string, value: string): Promise<void> => {
      memoryStore.set(key, value);
    },
    removeItem: async (key: string): Promise<void> => {
      memoryStore.delete(key);
    },
  };

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: memoryStorage,
      storageKey: `ephemeral-vendor-signup-${Date.now()}`,
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

export function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new AuthError(
      'Supabase no está configurado. Define EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en tu archivo .env.',
      'PROVIDER_NOT_CONFIGURED'
    );
  }
}
