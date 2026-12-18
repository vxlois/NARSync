import AsyncStorage from '@react-native-async-storage/async-storage'

/**
 * Thin, defensive AsyncStorage helpers. AsyncStorage is the local stand-in for
 * future backend tables: attendance records and registration metadata are
 * stored as JSON documents keyed by a versioned name.
 */
export async function readJson(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    // Malformed or unavailable storage should not prevent the app from booting.
    return fallback
  }
}

export async function writeJson(key, value) {
  await AsyncStorage.setItem(key, JSON.stringify(value))
}

export async function removeKey(key) {
  try {
    await AsyncStorage.removeItem(key)
  } catch {
    // Reset is best-effort; the in-memory state is cleared by the caller.
  }
}

export async function removeKeys(keys) {
  await Promise.allSettled(keys.map((key) => AsyncStorage.removeItem(key)))
}
