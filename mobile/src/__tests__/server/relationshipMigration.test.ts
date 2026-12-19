/* global __dirname */
/**
 * Eski kimlikli ilişkilerin SUNUCUDA taşınması (Y3).
 *
 * Taşıma eskiden istemciden Firestore'a yazılıyordu ve bunun için kuraldaki
 * "hasta kendi `patientId`siyle ilişki yazabilir" dalı açık tutuluyordu; aynı
 * dal hastanın seçtiği herhangi bir kullanıcıyı kendi "bakıcısı" yapmasına
 * (sahte SOS zinciri) izin veriyordu. Bu testler taşımanın davranışını kilitler.
 */

import path from 'path';
import { makeFakeFirestore } from './fakeFirestore.helper';

const SERVER_FUNCTIONS = path.join(__dirname, '..', '..', '..', '..', 'server', 'functions');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { migrateRelationshipsForPatient }: any = require(
  path.join(SERVER_FUNCTIONS, 'relationshipMigration.js')
);

const COL = 'caregiverRelationships';

describe('migrateRelationshipsForPatient', () => {
  it('rastgele kimlikli ilişkiyi {patientId}__{caregiverId} kimliğine taşır ve eskisini siler', async () => {
    const db = makeFakeFirestore({
      [`${COL}/legacy-uuid`]: {
        patientId: 'p1',
        caregiverId: 'c1',
        status: 'active',
        canReceiveAlerts: true,
      },
    });

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 1, failed: 0 });
    expect(db.store.has(`${COL}/legacy-uuid`)).toBe(false);
    const moved = db.store.get(`${COL}/p1__c1`);
    expect(moved).toMatchObject({
      id: 'p1__c1',
      patientId: 'p1',
      caregiverId: 'c1',
      status: 'active',
      canReceiveAlerts: true,
    });
    expect(typeof moved?.updatedAt).toBe('string');
  });

  it('idempotent: kimliği zaten doğru olan ilişkiye dokunmaz', async () => {
    const db = makeFakeFirestore({
      [`${COL}/p1__c1`]: { patientId: 'p1', caregiverId: 'c1', status: 'active' },
    });

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 0, failed: 0 });
    expect(db.store.get(`${COL}/p1__c1`)).toEqual({
      patientId: 'p1',
      caregiverId: 'c1',
      status: 'active',
    });
  });

  it("⚠️ başka hastanın ilişkisine dokunmaz (yalnızca çağıranın patientId'si)", async () => {
    const db = makeFakeFirestore({
      [`${COL}/other-legacy`]: { patientId: 'p2', caregiverId: 'c9', status: 'active' },
    });

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 0, failed: 0 });
    expect(db.store.has(`${COL}/other-legacy`)).toBe(true);
    expect(db.store.has(`${COL}/p2__c9`)).toBe(false);
  });

  it('⚠️ aynı çift için kurallı kimlikli doküman varsa ONUN ÜZERİNE YAZMAZ, eski kopyayı siler', async () => {
    const db = makeFakeFirestore({
      [`${COL}/legacy-uuid`]: { patientId: 'p1', caregiverId: 'c1', status: 'removed' },
      [`${COL}/p1__c1`]: { patientId: 'p1', caregiverId: 'c1', status: 'active' },
    });

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 1, failed: 0 });
    expect(db.store.has(`${COL}/legacy-uuid`)).toBe(false);
    expect(db.store.get(`${COL}/p1__c1`)).toMatchObject({ status: 'active' });
  });

  it('caregiverId eksik veya kendine ilişki olan dokümanı taşımaz', async () => {
    const db = makeFakeFirestore({
      [`${COL}/no-cg`]: { patientId: 'p1', status: 'active' },
      [`${COL}/self`]: { patientId: 'p1', caregiverId: 'p1', status: 'active' },
    });

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 0, failed: 0 });
    expect(db.store.has(`${COL}/p1__p1`)).toBe(false);
    expect(db.store.has(`${COL}/no-cg`)).toBe(true);
  });

  it('boş/biçimsiz patientId ile hiçbir şey yapmaz', async () => {
    const db = makeFakeFirestore({
      [`${COL}/legacy`]: { patientId: 'p1', caregiverId: 'c1' },
    });

    expect(await migrateRelationshipsForPatient(db, '')).toEqual({ migrated: 0, failed: 0 });
    expect(await migrateRelationshipsForPatient(db, undefined)).toEqual({
      migrated: 0,
      failed: 0,
    });
    expect(db.store.has(`${COL}/legacy`)).toBe(true);
  });

  it('bir taşıma başarısız olursa diğerleri sürer ve failed sayılır', async () => {
    const db = makeFakeFirestore({
      [`${COL}/legacy-a`]: { patientId: 'p1', caregiverId: 'cA', status: 'active' },
      [`${COL}/legacy-b`]: { patientId: 'p1', caregiverId: 'cB', status: 'active' },
    });
    const original = db.runTransaction.bind(db);
    let calls = 0;
    db.runTransaction = (async (fn: (tx: unknown) => Promise<unknown>) => {
      calls += 1;
      if (calls === 1) throw new Error('geçici hata');
      return original(fn);
    }) as typeof db.runTransaction;

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 1, failed: 1 });
    // Başarısız olanın ESKİ dokümanı yerinde: erişim kaybı yok.
    expect(db.store.has(`${COL}/legacy-a`)).toBe(true);
    expect(db.store.has(`${COL}/p1__cB`)).toBe(true);
  });
});
