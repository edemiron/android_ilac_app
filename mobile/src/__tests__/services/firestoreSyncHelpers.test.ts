/**
 * firestoreSyncHelpers testleri.
 */

import { Firestore } from 'firebase/firestore';
jest.mock('../../config/firebase', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(() => ({})),
  doc: jest.fn(() => ({})),
}));

import {
  FIRESTORE_BATCH_LIMIT,
  COLLECTIONS,
  SETTINGS_DOCUMENT_ID,
  buildMedicinesCollectionRef,
  buildReminderTimesCollectionRef,
  buildMedicineLogsCollectionRef,
  buildSettingsDocRef,
} from '../../services/firestoreSyncHelpers';

describe('FIRESTORE_BATCH_LIMIT', () => {
  it('equals 500 (Firestore hard limit)', () => {
    expect(FIRESTORE_BATCH_LIMIT).toBe(500);
  });
});

describe('COLLECTIONS', () => {
  it('has expected collection names', () => {
    expect(COLLECTIONS.USERS).toBe('users');
    expect(COLLECTIONS.MEDICINES).toBe('medicines');
    expect(COLLECTIONS.REMINDER_TIMES).toBe('reminderTimes');
    expect(COLLECTIONS.MEDICINE_LOGS).toBe('medicineLogs');
    expect(COLLECTIONS.SETTINGS).toBe('settings');
  });
});

describe('ayar dokümanı kimliği', () => {
  it('buluttaki kayıtlı veriyle aynı kalır', () => {
    expect(SETTINGS_DOCUMENT_ID).toBe('userSettings');
  });
});

describe('Sprint 12.3: Generic Firestore ref builder', () => {
  it('buildMedicinesCollectionRef accepts mock db', () => {
    const mockDb = {} as unknown as Firestore;
    const ref = buildMedicinesCollectionRef(mockDb, 'user-1');
    expect(ref).toBeDefined();
  });

  it('buildReminderTimesCollectionRef accepts mock db', () => {
    const mockDb = {} as unknown as Firestore;
    const ref = buildReminderTimesCollectionRef(mockDb, 'user-1');
    expect(ref).toBeDefined();
  });

  it('buildMedicineLogsCollectionRef accepts mock db', () => {
    const mockDb = {} as unknown as Firestore;
    const ref = buildMedicineLogsCollectionRef(mockDb, 'user-1');
    expect(ref).toBeDefined();
  });

  it('buildSettingsDocRef accepts mock db', () => {
    const mockDb = {} as unknown as Firestore;
    const ref = buildSettingsDocRef(mockDb, 'user-1');
    expect(ref).toBeDefined();
  });
});
