import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import type { KeyValueStorage } from '@ktr/app-core';

const isSecret = (key: string) => key.startsWith('ktr.tokens');
// SecureStore n'accepte que [A-Za-z0-9._-]
const secureKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

/** Jetons → Keychain/Keystore (SecureStore) ; panier invité → AsyncStorage. */
export const storage: KeyValueStorage = {
  getItem: (k) => (isSecret(k) ? SecureStore.getItemAsync(secureKey(k)) : AsyncStorage.getItem(k)),
  setItem: (k, v) => (isSecret(k) ? SecureStore.setItemAsync(secureKey(k), v) : AsyncStorage.setItem(k, v)),
  removeItem: (k) => (isSecret(k) ? SecureStore.deleteItemAsync(secureKey(k)) : AsyncStorage.removeItem(k)),
};
