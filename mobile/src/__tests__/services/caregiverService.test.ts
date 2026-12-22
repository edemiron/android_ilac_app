/**
 * caregiverService tests — Sprint 7
 * Firebase mock'lu. isValidInviteCode pure function test edilir.
 */

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn().mockResolvedValue({ exists: () => false, data: () => ({}) }),
  setDoc: jest.fn().mockResolvedValue(undefined),
  updateDoc: jest.fn().mockResolvedValue(undefined),
  deleteDoc: jest.fn().mockResolvedValue(undefined),
  query: jest.fn(),
  where: jest.fn(),
  onSnapshot: jest.fn().mockReturnValue(() => {}),
  serverTimestamp: jest.fn(() => 'SERVER_TS'),
  getDocs: jest.fn().mockResolvedValue({
    docs: [],
    empty: true,
    forEach(cb: any) {
      this.docs.forEach(cb);
    },
  }),
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('../../utils/notifications', () => ({
  scheduleMedicineNotification: jest.fn(),
}));

// K1: davet kabulü artık sunucudaki `redeemCaregiverInvite` callable'ına
// gidiyor. Mock'lanmazsa `getFunctionsInstance()` → `getApp()` gerçek bir
// Firebase uygulaması arayıp patlıyor ve testler "unknown" hatası dönüyordu.
jest.mock('../../services/cloudFunctions', () => ({
  FUNCTIONS_REGION: 'europe-west1',
  getFunctionsInstance: jest.fn(),
  callFunction: jest.fn(),
}));

// Mock global.fetch
(global as any).fetch = jest.fn().mockResolvedValue({
  json: async () => ({ data: { status: 'ok' } }),
});

import {
  isValidInviteCode,
  acceptCaregiverInvite,
  migrateCaregiverRelationshipIds,
  getCaregivers,
  getPatientsForCaregiver,
  updateCaregiverFcmToken,
} from '../../services/caregiverService';
import { callFunction } from '../../services/cloudFunctions';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

describe('caregiverService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('isValidInviteCode', () => {
    it('accepts 6-character alphanumeric codes (excluding I, O, Q)', () => {
      expect(isValidInviteCode('ABC123')).toBe(true);
      expect(isValidInviteCode('XYZ789')).toBe(true);
      expect(isValidInviteCode('123456')).toBe(true);
    });

    it('rejects codes with invalid characters (lowercase, special)', () => {
      expect(isValidInviteCode('abc123')).toBe(false); // lowercase
      expect(isValidInviteCode('Abc123')).toBe(false); // mixed case
      expect(isValidInviteCode('AB-123')).toBe(false); // special char
      expect(isValidInviteCode('AB 123')).toBe(false); // space
    });

    it('accepts server-generated 12-character codes (K1)', () => {
      // Sunucu artık 12 hane üretiyor. Eski `{6,8}` kalıbı bunların HEPSİNİ
      // reddederdi — yani sunucu tarafı düzeltme tek başına tüm kabul akışını
      // kırardı. İki tarafın birlikte değişmesi gereken bir örnek.
      expect(isValidInviteCode('A1B2C3D4E5F6')).toBe(true);
      expect(isValidInviteCode('ABCDEFGHIJKL')).toBe(true); // 12 chars
    });

    it('rejects codes with wrong length', () => {
      expect(isValidInviteCode('ABC')).toBe(false);
      expect(isValidInviteCode('ABCDE')).toBe(false);
      // 6-12 aralığı geçerli: 9 karakter artık REDDEDİLMİYOR (eski davranış).
      expect(isValidInviteCode('ABCDEFGHI')).toBe(true);
      expect(isValidInviteCode('A1B2C3D4E5F67')).toBe(false); // 13 chars
      expect(isValidInviteCode('')).toBe(false);
    });
  });

  describe('acceptCaregiverInvite', () => {
    it("kabulü sunucuya devrediyor; istemci artık Firestore'a YAZMIYOR ve daveti OKUMUYOR", async () => {
      (callFunction as jest.Mock).mockResolvedValueOnce({
        success: true,
        patientId: 'patient_user_456',
        patientName: 'Ahmet',
        relationshipId: 'patient_user_456__caregiver_user_789',
      });

      const res = await acceptCaregiverInvite('7A1ECC', 'caregiver_user_789', 'Mehmet');
      expect(res.success).toBe(true);

      expect(callFunction).toHaveBeenCalledWith('redeemCaregiverInvite', {
        inviteCode: '7A1ECC',
        caregiverName: 'Mehmet',
        caregiverFcmToken: '',
      });

      // ⚠️ K1/K2 — bu üç assertion değişikliğin ÖZÜ.
      // Eski akış istemcide `getDoc(inviteRef)` + `setDoc(relationship)` +
      // `updateDoc(invite→accepted)` yapıyordu:
      //   - getDoc  → brute-force enumeration'ın geçtiği yer
      //   - setDoc/updateDoc AYRI iki yazımdı ve ikincinin başarısızlığı
      //     TOLERE ediliyordu → kullanılmış davet `pending` kalıp farklı bir
      //     bakıcı tarafından tekrar kullanılabiliyordu
      // Artık üçü de sunucuda, TEK transaction'da. İstemcide hiçbirinin
      // kalmadığı burada kilitleniyor.
      expect(getDoc).not.toHaveBeenCalled();
      expect(setDoc).not.toHaveBeenCalled();
      expect(updateDoc).not.toHaveBeenCalled();
    });

    it('⚠️ self-invite reddi SUNUCUDAN geliyor ve kullanıcıya iletiliyor', async () => {
      // Kontrol eskiden yalnızca istemcideydi ve firestore.rules'ta karşılığı
      // YOKTU: hasta kendi koduyla `uid__uid` ilişkisi kurup kendisinin aktif
      // bakıcısı olabiliyordu. Artık sunucu reddediyor.
      (callFunction as jest.Mock).mockRejectedValueOnce({
        code: 'failed-precondition',
        message:
          'Kendi oluşturduğunuz davet kodunu kullanamazsınız. Bu kodu yakınınız ile paylaşmalısınız.',
      });

      const res = await acceptCaregiverInvite('7A1ECC', 'same_user_123', 'Ahmet');
      expect(res.success).toBe(false);
      expect(res.error).toContain('Kendi oluşturduğunuz davet kodunu kullanamazsınız');
    });

    it('kota aşımını kullanıcıya anlaşılır biçimde bildiriyor', async () => {
      // Rate-limit enumeration'ı ekonomik olarak anlamsız kılan asıl kontrol;
      // kullanıcıya ne zaman tekrar deneyebileceği söylenmeli.
      (callFunction as jest.Mock).mockRejectedValueOnce({
        code: 'resource-exhausted',
        message: 'Çok fazla davet kodu denemesi yaptınız. Lütfen bir saat sonra tekrar deneyin.',
      });

      const res = await acceptCaregiverInvite('7A1ECC', 'caregiver_user_789', 'Mehmet');
      expect(res.success).toBe(false);
      expect(res.error).toContain('Çok fazla davet kodu denemesi');
    });

    it('handles permission-denied error gracefully with clear Turkish explanation', async () => {
      (callFunction as jest.Mock).mockRejectedValueOnce({
        code: 'permission-denied',
        message: 'Missing or insufficient permissions.',
      });

      const res = await acceptCaregiverInvite('7A1ECC', 'caregiver_user_789', 'Mehmet');
      expect(res.success).toBe(false);
      // Sunucunun/Firestore'un teknik İngilizce mesajı DEĞİL, istemcinin sabit
      // Türkçe metni gösterilmeli.
      expect(res.error).toContain('Yetkisiz erişim. Lütfen Google veya E-posta ile giriş');
      expect(res.error).not.toContain('Missing or insufficient permissions');
    });

    it("⚠️ generic red mesajı enumeration ORACLE'ı yaratmıyor", async () => {
      // Sunucu "bulunamadı / süresi dolmuş / zaten kullanılmış" ayrımını
      // BİLEREK yapmıyor — o ayrım saldırgana hangi kodların var olduğunu
      // söyler. İstemci de kendi tarafında ayrıntı ÜRETMEMELİ.
      (callFunction as jest.Mock).mockRejectedValueOnce({
        code: 'failed-precondition',
        message: 'Davet kodu geçersiz veya artık kullanılamıyor.',
      });

      const res = await acceptCaregiverInvite('7A1ECC', 'caregiver_user_789', 'Mehmet');
      expect(res.success).toBe(false);
      expect(res.error).toBe('Davet kodu geçersiz veya artık kullanılamıyor.');
      expect(res.error).not.toContain('süresi dolmuş');
      expect(res.error).not.toContain('bulunamadı');
      expect(res.error).not.toContain('zaten kullanılmış');
    });

    it('sunucuya ulaşılamadığında ağ hatası olarak bildiriliyor', async () => {
      (callFunction as jest.Mock).mockRejectedValueOnce({
        code: 'unavailable',
        message: 'network error',
      });

      const res = await acceptCaregiverInvite('7A1ECC', 'caregiver_user_789', 'Mehmet');
      expect(res.success).toBe(false);
      expect(res.error).toContain('Sunucuya ulaşılamadı');
    });
  });

  // Y3 — ilişki taşıma artık SUNUCUDA; istemci ilişki dokümanı YAZMAZ.
  describe('migrateCaregiverRelationshipIds', () => {
    it("sunucu callable'ını çağırır ve istemciden Firestore'a İLİŞKİ YAZMAZ", async () => {
      (callFunction as jest.Mock).mockResolvedValueOnce({ migrated: 2, failed: 0 });

      const result = await migrateCaregiverRelationshipIds('patient-1');

      expect(callFunction).toHaveBeenCalledWith('migrateCaregiverRelationshipIds', {});
      expect(result).toEqual({ migrated: 2, failed: 0 });
      // Eski davranış: setDoc(yeni kimlik) + deleteDoc(eski). Artık hiçbiri.
      expect(setDoc).not.toHaveBeenCalled();
      expect(deleteDoc).not.toHaveBeenCalled();
    });

    it('misafir / boş kullanıcıda sunucuya gitmez', async () => {
      expect(await migrateCaregiverRelationshipIds('')).toEqual({ migrated: 0, failed: 0 });
      expect(await migrateCaregiverRelationshipIds('guest_local_user')).toEqual({
        migrated: 0,
        failed: 0,
      });
      expect(callFunction).not.toHaveBeenCalled();
    });

    it('sunucu hatasını yutar (oturum açılışını bozmaz) ve 0/0 döner', async () => {
      (callFunction as jest.Mock).mockRejectedValueOnce(new Error('unavailable'));

      await expect(migrateCaregiverRelationshipIds('patient-1')).resolves.toEqual({
        migrated: 0,
        failed: 0,
      });
    });
  });

  // Y4 — sunucuyla kurulmuş (iç içe `permissions`) ilişkiler arayüzde doğru okunur.
  describe('izin şeması okuma (iç içe + üst düzey)', () => {
    const snapOf = (docs: Array<{ id: string; data: Record<string, unknown> }>) => ({
      docs: docs.map(d => ({ id: d.id, data: () => d.data })),
      empty: docs.length === 0,
      forEach(cb: (d: unknown) => void) {
        this.docs.forEach(cb);
      },
    });

    it('getCaregivers: yalnızca iç içe izin taşıyan ilişkide üst düzey bayraklar dolu gelir', async () => {
      (getDocs as jest.Mock).mockResolvedValueOnce(
        snapOf([
          {
            id: 'p1__c1',
            data: {
              patientId: 'p1',
              caregiverId: 'c1',
              status: 'active',
              permissions: { canViewSchedule: false, canViewHistory: true, canReceiveAlerts: true },
            },
          },
        ])
      );

      const [rel] = await getCaregivers('p1');

      expect(rel.id).toBe('p1__c1');
      expect(rel.canViewSchedule).toBe(false);
      expect(rel.canViewHistory).toBe(true);
      expect(rel.canReceiveAlerts).toBe(true);
    });

    it('getPatientsForCaregiver: bakıcı tarafı da çözülmüş izinleri görür', async () => {
      (getDocs as jest.Mock).mockResolvedValueOnce(
        snapOf([
          {
            id: 'p1__c1',
            data: {
              patientId: 'p1',
              caregiverId: 'c1',
              status: 'active',
              patientName: 'Ayşe',
              permissions: {
                canViewSchedule: true,
                canViewHistory: false,
                canReceiveAlerts: false,
              },
            },
          },
        ])
      );

      const [patient] = await getPatientsForCaregiver('c1');

      expect(patient.canViewSchedule).toBe(true);
      expect(patient.canViewHistory).toBe(false);
      expect(patient.canReceiveAlerts).toBe(false);
    });
  });

  describe('subscribeToPatientsForCaregiver', () => {
    it('creates onSnapshot listener with caregiverId query', () => {
      const { onSnapshot } = require('firebase/firestore');
      const { subscribeToPatientsForCaregiver } = require('../../services/caregiverService');
      const callback = jest.fn();

      const unsub = subscribeToPatientsForCaregiver('caregiver_123', callback);
      expect(onSnapshot).toHaveBeenCalled();
      expect(typeof unsub).toBe('function');
    });
  });

  describe('sendEmergencySosToCaregivers', () => {
    it('returns error if patient has no active caregivers', async () => {
      const { getDocs } = require('firebase/firestore');
      const { sendEmergencySosToCaregivers } = require('../../services/caregiverService');
      (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] });

      const res = await sendEmergencySosToCaregivers('patient_1', 'Enes');
      expect(res.success).toBe(false);
      expect(res.error).toContain('Kayıtlı ve aktif bir bakıcı bulunamadı');
    });

    it('successfully sends SOS alert to active caregivers', async () => {
      const { getDocs } = require('firebase/firestore');
      const { sendEmergencySosToCaregivers } = require('../../services/caregiverService');
      (getDocs as jest.Mock).mockResolvedValueOnce({
        docs: [
          {
            id: 'rel_1',
            data: () => ({
              patientId: 'patient_1',
              patientName: 'Enes',
              caregiverId: 'caregiver_99',
              status: 'active',
              caregiverFcmToken: 'ExponentPushToken[mock]',
            }),
          },
        ],
        forEach(cb: any) {
          this.docs.forEach(cb);
        },
      });

      const res = await sendEmergencySosToCaregivers('patient_1', 'Enes', 'Yardım lütfen!');
      expect(res.success).toBe(true);
      expect(res.sentCount).toBe(1);
    });

    describe('ulaştığı doğrulanamayan SOS başarı sayılmaz', () => {
      const { sendEmergencySosToCaregivers } = require('../../services/caregiverService');
      const relationships = (...caregiverIds: string[]) => ({
        docs: caregiverIds.map(caregiverId => ({
          id: `patient_1__${caregiverId}`,
          data: () => ({ patientId: 'patient_1', caregiverId, status: 'active' }),
        })),
      });
      const denied = () =>
        Promise.reject(Object.assign(new Error('denied'), { code: 'permission-denied' }));
      /** Yazma sonucunu hedef yola göre belirler (`doc` yolu metin olarak döner). */
      const writesResolveBy = (outcome: (path: string) => Promise<void>) => {
        (doc as jest.Mock).mockImplementation((_db, ...segments: string[]) => segments.join('/'));
        (setDoc as jest.Mock).mockImplementation((path: string) => outcome(path));
      };

      beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
      });

      afterEach(() => {
        jest.useRealTimers();
        (doc as jest.Mock).mockReset();
        (setDoc as jest.Mock).mockReset().mockResolvedValue(undefined);
        (console.warn as jest.Mock).mockRestore();
      });

      it('bütün yazmalar reddedilirse başarısız döner', async () => {
        (getDocs as jest.Mock).mockResolvedValueOnce(relationships('cg_1', 'cg_2'));
        writesResolveBy(denied);

        const res = await sendEmergencySosToCaregivers('patient_1', 'Enes');
        expect(res).toMatchObject({ success: false, sentCount: 0, reason: 'unconfirmed' });
      });

      it('yalnız gerçekten yazılan bakıcıyı sayar', async () => {
        (getDocs as jest.Mock).mockResolvedValueOnce(relationships('cg_1', 'cg_2'));
        writesResolveBy(path => (path.includes('cg_2') ? denied() : Promise.resolve()));

        const res = await sendEmergencySosToCaregivers('patient_1', 'Enes');
        expect(res).toMatchObject({ success: true, sentCount: 1 });
      });

      it('aynı bakıcının iki ilişki belgesi varsa bir kez sayar', async () => {
        (getDocs as jest.Mock).mockResolvedValueOnce(relationships('cg_1', 'cg_1'));

        const res = await sendEmergencySosToCaregivers('patient_1', 'Enes');
        expect(res).toMatchObject({ success: true, sentCount: 1 });
      });

      it('bağlantı koparsa (yazma sözü çözülmezse) askıda kalmaz', async () => {
        (getDocs as jest.Mock).mockResolvedValueOnce(relationships('cg_1'));
        writesResolveBy(() => new Promise(() => {}));
        jest.useFakeTimers();

        const onSettled = jest.fn();
        sendEmergencySosToCaregivers('patient_1', 'Enes').then(onSettled);
        await jest.advanceTimersByTimeAsync(20_000);

        expect(onSettled).toHaveBeenCalledWith(
          expect.objectContaining({ success: false, reason: 'unconfirmed' })
        );
      });

      it('hasta kimliğiyle liste okunamazsa oturum kimliğiyle yeniden dener', async () => {
        const { auth } = require('../../config/firebase');
        const previousUser = auth.currentUser;
        auth.currentUser = { uid: 'oturum_1' };
        (getDocs as jest.Mock)
          .mockImplementationOnce(denied)
          .mockResolvedValueOnce(relationships('cg_1'));

        const res = await sendEmergencySosToCaregivers('patient_1', 'Enes');
        auth.currentUser = previousUser;
        expect(res).toMatchObject({ success: true, sentCount: 1 });
      });

      it('çevrimdışıyken "bakıcınız yok" demez: SDK önbellekten boş liste döner', async () => {
        (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [], metadata: { fromCache: true } });

        const res = await sendEmergencySosToCaregivers('patient_1', 'Enes');
        expect(res).toMatchObject({ success: false, reason: 'unconfirmed' });
        expect(res.error).toBeUndefined();
      });
    });
  });

  describe('updateCaregiverFcmToken', () => {
    it('cihazı "program değişti" mesajını anlıyor diye işaretler (sunucu eski sürümlere göndermez)', async () => {
      const token = 'fcm-token_0123456789:abc';
      (getDocs as jest.Mock).mockResolvedValueOnce({ docs: [] });
      await updateCaregiverFcmToken('bakici', token);
      expect((setDoc as jest.Mock).mock.lastCall![1]).toMatchObject({
        caregiverFcmToken: token,
        scheduleSyncToken: token,
      });
    });
  });

  describe('phone number management', () => {
    const {
      updateUserPhoneNumber,
      getPatientPhoneNumber,
    } = require('../../services/caregiverService');

    it('rejects invalid phone number formats', async () => {
      const res = await updateUserPhoneNumber('user_123', 'invalid-phone');
      expect(res.success).toBe(false);
      expect(res.error).toContain('Lütfen geçerli bir telefon numarası giriniz');
    });

    it('updates user phone number with formatted output and saves to firestore', async () => {
      const res = await updateUserPhoneNumber('user_123', '05551234567');
      expect(res.success).toBe(true);
      expect(res.formatted).toBe('+90 555 123 45 67');
      expect(setDoc).toHaveBeenCalledWith(
        undefined,
        expect.objectContaining({
          phoneNumber: '05551234567',
          formattedPhoneNumber: '+90 555 123 45 67',
        }),
        { merge: true }
      );
    });

    it('fetches patient phone number from user document', async () => {
      (getDoc as jest.Mock).mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ phoneNumber: '05559876543' }),
      });

      const phone = await getPatientPhoneNumber('patient_99');
      expect(phone).toBe('05559876543');
    });
  });

  // Bakıcı kayıtlarının gün bilgisi — ayrıntı: domain/caregiverLog.ts.
  describe('bakıcı doz kaydı — günlü yazım ve doz başına sayım', () => {
    const {
      logMedicineTakenByCaregiver,
      sendRemoteReminderToPatient,
      getPatientFullSchedule,
    } = require('../../services/caregiverService');
    const { completeScheduledTime, getLocalDateKey } = require('../../domain/doseLog');

    it('scheduledTime GÜNLÜ yerel metin, takenAt ile AYNI andan; reminderTimeId + medicineId yazılır', async () => {
      const res = await logMedicineTakenByCaregiver(
        'patient_1',
        'Aspirin',
        '23:30',
        'med-1',
        'rt-night'
      );
      expect(res.success).toBe(true);

      const written = (setDoc as jest.Mock).mock.calls[0][1];
      expect(written).toMatchObject({
        medicineId: 'med-1',
        medicineName: 'Aspirin',
        reminderTimeId: 'rt-night',
        status: 'taken',
        source: 'caregiver_action',
      });
      expect(written.scheduledTime).toMatch(/^\d{4}-\d{2}-\d{2}T23:30:00$/);
      // Gün, takenAt anından 12 saat kuralıyla — hasta tarafı aynı kuralı uygular.
      expect(written.scheduledTime).toBe(
        completeScheduledTime('23:30', null, new Date(written.takenAt))
      );
    });

    it('reminderTimeId verilmezse alan HİÇ yazılmaz; saat yoksa uydurma saat yazılmaz', async () => {
      await logMedicineTakenByCaregiver('patient_1', 'Aspirin', '');
      const written = (setDoc as jest.Mock).mock.calls[0][1];
      expect(written).not.toHaveProperty('reminderTimeId');
      expect(written.scheduledTime).toBe('');
      expect(written.medicineId).toBe('');
    });

    it('uzak hatırlatma: reminderTimeId taşınır, scheduledTime eski sürümler için HH:mm kalır', async () => {
      await sendRemoteReminderToPatient({
        patientId: 'patient_1',
        caregiverId: 'cg_1',
        caregiverName: 'Ayşe',
        medicineId: 'med-1',
        medicineName: 'Aspirin',
        scheduledTime: '08:00',
        reminderTimeId: 'rt-am',
      });
      const written = (setDoc as jest.Mock).mock.calls[0][1];
      expect(written).toMatchObject({ scheduledTime: '08:00', reminderTimeId: 'rt-am' });
      expect(Number.isNaN(new Date(written.createdAt).getTime())).toBe(false);
    });

    it('aynı doz için bakıcı kaydı + hasta köprü kaydı → tamamlanan doz BİR kez sayılır', async () => {
      const today = getLocalDateKey(new Date());
      const docs = (rows: Array<Record<string, unknown>>) => ({
        docs: rows.map(row => ({ id: row.id, data: () => row })),
      });
      (getDocs as jest.Mock)
        .mockResolvedValueOnce(docs([{ id: 'med-1', name: 'Aspirin' }]))
        .mockResolvedValueOnce(
          docs([
            { id: 'rt-am', medicineId: 'med-1', time: '08:00' },
            { id: 'rt-pm', medicineId: 'med-1', time: '20:00' },
          ])
        )
        .mockResolvedValueOnce(
          docs([
            {
              id: 'cg-1',
              medicineId: 'med-1',
              reminderTimeId: 'rt-am',
              scheduledTime: `${today}T08:00:00`,
              status: 'taken',
              source: 'caregiver_action',
            },
            {
              id: 'own-1',
              medicineId: 'med-1',
              reminderTimeId: 'rt-am',
              scheduledTime: `${today}T08:00:00`,
              status: 'taken',
            },
          ])
        );

      const schedule = await getPatientFullSchedule('patient_1');
      expect(schedule.todayCompletedCount).toBe(1);
      expect(schedule.todayTotalCount).toBe(2);
      expect(schedule.todayPercent).toBe(50);
    });
  });
});
