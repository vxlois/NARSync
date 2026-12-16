import * as Location from 'expo-location'
import { isValidCoords } from './geo'

const DEFAULT_TIMEOUT_MS = 15000

const ERROR_MESSAGES = {
  denied:
    'Location permission was denied. Allow location access for NARSync in your device settings, then try again.',
  unavailable:
    'Your current location could not be determined. Move to an open area and try again.',
  timeout: 'Getting your location took too long. Please try again.',
  unsupported: 'Location services are not available on this device.',
  invalid: 'The location reading was invalid. Please try again.',
}

function locationError(code, message) {
  const error = new Error(message || ERROR_MESSAGES[code] || ERROR_MESSAGES.unavailable)
  error.code = code
  return error
}

/**
 * Promise wrapper around expo-location that requests a fresh, high-accuracy
 * device reading and normalizes failures into `denied`, `unavailable`,
 * `timeout`, `unsupported`, or `invalid` codes.
 */
export async function getCurrentPosition(options = {}) {
  const { timeout = DEFAULT_TIMEOUT_MS } = options
  let permission
  try {
    permission = await Location.requestForegroundPermissionsAsync()
  } catch {
    throw locationError('unsupported')
  }

  if (!permission?.granted) throw locationError('denied')

  let timeoutId
  try {
    const reading = await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        mayShowUserSettingsDialog: true,
      }),
      new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(locationError('timeout')), timeout)
      }),
    ])

    const coords = {
      lat: reading.coords.latitude,
      lng: reading.coords.longitude,
    }
    if (!isValidCoords(coords)) throw locationError('invalid')

    return {
      coords,
      accuracy: Number.isFinite(reading.coords.accuracy)
        ? reading.coords.accuracy
        : null,
      timestamp: reading.timestamp,
    }
  } catch (error) {
    if (error?.code) throw error
    throw locationError('unavailable')
  } finally {
    clearTimeout(timeoutId)
  }
}

export function locationErrorMessage(error) {
  if (!error) return ''
  return ERROR_MESSAGES[error.code] || error.message || ERROR_MESSAGES.unavailable
}
