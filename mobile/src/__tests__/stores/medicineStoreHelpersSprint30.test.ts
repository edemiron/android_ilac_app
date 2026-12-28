/**
 * medicineStoreHelpers Sprint 30 ek helper testleri.
 *
 * Sprint 30.1: deactivateSnoozesIntersectingWith (ID-based bulk deactivate helper).
 */

import { deactivateSnoozesIntersectingWith } from '../../stores/medicineStoreHelpers';

describe('deactivateSnoozesIntersectingWith', () => {
  const snoozes = [
    { id: 's1', isActive: true },
    { id: 's2', isActive: true },
    { id: 's3', isActive: true },
  ];

  const activeSnoozesSubset = [
    { id: 's1', isActive: true },
    { id: 's3', isActive: true },
  ];

  it('deactivates only snoozes matching activeSnoozes ids', () => {
    const result = deactivateSnoozesIntersectingWith(snoozes, activeSnoozesSubset);
    expect(result[0].isActive).toBe(false); // s1 matched
    expect(result[1].isActive).toBe(true); // s2 not matched
    expect(result[2].isActive).toBe(false); // s3 matched
  });

  it('returns unchanged when no activeSnoozes', () => {
    expect(deactivateSnoozesIntersectingWith(snoozes, [])).toEqual(snoozes);
  });

  it('handles empty snoozes list', () => {
    expect(deactivateSnoozesIntersectingWith([], activeSnoozesSubset)).toEqual([]);
  });
});
