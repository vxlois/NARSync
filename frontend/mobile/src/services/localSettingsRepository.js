import { STORAGE_KEYS } from '../config/localMode'
import { readJson, removeKey, writeJson } from './localStorage'

export async function loadSettings() {
  const stored = await readJson(STORAGE_KEYS.settings, null)
  return stored && typeof stored === 'object' ? stored : null
}

export async function saveSettings(settings) {
  await writeJson(STORAGE_KEYS.settings, settings)
}

export async function clearSettings() {
  await removeKey(STORAGE_KEYS.settings)
}

export const localSettingsRepository = {
  load: loadSettings,
  save: saveSettings,
  clear: clearSettings,
}
