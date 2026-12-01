/**
 * Geospatial Engine for JalSentry
 * Emulates PostgreSQL + PostGIS functions:
 * - ST_DWithin(geomA, geomB, radius_meters)
 * - ST_Distance(geomA, geomB)
 * - Nearest Neighbor Spatial Indexing
 */

export interface LatLng {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_METERS = 6371000;

/**
 * Calculates Great-Circle Distance (Haversine formula) in meters between two coordinates.
 */
export function calculateDistanceMeters(a: LatLng, b: LatLng): number {
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;

  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;

  const sinDLat2 = Math.sin(dLat / 2);
  const sinDLon2 = Math.sin(dLon / 2);

  const aVal =
    sinDLat2 * sinDLat2 +
    Math.cos(lat1) * Math.cos(lat2) * sinDLon2 * sinDLon2;

  const c = 2 * Math.atan2(Math.sqrt(aVal), Math.sqrt(1 - aVal));

  return Math.round(EARTH_RADIUS_METERS * c);
}

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  return calculateDistanceMeters(
    { latitude: lat1, longitude: lon1 },
    { latitude: lat2, longitude: lon2 }
  );
}

/**
 * PostGIS ST_DWithin emulator:
 * Returns true if two spatial points are within `radiusMeters` of each other.
 */
export function st_dwithin(a: LatLng, b: LatLng, radiusMeters: number): boolean {
  return calculateDistanceMeters(a, b) <= radiusMeters;
}

/**
 * Finds the closest water source to a given GPS coordinate.
 */
export function findNearestWaterSource<T extends { location: LatLng }>(
  target: LatLng,
  sources: T[],
  maxRadiusMeters: number = 2000
): { source: T; distanceMeters: number } | null {
  let closest: T | null = null;
  let minDistance = Infinity;

  for (const s of sources) {
    const dist = calculateDistanceMeters(target, s.location);
    if (dist < minDistance && dist <= maxRadiusMeters) {
      minDistance = dist;
      closest = s;
    }
  }

  return closest ? { source: closest, distanceMeters: minDistance } : null;
}
