/* global __dirname */
/**
 * `onCaregiverAlertCreated` yetki doğrulaması (Y2) + izin şeması çözümü (Y4).
 *
 * Tetikleyici, bakıcının KENDİ alt koleksiyonuna yazılan bir alert için
 * sirenli push gönderir ve alert içindeki `patientId` yazanın beyanıdır.
 * İlişki doğrulanmadığında ilişkisiz biri başkasının cihazına sahte SOS
 * (hasta adı, telefon, konum dahil) yollayabiliyordu.
 */

import fs from 'fs';
import path from 'path';
import { makeFakeFirestore } from './fakeFirestore.helper';

const SERVER_FUNCTIONS = path.join(__dirname, '..', '..', '..', '..', 'server', 'functions');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const notify: any = require(path.join(SERVER_FUNCTIONS, 'notify.js'));

const REL = 'caregiverRelationships';

describe('isActiveAlertRecipient', () => {
  const active = { patientId: 'p1', caregiverId: 'c1', status: 'active', canReceiveAlerts: true };

  it('var + aktif + izin açık → yetkili', async () => {
    const db = makeFakeFirestore({ [`${REL}/p1__c1`]: active });
    await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1')).resolves.toBe(true);
  });

  it('⚠️ ilişki YOK → push gitmez (sahte SOS)', async () => {
    const db = makeFakeFirestore({});
    await expect(notify.isActiveAlertRecipient(db, 'attacker', 'victim')).resolves.toBe(false);
  });

  it.each(['paused', 'removed', 'pending'])('⚠️ durum %s → yetkisiz', async status => {
    const db = makeFakeFirestore({ [`${REL}/p1__c1`]: { ...active, status } });
    await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1')).resolves.toBe(false);
  });

  it('⚠️ bildirim izni kapalı (üst düzey) → yetkisiz', async () => {
    const db = makeFakeFirestore({ [`${REL}/p1__c1`]: { ...active, canReceiveAlerts: false } });
    await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1')).resolves.toBe(false);
  });

  it('⚠️ bildirim izni kapalı (yalnızca iç içe şema) → yetkisiz', async () => {
    const db = makeFakeFirestore({
      [`${REL}/p1__c1`]: {
        patientId: 'p1',
        caregiverId: 'c1',
        status: 'active',
        permissions: { canReceiveAlerts: false },
      },
    });
    await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1')).resolves.toBe(false);
  });

  it('iç içe şemada izin açıksa (üst düzey yok) → yetkili', async () => {
    const db = makeFakeFirestore({
      [`${REL}/p1__c1`]: {
        patientId: 'p1',
        caregiverId: 'c1',
        status: 'active',
        permissions: { canReceiveAlerts: true },
      },
    });
    await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1')).resolves.toBe(true);
  });

  it('doküman içindeki patientId/caregiverId kimlikle uyuşmuyorsa → yetkisiz', async () => {
    const db = makeFakeFirestore({ [`${REL}/p1__c1`]: { ...active, patientId: 'p-baska' } });
    await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1')).resolves.toBe(false);
  });

  it.each([
    [undefined, 'c1'],
    ['p1', undefined],
    ['', 'c1'],
    ['p1', ''],
    [42, 'c1'],
    ['same', 'same'],
  ])("eksik/biçimsiz girdi (%p, %p) → yetkisiz, Firestore'a gidilmez", async (p, c) => {
    const db = makeFakeFirestore({});
    const spy = jest.spyOn(db, 'collection');
    await expect(notify.isActiveAlertRecipient(db, p, c)).resolves.toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });

  it('okuma hatası FIRLATILIR (tetikleyici try/catch ile push göndermeden çıkar: fail-closed)', async () => {
    const db = {
      collection: () => ({
        doc: () => ({
          get: async () => {
            throw new Error('firestore down');
          },
        }),
      }),
    };
    await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1')).rejects.toThrow('firestore down');
  });
});

describe('resolveCanReceiveAlerts — iki şema', () => {
  it('üst düzey boolean, iç içe değeri ezer (hastanın son tercihi)', () => {
    expect(
      notify.resolveCanReceiveAlerts({
        canReceiveAlerts: false,
        permissions: { canReceiveAlerts: true },
      })
    ).toBe(false);
    expect(
      notify.resolveCanReceiveAlerts({
        canReceiveAlerts: true,
        permissions: { canReceiveAlerts: false },
      })
    ).toBe(true);
  });

  it('üst düzey yoksa iç içe; ikisi de yoksa / biçimsizse false (fail-closed)', () => {
    expect(notify.resolveCanReceiveAlerts({ permissions: { canReceiveAlerts: true } })).toBe(true);
    expect(notify.resolveCanReceiveAlerts({})).toBe(false);
    expect(notify.resolveCanReceiveAlerts({ canReceiveAlerts: 'true' })).toBe(false);
    expect(notify.resolveCanReceiveAlerts(null)).toBe(false);
  });
});

describe('getAuthorizedCaregiverTokens — iç içe izin şeması', () => {
  it('yalnızca iç içe `permissions.canReceiveAlerts=true` taşıyan ilişkiye de token gider', async () => {
    const rel = {
      id: 'p1__c1',
      patientId: 'p1',
      status: 'active',
      caregiverFcmToken: 'tok-c1',
      permissions: { canReceiveAlerts: true },
    };
    const query = {
      where: () => query,
      get: async () => ({ empty: false, docs: [{ id: rel.id, data: () => rel }] }),
    };
    const db = { collection: () => query };

    const { tokens } = await notify.getAuthorizedCaregiverTokens(db, 'p1');
    expect(tokens).toEqual(['tok-c1']);
  });
});

describe('index.js — onCaregiverAlertCreated ilişkiyi push ÖNCESİ doğruluyor', () => {
  const source = fs.readFileSync(path.join(SERVER_FUNCTIONS, 'index.js'), 'utf8');
  const stripComments = (s: string): string =>
    s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const code = stripComments(source);

  it("tetikleyici gövdesinde isActiveAlertRecipient, sendToTokens'tan ÖNCE çağrılıyor", () => {
    const start = code.indexOf('exports.onCaregiverAlertCreated');
    expect(start).toBeGreaterThan(-1);
    const body = code.slice(start);

    const guard = body.indexOf('isActiveAlertRecipient(');
    const send = body.indexOf('sendToTokens(');
    expect(guard).toBeGreaterThan(-1);
    expect(send).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(send);
    // Doğrulama alert'in kendi patientId'si ve DOKÜMANIN SAHİBİ bakıcı ile yapılıyor.
    expect(body).toMatch(/isActiveAlertRecipient\(db, alertData\.patientId, caregiverId\)/);
  });
});
