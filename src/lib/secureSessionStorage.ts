/**
 * Magazyn sesji Supabase w zaszyfrowanym magazynie platformy (SF-04).
 *
 * Wcześniej access/refresh token leżały w AsyncStorage — niezaszyfrowanym pliku,
 * czytelnym z kopii zapasowej lub na urządzeniu z rootem. Teraz trafiają do
 * Keychain (iOS) / Keystore (Android) przez expo-secure-store.
 *
 * SecureStore ma limit rozmiaru pojedynczej wartości (~2 KB), a sesja Supabase
 * bywa większa, więc wartość jest dzielona na fragmenty. Sesja zapisana wcześniej
 * w AsyncStorage jest przy pierwszym odczycie przenoszona i usuwana ze starego miejsca.
 */

export interface SecureBackend {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

export interface LegacyBackend {
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<void>;
}

export interface SupabaseStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export const CHUNK_SIZE = 1800;

const countKey = (key: string) => `${key}.chunks`;
const chunkKey = (key: string, index: number) => `${key}.chunk.${index}`;

/**
 * Dzieli wartość na fragmenty po CHUNK_SIZE jednostek UTF-16, ale nigdy w środku
 * pary surogatów (np. emoji w user_metadata). Natywny SecureStore koduje każdy
 * fragment osobno do UTF-8, więc samotny surogat zamieniłby się w U+FFFD i po
 * złożeniu sesja byłaby uszkodzona.
 */
export function splitChunks(value: string): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < value.length) {
    let end = Math.min(start + CHUNK_SIZE, value.length);
    const last = value.charCodeAt(end - 1);
    if (end < value.length && last >= 0xd800 && last <= 0xdbff) end -= 1;
    chunks.push(value.slice(start, end));
    start = end;
  }
  return chunks;
}

export function createSecureSessionStorage(secure: SecureBackend, legacy?: LegacyBackend): SupabaseStorage {
  async function readSecure(key: string): Promise<string | null> {
    const rawCount = await secure.getItemAsync(countKey(key));
    if (rawCount === null) return null;
    const count = Number.parseInt(rawCount, 10);
    if (!Number.isInteger(count) || count < 0) return null;
    const parts: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const part = await secure.getItemAsync(chunkKey(key, i));
      if (part === null) return null; // niekompletny zapis — traktujemy jak brak sesji
      parts.push(part);
    }
    return parts.join('');
  }

  async function removeSecure(key: string): Promise<void> {
    const rawCount = await secure.getItemAsync(countKey(key));
    const count = rawCount === null ? 0 : Number.parseInt(rawCount, 10) || 0;
    await secure.deleteItemAsync(countKey(key));
    for (let i = 0; i < count; i += 1) {
      await secure.deleteItemAsync(chunkKey(key, i));
    }
  }

  async function writeSecure(key: string, value: string): Promise<void> {
    await removeSecure(key);
    const chunks = splitChunks(value);
    for (let i = 0; i < chunks.length; i += 1) {
      await secure.setItemAsync(chunkKey(key, i), chunks[i]);
    }
    // Licznik zapisywany na końcu: przerwany zapis nie zostawi połowy sesji jako ważnej.
    await secure.setItemAsync(countKey(key), String(chunks.length));
  }

  return {
    async getItem(key) {
      const stored = await readSecure(key);
      if (stored !== null || !legacy) return stored;
      const old = await legacy.getItem(key);
      if (old !== null) {
        await writeSecure(key, old);
        await legacy.removeItem(key);
      }
      return old;
    },
    setItem: writeSecure,
    async removeItem(key) {
      await removeSecure(key);
      if (legacy) await legacy.removeItem(key);
    },
  };
}
