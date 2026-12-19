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
const INV = 'caregiverInvites';

/** Köken kanıtı: hasta p için, bakıcı c tarafından KABUL EDİLMİŞ davet. */
const acceptedInvite = (patientId: string, caregiverId: string) => ({
  patientId,
  caregiverId,
  status: 'accepted',
});

describe('migrateRelationshipsForPatient', () => {
  it('rastgele kimlikli ilişkiyi {patientId}__{caregiverId} kimliğine taşır ve eskisini siler', async () => {
    const db = makeFakeFirestore({
      [`${COL}/legacy-uuid`]: {
        patientId: 'p1',
        caregiverId: 'c1',
        inviteCode: 'CODE1',
        status: 'active',
        canReceiveAlerts: true,
      },
      [`${INV}/CODE1`]: acceptedInvite('p1', 'c1'),
    });

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 1, failed: 0, skipped: 0 });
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

    expect(result).toEqual({ migrated: 0, failed: 0, skipped: 0 });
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

    expect(result).toEqual({ migrated: 0, failed: 0, skipped: 0 });
    expect(db.store.has(`${COL}/other-legacy`)).toBe(true);
    expect(db.store.has(`${COL}/p2__c9`)).toBe(false);
  });

  it('⚠️ aynı çift için kurallı kimlikli doküman varsa ONUN ÜZERİNE YAZMAZ, eski kopyayı siler', async () => {
    const db = makeFakeFirestore({
      [`${COL}/legacy-uuid`]: {
        patientId: 'p1',
        caregiverId: 'c1',
        inviteCode: 'CODE1',
        status: 'removed',
      },
      [`${COL}/p1__c1`]: { patientId: 'p1', caregiverId: 'c1', status: 'active' },
      [`${INV}/CODE1`]: acceptedInvite('p1', 'c1'),
    });

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 1, failed: 0, skipped: 0 });
    expect(db.store.has(`${COL}/legacy-uuid`)).toBe(false);
    expect(db.store.get(`${COL}/p1__c1`)).toMatchObject({ status: 'active' });
  });

  it('caregiverId eksik veya kendine ilişki olan dokümanı taşımaz', async () => {
    const db = makeFakeFirestore({
      [`${COL}/no-cg`]: { patientId: 'p1', status: 'active' },
      [`${COL}/self`]: { patientId: 'p1', caregiverId: 'p1', status: 'active' },
    });

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 0, failed: 0, skipped: 0 });
    expect(db.store.has(`${COL}/p1__p1`)).toBe(false);
    expect(db.store.has(`${COL}/no-cg`)).toBe(true);
  });

  it('boş/biçimsiz patientId ile hiçbir şey yapmaz', async () => {
    const db = makeFakeFirestore({
      [`${COL}/legacy`]: { patientId: 'p1', caregiverId: 'c1' },
    });

    expect(await migrateRelationshipsForPatient(db, '')).toEqual({
      migrated: 0,
      failed: 0,
      skipped: 0,
    });
    expect(await migrateRelationshipsForPatient(db, undefined)).toEqual({
      migrated: 0,
      failed: 0,
      skipped: 0,
    });
    expect(db.store.has(`${COL}/legacy`)).toBe(true);
  });

  it('bir taşıma başarısız olursa diğerleri sürer ve failed sayılır', async () => {
    const db = makeFakeFirestore({
      [`${COL}/legacy-a`]: {
        patientId: 'p1',
        caregiverId: 'cA',
        inviteCode: 'CA',
        status: 'active',
      },
      [`${COL}/legacy-b`]: {
        patientId: 'p1',
        caregiverId: 'cB',
        inviteCode: 'CB',
        status: 'active',
      },
      [`${INV}/CA`]: acceptedInvite('p1', 'cA'),
      [`${INV}/CB`]: acceptedInvite('p1', 'cB'),
    });
    const original = db.runTransaction.bind(db);
    let calls = 0;
    db.runTransaction = (async (fn: (tx: unknown) => Promise<unknown>) => {
      calls += 1;
      if (calls === 1) throw new Error('geçici hata');
      return original(fn);
    }) as typeof db.runTransaction;

    const result = await migrateRelationshipsForPatient(db, 'p1');

    expect(result).toEqual({ migrated: 1, failed: 1, skipped: 0 });
    // Başarısız olanın ESKİ dokümanı yerinde: erişim kaybı yok.
    expect(db.store.has(`${COL}/legacy-a`)).toBe(true);
    expect(db.store.has(`${COL}/p1__cB`)).toBe(true);
  });

  describe('köken kontrolü (sahte ilişki taşınmaz)', () => {
    let warn: jest.SpyInstance;
    beforeEach(() => {
      warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());

    it('⚠️ ne inviteCode ne kabul edilmiş davet: taşınmaz ve silinmez (açığın ürettiği sahte ilişki)', async () => {
      const db = makeFakeFirestore({
        [`${COL}/forged`]: { patientId: 'p1', caregiverId: 'victim', status: 'active' },
      });

      const result = await migrateRelationshipsForPatient(db, 'p1');

      expect(result).toEqual({ migrated: 0, failed: 0, skipped: 1 });
      expect(db.store.has(`${COL}/p1__victim`)).toBe(false);
      expect(db.store.has(`${COL}/forged`)).toBe(true);
      expect(warn).toHaveBeenCalled();
    });

    it('⚠️ var olmayan daveti işaret eden doküman taşınmaz', async () => {
      const db = makeFakeFirestore({
        [`${COL}/forged`]: {
          patientId: 'p1',
          caregiverId: 'victim',
          inviteCode: 'NOSUCH',
          status: 'active',
        },
      });

      const result = await migrateRelationshipsForPatient(db, 'p1');

      expect(result).toEqual({ migrated: 0, failed: 0, skipped: 1 });
      expect(db.store.has(`${COL}/p1__victim`)).toBe(false);
    });

    it.each([
      ['bekleyen (kabul edilmemiş) davet', { patientId: 'p1', status: 'pending' }],
      ['başka bakıcının kabul ettiği davet', acceptedInvite('p1', 'someoneElse')],
      ['başka hastanın daveti', acceptedInvite('p2', 'victim')],
    ])('⚠️ %s köken kanıtı sayılmaz', async (_label, invite) => {
      const db = makeFakeFirestore({
        [`${COL}/forged`]: {
          patientId: 'p1',
          caregiverId: 'victim',
          inviteCode: 'CODE',
          status: 'active',
        },
        [`${INV}/CODE`]: invite as Record<string, unknown>,
      });

      const result = await migrateRelationshipsForPatient(db, 'p1');

      expect(result).toEqual({ migrated: 0, failed: 0, skipped: 1 });
      expect(db.store.has(`${COL}/p1__victim`)).toBe(false);
      expect(db.store.has(`${COL}/forged`)).toBe(true);
    });

    it.each([
      [
        'bekleyen (kabul edilmemiş) davet',
        { patientId: 'p1', caregiverId: 'victim', status: 'pending' },
      ],
      ['başka bakıcının kabul ettiği davet', acceptedInvite('p1', 'someoneElse')],
      ['başka hastanın kabul edilmiş daveti', acceptedInvite('p2', 'victim')],
    ])("⚠️ inviteCode'suz doküman: yedek sorguda %s kanıt sayılmaz", async (_label, invite) => {
      const db = makeFakeFirestore({
        [`${COL}/forged`]: { patientId: 'p1', caregiverId: 'victim', status: 'active' },
        [`${INV}/ANY`]: invite as Record<string, unknown>,
      });

      const result = await migrateRelationshipsForPatient(db, 'p1');

      expect(result).toEqual({ migrated: 0, failed: 0, skipped: 1 });
      expect(db.store.has(`${COL}/p1__victim`)).toBe(false);
      expect(db.store.has(`${COL}/forged`)).toBe(true);
    });

    it('inviteCode başka bir (kanıtlamayan) davete işaret etse bile çift için kabul edilmiş davet kanıt sayılır', async () => {
      const db = makeFakeFirestore({
        [`${COL}/legacy`]: {
          patientId: 'p1',
          caregiverId: 'c1',
          inviteCode: 'STALE',
          status: 'active',
        },
        [`${INV}/STALE`]: { patientId: 'p1', status: 'pending' },
        [`${INV}/REAL`]: acceptedInvite('p1', 'c1'),
      });

      const result = await migrateRelationshipsForPatient(db, 'p1');

      expect(result).toEqual({ migrated: 1, failed: 0, skipped: 0 });
      expect(db.store.has(`${COL}/p1__c1`)).toBe(true);
    });

    it('⚠️ kanıtsız atlanan ilişki sessiz değil: operatör özeti loglanır', async () => {
      const db = makeFakeFirestore({
        [`${COL}/forged`]: { patientId: 'p1', caregiverId: 'victim', status: 'active' },
      });

      await migrateRelationshipsForPatient(db, 'p1');

      const lines = warn.mock.calls.map(call => String(call[0]));
      expect(lines.some(l => l.includes('OPERATOR') && l.includes('patientId=p1'))).toBe(true);
    });

    it('kanıtlı ve kanıtsız dokümanlar birlikte: yalnız kanıtlı olan taşınır', async () => {
      const db = makeFakeFirestore({
        [`${COL}/good`]: { patientId: 'p1', caregiverId: 'c1', status: 'active' },
        [`${COL}/forged`]: { patientId: 'p1', caregiverId: 'victim', status: 'active' },
        [`${INV}/OK`]: acceptedInvite('p1', 'c1'),
      });

      const result = await migrateRelationshipsForPatient(db, 'p1');

      expect(result).toEqual({ migrated: 1, failed: 0, skipped: 1 });
      expect(db.store.has(`${COL}/p1__c1`)).toBe(true);
      expect(db.store.has(`${COL}/good`)).toBe(false);
      expect(db.store.has(`${COL}/p1__victim`)).toBe(false);
    });
  });
});
