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

  describe('{ requireAlertsPermission: false } — SOS izin bayrağından bağımsız (ÜRÜN KARARI 2026-12-20)', () => {
    const sos = { requireAlertsPermission: false };

    it('izin kapalı (üst düzey) + aktif → yetkili', async () => {
      const db = makeFakeFirestore({ [`${REL}/p1__c1`]: { ...active, canReceiveAlerts: false } });
      await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1', sos)).resolves.toBe(true);
    });

    it('izin alanı HİÇ yok (eski ilişki) + aktif → yetkili', async () => {
      const db = makeFakeFirestore({
        [`${REL}/p1__c1`]: { patientId: 'p1', caregiverId: 'c1', status: 'active' },
      });
      await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1', sos)).resolves.toBe(true);
      // Varsayılan (doz yolu) aynı ilişkiyi hâlâ reddeder.
      await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1')).resolves.toBe(false);
    });

    it('izin kapalı (iç içe şema) + aktif → yetkili', async () => {
      const db = makeFakeFirestore({
        [`${REL}/p1__c1`]: {
          patientId: 'p1',
          caregiverId: 'c1',
          status: 'active',
          permissions: { canReceiveAlerts: false },
        },
      });
      await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1', sos)).resolves.toBe(true);
    });

    it('⚠️ ilişki YOK → yine yetkisiz', async () => {
      const db = makeFakeFirestore({});
      await expect(notify.isActiveAlertRecipient(db, 'attacker', 'victim', sos)).resolves.toBe(
        false
      );
    });

    it.each(['paused', 'removed', 'pending'])('⚠️ durum %s → yine yetkisiz', async status => {
      const db = makeFakeFirestore({ [`${REL}/p1__c1`]: { ...active, status } });
      await expect(notify.isActiveAlertRecipient(db, 'p1', 'c1', sos)).resolves.toBe(false);
    });

    it('⚠️ kimlik uyuşmazlığı (patientId / caregiverId) → yine yetkisiz', async () => {
      const dbPatient = makeFakeFirestore({
        [`${REL}/p1__c1`]: { ...active, patientId: 'p-baska' },
      });
      await expect(notify.isActiveAlertRecipient(dbPatient, 'p1', 'c1', sos)).resolves.toBe(false);
      const dbCaregiver = makeFakeFirestore({
        [`${REL}/p1__c1`]: { ...active, caregiverId: 'c-baska' },
      });
      await expect(notify.isActiveAlertRecipient(dbCaregiver, 'p1', 'c1', sos)).resolves.toBe(
        false
      );
    });

    it("⚠️ kendi kendinin bakıcısı olamaz ve eksik girdide Firestore'a gidilmez", async () => {
      const db = makeFakeFirestore({});
      const spy = jest.spyOn(db, 'collection');
      await expect(notify.isActiveAlertRecipient(db, 'same', 'same', sos)).resolves.toBe(false);
      await expect(notify.isActiveAlertRecipient(db, undefined, 'c1', sos)).resolves.toBe(false);
      expect(spy).not.toHaveBeenCalled();
    });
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
    // SOS izin bayrağından bağımsız: requireAlertsPermission: false.
    expect(body).toMatch(
      /isActiveAlertRecipient\(db, alertData\.patientId, caregiverId, \{\s*requireAlertsPermission: false,?\s*\}\)/
    );
  });

  describe('SOS bayraktan bağımsız, doz yolu varsayılanda kalır (kaynak kapısı)', () => {
    const bodyOf = (name: string): string => {
      const start = code.indexOf(`exports.${name}`);
      expect(start).toBeGreaterThan(-1);
      const rest = code.slice(start + 1);
      const next = rest.search(/\nexports\./);
      return next === -1 ? rest : rest.slice(0, next);
    };

    it('onEmergencyAlertCreated gövdesi requireAlertsPermission: false geçer', () => {
      expect(bodyOf('onEmergencyAlertCreated')).toMatch(
        /getAuthorizedCaregiverTokens\(db, userId, \{\s*requireAlertsPermission: false,?\s*\}\)/
      );
    });

    it('onCaregiverAlertCreated gövdesi requireAlertsPermission: false geçer', () => {
      expect(bodyOf('onCaregiverAlertCreated')).toMatch(/requireAlertsPermission: false/);
    });

    it('⚠️ onMedicineLogCreated gövdesi requireAlertsPermission İÇERMEZ (doz yolu fail-closed)', () => {
      const body = bodyOf('onMedicineLogCreated');
      expect(body).toMatch(/getAuthorizedCaregiverTokens\(db, userId\)/);
      expect(body).not.toMatch(/requireAlertsPermission/);
    });
  });

  it('⚠️ push başlık/gövde/telefon/konumu BEYAN edilen alan değil sunucudan türetiliyor', () => {
    const start = code.indexOf('exports.onCaregiverAlertCreated');
    const body = code.slice(start);

    expect(body).toMatch(/getPatientIdentity\(db, alertData\.patientId\)/);
    expect(body).toMatch(/buildMapsUrl\(alertData\.location\)/);
    // Beyan edilen ad/telefon/mapsUrl payload'a HİÇ girmemeli.
    expect(body).not.toMatch(/alertData\.patientName/);
    expect(body).not.toMatch(/alertData\.patientPhone/);
    expect(body).not.toMatch(/\.mapsUrl/);
  });
});

describe('getPatientIdentity — SOS ad/telefonu sunucudan (beyan edilen yok sayılır)', () => {
  it('users/{patientId} dokümanındaki displayName ve phoneNumber döner', async () => {
    const db = makeFakeFirestore({
      'users/p1': { displayName: ' Ayşe Yılmaz ', phoneNumber: '+905551112233' },
    });
    expect(await notify.getPatientIdentity(db, 'p1')).toEqual({
      patientName: 'Ayşe Yılmaz',
      patientPhone: '+905551112233',
    });
  });

  it('displayName yoksa name; hiçbiri yoksa Hastanız; telefon yoksa boş', async () => {
    const db = makeFakeFirestore({ 'users/p1': { name: 'Mehmet' }, 'users/p2': {} });
    expect(await notify.getPatientIdentity(db, 'p1')).toEqual({
      patientName: 'Mehmet',
      patientPhone: '',
    });
    expect(await notify.getPatientIdentity(db, 'p2')).toEqual({
      patientName: 'Hastanız',
      patientPhone: '',
    });
    // Doküman hiç yok (ör. silinmiş hesap): yine güvenli varsayılan.
    expect(await notify.getPatientIdentity(db, 'yok')).toEqual({
      patientName: 'Hastanız',
      patientPhone: '',
    });
  });

  it('biçimsiz (dizge olmayan) alanlar yok sayılır', async () => {
    const db = makeFakeFirestore({ 'users/p1': { displayName: 42, phoneNumber: { x: 1 } } });
    expect(await notify.getPatientIdentity(db, 'p1')).toEqual({
      patientName: 'Hastanız',
      patientPhone: '',
    });
  });
});

describe('getPatientIdentity — ad kaynağı: Auth profili → users dokümanı → varsayılan', () => {
  const authOf = (displayName?: string) => ({ getUser: async () => ({ displayName }) });
  const authFails = {
    getUser: async () => {
      throw Object.assign(new Error('auth down'), { code: 'auth/internal-error' });
    },
  };
  const dbFails = {
    collection: () => ({
      doc: () => ({
        get: async () => {
          throw Object.assign(new Error('firestore down'), { code: 'unavailable' });
        },
      }),
    }),
  };

  it('⚠️ users dokümanında ad YOK ama Auth profilinde var (e-posta/Google kaydı) → Auth adı', async () => {
    const db = makeFakeFirestore({ 'users/p1': { phoneNumber: '+905551112233' } });
    expect(await notify.getPatientIdentity(db, 'p1', authOf(' Ayşe Yılmaz '))).toEqual({
      patientName: 'Ayşe Yılmaz',
      patientPhone: '+905551112233',
    });
  });

  it('⚠️ users dokümanı HİÇ yok, Auth profilinde ad var → Auth adı', async () => {
    const db = makeFakeFirestore({});
    const identity = await notify.getPatientIdentity(db, 'p1', authOf('Ayşe'));
    expect(identity.patientName).toBe('Ayşe');
  });

  it.each([
    [
      'Auth adı var, doküman adı farklı → Auth (sunucu kaynağı) kazanır',
      'Auth Ad',
      { displayName: 'Doc Ad' },
      'Auth Ad',
    ],
    ['Auth adı boş → users.displayName', undefined, { displayName: 'Doc Ad' }, 'Doc Ad'],
    ['Auth adı boşluk → users.name', '   ', { name: 'Eski Ad' }, 'Eski Ad'],
    ['hiçbirinde ad yok → Hastanız', undefined, {}, 'Hastanız'],
  ])('%s', async (_label, authName, userDoc, expected) => {
    const db = makeFakeFirestore({ 'users/p1': userDoc as Record<string, unknown> });
    const identity = await notify.getPatientIdentity(
      db,
      'p1',
      authOf(authName as string | undefined)
    );
    expect(identity.patientName).toBe(expected);
  });

  it('⚠️ Auth okuması hata verir → push düşmez: users dokümanındaki ad kullanılır', async () => {
    const db = makeFakeFirestore({ 'users/p1': { displayName: 'Doc Ad', phoneNumber: '+90555' } });
    await expect(notify.getPatientIdentity(db, 'p1', authFails)).resolves.toEqual({
      patientName: 'Doc Ad',
      patientPhone: '+90555',
    });
  });

  it('⚠️ users okuması hata verir → Auth adı + boş telefon ile yine döner (fırlatmaz)', async () => {
    await expect(notify.getPatientIdentity(dbFails, 'p1', authOf('Ayşe'))).resolves.toEqual({
      patientName: 'Ayşe',
      patientPhone: '',
    });
  });

  it('⚠️ iki okuma da hata verir → push yine gider: Hastanız + boş telefon', async () => {
    await expect(notify.getPatientIdentity(dbFails, 'p1', authFails)).resolves.toEqual({
      patientName: 'Hastanız',
      patientPhone: '',
    });
  });
});

describe('sanitizeAlertNote — serbest metin push gövdesine girmeden önce temizlenir', () => {
  it.each([
    ['normal metin aynen', 'Düştüm, yardım edin', 'Düştüm, yardım edin'],
    ['satır başları ve sekmeler tek boşluk', 'bir\r\niki\n\n\tüç', 'bir iki üç'],
    ['kontrol/yön karakterleri temizlenir', 'a\u0000b\u0007c\u2028d', 'a b c d'],
    [
      '⚠️ URL kaldırılır (oltalama)',
      'Buraya gel https://evil.example/x?a=1 hemen',
      'Buraya gel hemen',
    ],
    ['⚠️ www ve ftp bağlantıları da', 'bak www.evil.example ve ftp://x.y/z tamam', 'bak ve tamam'],
    ['yalnız URL → boş (varsayılan gövde kullanılır)', 'http://evil.example', ''],
    ['dizge olmayan → boş', 42, ''],
    ['undefined → boş', undefined, ''],
    ['yalnız boşluk → boş', '   \n  ', ''],
  ])('%s', (_label, input, expected) => {
    expect(notify.sanitizeAlertNote(input)).toBe(expected);
  });

  it('⚠️ 200 karakterden uzun not kırpılır (…), sınırda olan aynen kalır', () => {
    expect(notify.sanitizeAlertNote('a'.repeat(200))).toBe('a'.repeat(200));
    const long = notify.sanitizeAlertNote('a'.repeat(5000));
    expect(long).toHaveLength(200);
    expect(long.endsWith('…')).toBe(true);
  });
});

describe('index.js — SOS push gövdesi ham customNote kullanmıyor', () => {
  const source = fs.readFileSync(path.join(SERVER_FUNCTIONS, 'index.js'), 'utf8');
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

  it.each(['exports.onCaregiverAlertCreated', 'exports.onEmergencyAlertCreated'])(
    '%s: customNote sanitizeAlertNote üzerinden',
    trigger => {
      const start = code.indexOf(trigger);
      expect(start).toBeGreaterThan(-1);
      const next = code.indexOf('\nexports.', start + 1);
      const body = code.slice(start, next === -1 ? undefined : next);
      expect(body).toMatch(/sanitizeAlertNote\(alertData\.customNote\)/);
      expect(body).not.toMatch(/alertData\.customNote\s*\|\|/);
    }
  );
});

describe('buildMapsUrl — beyan edilen mapsUrl dizgesine güvenilmez', () => {
  it('geçerli koordinattan bağlantıyı sunucuda kurar', () => {
    expect(notify.buildMapsUrl({ latitude: 41.01, longitude: 28.97 })).toBe(
      'https://maps.google.com/?q=41.01,28.97'
    );
  });

  it('⚠️ keyfi mapsUrl taşıyan ama koordinatsız konum boş döner (oltalama bağlantısı gitmez)', () => {
    expect(notify.buildMapsUrl({ mapsUrl: 'https://evil.example/x' })).toBe('');
    expect(notify.buildMapsUrl(undefined)).toBe('');
    expect(notify.buildMapsUrl(null)).toBe('');
  });

  it('aralık dışı / sayısal olmayan koordinat reddedilir', () => {
    expect(notify.buildMapsUrl({ latitude: 91, longitude: 0 })).toBe('');
    expect(notify.buildMapsUrl({ latitude: 0, longitude: 181 })).toBe('');
    expect(notify.buildMapsUrl({ latitude: '41', longitude: '28' })).toBe('');
    expect(notify.buildMapsUrl({ latitude: NaN, longitude: 0 })).toBe('');
  });
});
