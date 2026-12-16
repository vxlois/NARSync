import { isValidCoords } from './geo'

export const GEOLOCATION_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 0,
}

const ERROR_MESSAGES = {
  denied:
    'Location permission was denied. Allow location access for this site in your browser settings, then try again.',
  unavailable:
    'Your current location could not be determined. Move to an open area and try again.',
  timeout: 'Getting your location took too long. Please try again.',
  unsupported: 'Location services are not supported by this browser.',
  invalid: 'The location reading was invalid. Please try again.',
}

function locationError(code, message) {
  const error = new Error(message || ERROR_MESSAGES[code] || ERROR_MESSAGES.unavailable)
  error.code = code
  return error
}

function normalizePositionError(error) {
  switch (error?.code) {
    case 1:
      return locationError('denied')
    case 2:
      return locationError('unavailable')
    case 3:
      return locationError('timeout')
    default:
      return locationError('unavailable')
  }
}

/**
 * Promise wrapper around `navigator.geolocation.getCurrentPosition` that
 * requests a fresh, high-accuracy device reading and normalizes failures into
 * `denied`, `unavailable`, `timeout`, `unsupported`, or `invalid` codes.
 */
export function getCurrentPosition(options = {}) {
  if (!navigator.geolocation) {
    return Promise.reject(locationError('unsupported'))
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }
        if (!isValidCoords(coords)) {
          reject(locationError('invalid'))
          return
        }
        resolve({
          coords,
          accuracy: Number.isFinite(position.coords.accuracy)
            ? position.coords.accuracy
            : null,
          timestamp: position.timestamp,
        })
      },
      (error) => reject(normalizePositionError(error)),
      { ...GEOLOCATION_OPTIONS, ...options },
    )
  })
}

export function locationErrorMessage(error) {
  if (!error) return ''
  return ERROR_MESSAGES[error.code] || error.message || ERROR_MESSAGES.unavailable
}
