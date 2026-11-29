import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { createSecureSessionStorage } from './secureSessionStorage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const IS_MOCK_MODE = !supabaseUrl || !supabaseAnonKey;

// The static web export renders every route in Node, where there is no window
// and AsyncStorage's web implementation (window.localStorage) cannot run. That
// render never has a user session, so it gets an in-memory client; the browser
// loads this module again with window defined and uses persistent storage.
const isStaticRender = Platform.OS === 'web' && typeof window === 'undefined';

export const supabase = IS_MOCK_MODE
  ? null
  : createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        // SF-04: Keychain/Keystore na urządzeniach; web nie ma SecureStore.
        storage: isStaticRender
          ? undefined
          : Platform.OS === 'web' ? AsyncStorage : createSecureSessionStorage(SecureStore, AsyncStorage),
        autoRefreshToken: !isStaticRender,
        persistSession: !isStaticRender,
        detectSessionInUrl: false,
      },
    });
