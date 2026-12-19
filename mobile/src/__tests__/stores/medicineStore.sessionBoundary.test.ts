/**
 * Hesap/oturum siniri: `clearAllData` yalniz ilac store'unu degil, TUM
 * kullaniciya ozel saglik verisini BELLEKTEN de temizlemeli.
 *
 * Kilitlenen hata: `clearAllData` AsyncStorage anahtarlarini siliyordu ama
 * `medicalIdStore` / `symptomStore` bellekte (ve acik ekranlarda) duruyor,
 * `outboxStore`un bellek onbellegi de sifirlanmiyordu. A hesabindan cikis
 * yapip B ile girince A'nin tibbi kimligi (kan grubu, alerjiler, acil
 * kisiler), semptom/vital kayitlari ve bekleyen doz kayitlari B altinda
 * gorunuyor/teslim ediliyordu.
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('../../services/widgetService', () => ({
  updateWidgetData: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('react-native/Libraries/BatchedBridge/NativeModules', () => ({
  WidgetDataModule: { updateData: jest.fn().mockResolvedValue(undefined) },
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('../../services/firestoreSync', () => ({
  uploadAllDataToCloud: jest.fn().mockResolvedValue(undefined),
  downloadAllDataFromCloud: jest.fn().mockResolvedValue(null),
  saveMedicineToCloud: jest.fn().mockResolvedValue(undefined),
  deleteMedicineFromCloud: jest.fn().mockResolvedValue(undefined),
  saveMedicineLogToCloud: jest.fn().mockResolvedValue(undefined),
  syncSettingsToCloud: jest.fn().mockResolvedValue(undefined),
  syncDeletionsToCloud: jest.fn().mockResolvedValue(undefined),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMedicineStore, waitForMedicineStoreHydration } from '../../stores/medicineStore';
import { useMedicalIdStore } from '../../stores/medicalIdStore';
import { useSymptomStore } from '../../stores/symptomStore';
import {
  OUTBOX_STORAGE_KEY,
  __resetOutboxCacheForTests,
  enqueueOutbox,
  getOutboxSize,
} from '../../utils/outboxStore';

describe('clearAllData — hesap sinirinda TUM kullaniciya ozel veri temizlenir', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    __resetOutboxCacheForTests();
  });

  const aKullanicisiniKur = async () => {
    useMedicalIdStore.getState().updateMedicalId({
      fullName: 'A Kullanicisi',
      bloodType: 'AB-',
      allergies: ['penisilin'],
    });
    useMedicalIdStore.getState().addEmergencyContact({
      name: 'A Yakini',
      relationship: 'es',
      phone: '+905550000000',
    });
    useSymptomStore.getState().addSymptomLog({ type: 'blood_pressure', systolic: 180 });
    await enqueueOutbox('medicineLog', 'log-A', { userId: 'A', status: 'taken' });
  };

  it("ASIL REGRESYON: A'nin tibbi kimligi B hesabinda gorunmez", async () => {
    await aKullanicisiniKur();
    expect(useMedicalIdStore.getState().data.fullName).toBe('A Kullanicisi');

    await useMedicineStore.getState().clearAllData();

    const { data } = useMedicalIdStore.getState();
    expect(data.fullName).toBe('');
    expect(data.bloodType).toBe('unknown');
    expect(data.allergies).toEqual([]);
    expect(data.emergencyContacts).toEqual([]);
  });

  it('semptom/vital kayitlari bellekten temizlenir', async () => {
    await aKullanicisiniKur();

    await useMedicineStore.getState().clearAllData();

    expect(useSymptomStore.getState().logs).toEqual([]);
  });

  it('bekleyen outbox girisleri (saglik verisi) bellekten ve diskten temizlenir', async () => {
    await aKullanicisiniKur();
    expect(await getOutboxSize()).toBe(1);

    await useMedicineStore.getState().clearAllData();

    expect(await getOutboxSize()).toBe(0);
    expect(await AsyncStorage.getItem(OUTBOX_STORAGE_KEY)).toBeNull();
  });

  it('temizlik sonrasi persist edilmis kopya da bos (yeniden acilista A geri gelmez)', async () => {
    await aKullanicisiniKur();

    await useMedicineStore.getState().clearAllData();
    // persist yazimlari asenkron; kuyrugun bosalmasini bekle.
    await new Promise(resolve => setTimeout(resolve, 0));

    // Diskteki kopyada A'nin kimligi KALMAMALI. (`clearAllData` anahtari
    // siler, yani `raw` null olur; eski test `if (raw)` icinde oldugu icin bu
    // durumda HICBIR SEYI dogrulamadan geciyordu.)
    const raw = await AsyncStorage.getItem('ilac_medical_id_v1');
    expect(raw ?? '').not.toContain('A Kullanicisi');

    // Uygulama yeniden acilirsa (diskten hidrasyon) store bos gelmeli.
    await useMedicalIdStore.persist.rehydrate();
    const { data } = useMedicalIdStore.getState();
    expect(data.fullName).toBe('');
    expect(data.emergencyContacts).toEqual([]);
  });
});

describe('waitForMedicineStoreHydration', () => {
  it('hidrasyon bittiyse (veya zaman asiminda) coker/asili kalmadan doner', async () => {
    await expect(waitForMedicineStoreHydration(50)).resolves.toBeUndefined();
  });

  it('hidrasyon bitmediyse zaman asimiyla doner (giris bloklanmaz)', async () => {
    const spy = jest.spyOn(useMedicineStore.persist, 'hasHydrated').mockReturnValue(false);
    const unsubscribe = jest.fn();
    const finishSpy = jest
      .spyOn(useMedicineStore.persist, 'onFinishHydration')
      .mockReturnValue(unsubscribe);

    await expect(waitForMedicineStoreHydration(20)).resolves.toBeUndefined();
    expect(unsubscribe).toHaveBeenCalled();

    spy.mockRestore();
    finishSpy.mockRestore();
  });
});
