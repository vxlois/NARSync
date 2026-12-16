const EARTH_RADIUS_METERS = 6371000

export function isValidCoords(coords) {
  if (!coords) return false
  const lat = Number(coords.lat)
  const lng = Number(coords.lng)
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  )
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180
}

/**
 * Great-circle distance between two `{ lat, lng }` points in metres using the
 * haversine formula. Returns `null` when either point is invalid.
 */
export function distanceBetweenCoords(from, to) {
  if (!isValidCoords(from) || !isValidCoords(to)) return null

  const lat1 = toRadians(Number(from.lat))
  const lat2 = toRadians(Number(to.lat))
  const deltaLat = lat2 - lat1
  const deltaLng = toRadians(Number(to.lng) - Number(from.lng))

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(a)))
}

/**
 * Compare a device position against a duty facility's saved GPS pin and
 * check-in radius. The reported accuracy is returned so the UI can explain
 * borderline readings, but the radius itself is not inflated automatically.
 */
export function evaluateGeofence({ coords, accuracy = null }, facility) {
  const distance = distanceBetweenCoords(coords, facility?.coords)
  const radius = Number(facility?.radius)

  if (distance == null || !Number.isFinite(radius) || radius <= 0) {
    return {
      distance: null,
      radius: Number.isFinite(radius) && radius > 0 ? radius : null,
      accuracy,
      inside: false,
      verified: false,
    }
  }

  return {
    distance,
    radius,
    accuracy,
    inside: distance <= radius,
    verified: true,
  }
}

/** Human-friendly distance for the location pill: metres under 1 km. */
export function formatDistance(distance) {
  if (!Number.isFinite(distance)) return null
  if (distance < 1000) return `${Math.round(distance)} m`
  return `${(distance / 1000).toFixed(1)} km`
}
