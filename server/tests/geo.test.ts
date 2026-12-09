import { describe, expect, it } from 'vitest';
import { calculateDistanceMeters, findNearestWaterSource, haversineDistanceMeters, st_dwithin } from '../src/geo';

describe('haversine distance', () => {
  it('is zero for the same point', () => {
    expect(calculateDistanceMeters({ latitude: 26.9124, longitude: 75.7873 }, { latitude: 26.9124, longitude: 75.7873 })).toBe(0);
  });

  it('measures one degree of latitude as 111,195 m', () => {
    expect(haversineDistanceMeters(0, 0, 1, 0)).toBe(111195);
    expect(haversineDistanceMeters(0, 0, 0, 1)).toBe(111195);
  });

  it('measures Delhi to Jaipur at about 236 km', () => {
    const d = haversineDistanceMeters(28.6139, 77.209, 26.9124, 75.7873);
    expect(d).toBeGreaterThan(230_000);
    expect(d).toBeLessThan(240_000);
  });

  it('is symmetric', () => {
    expect(haversineDistanceMeters(26.9, 75.7, 26.95, 75.75)).toBe(haversineDistanceMeters(26.95, 75.75, 26.9, 75.7));
  });
});

describe('st_dwithin', () => {
  const a = { latitude: 26.9124, longitude: 75.7873 };
  const b = { latitude: 26.9134, longitude: 75.7873 };
  const d = calculateDistanceMeters(a, b);

  it('includes a point exactly on the radius', () => {
    expect(st_dwithin(a, b, d)).toBe(true);
  });

  it('excludes a point one metre outside the radius', () => {
    expect(st_dwithin(a, b, d - 1)).toBe(false);
  });

  it('matches the 150 m clustering buffer', () => {
    expect(d).toBe(111);
    expect(st_dwithin(a, b, 150)).toBe(true);
    expect(st_dwithin(a, { latitude: 26.9144, longitude: 75.7873 }, 150)).toBe(false);
  });
});

describe('findNearestWaterSource', () => {
  const sources = [
    { id: 'near', location: { latitude: 26.9125, longitude: 75.7873 } },
    { id: 'far', location: { latitude: 26.95, longitude: 75.7873 } },
  ];

  it('returns the closest source inside the search radius', () => {
    expect(findNearestWaterSource({ latitude: 26.9124, longitude: 75.7873 }, sources)?.source.id).toBe('near');
  });

  it('returns null when nothing is within the radius', () => {
    expect(findNearestWaterSource({ latitude: 27.5, longitude: 76.5 }, sources, 500)).toBeNull();
  });
});
