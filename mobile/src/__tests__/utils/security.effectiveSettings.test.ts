/**
 * resolveEffectiveSecuritySettings — kilit kapisinin okudugu ayarlar.
 *
 * Iki hatayi sabitler (gerekce: utils/security.ts icindeki fonksiyon yorumu):
 *   1. Ayar kaydi yok ama PIN var -> kapi KAPALI olmali (eskiden acikti).
 *   2. Kayit PIN istiyor ama PIN yok -> kullanici kilitlenmemeli.
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { resolveEffectiveSecuritySettings, saveSecuritySettings } from '../../utils/security';

const PIN_HASH_KEY = 'security.pin.hash';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('resolveEffectiveSecuritySettings', () => {
  it('kayit yok, PIN yok -> null (guvenlik kapali)', async () => {
    expect(await resolveEffectiveSecuritySettings()).toBeNull();
  });

  it('kayit YOK ama PIN VAR -> PIN zorunlu (fail-closed)', async () => {
    await SecureStore.setItemAsync(PIN_HASH_KEY, 'hash');

    expect(await resolveEffectiveSecuritySettings()).toEqual({
      securityEnabled: true,
      securityType: 'pin',
      biometricsEnabled: false,
      lockTimeout: 0,
    });
  });

  it('kayit bozuk ama PIN var -> yine PIN zorunlu', async () => {
    await AsyncStorage.setItem('@security_settings', '{bozuk');
    await SecureStore.setItemAsync(PIN_HASH_KEY, 'hash');

    const effective = await resolveEffectiveSecuritySettings();

    expect(effective?.securityEnabled).toBe(true);
    expect(effective?.securityType).toBe('pin');
  });

  it('kullanici guvenligi ACIKCA kapattiysa PIN olsa bile kapali kalir', async () => {
    await SecureStore.setItemAsync(PIN_HASH_KEY, 'hash');
    await saveSecuritySettings({
      securityEnabled: false,
      securityType: 'pin',
      biometricsEnabled: false,
      lockTimeout: 5,
    });

    expect((await resolveEffectiveSecuritySettings())?.securityEnabled).toBe(false);
  });

  it('kayit PIN istiyor ama PIN silinmis -> kilitlenme yok, guvenlik kapali', async () => {
    await saveSecuritySettings({
      securityEnabled: true,
      securityType: 'pin',
      biometricsEnabled: false,
      lockTimeout: 0,
    });

    expect(await resolveEffectiveSecuritySettings()).toMatchObject({
      securityEnabled: false,
      securityType: 'none',
    });
  });

  it('`both` + PIN silinmis -> yalnizca biyometrik', async () => {
    await saveSecuritySettings({
      securityEnabled: true,
      securityType: 'both',
      biometricsEnabled: true,
      lockTimeout: 0,
    });

    expect(await resolveEffectiveSecuritySettings()).toMatchObject({
      securityEnabled: true,
      securityType: 'biometric',
    });
  });

  // Cikis yapilinca store sifirlanir ama PIN kalir; kullanici kilidi yeniden actiginda eski surum
  // kayda `none` yaziyordu: ekran "acik" diyor, uygulama PIN sormuyordu.
  it('kayit acik, yontem "none" ama PIN var -> PIN sorulur', async () => {
    await SecureStore.setItemAsync(PIN_HASH_KEY, 'hash');
    await saveSecuritySettings({
      securityEnabled: true,
      securityType: 'none',
      biometricsEnabled: false,
      lockTimeout: 5,
    });

    expect(await resolveEffectiveSecuritySettings()).toEqual({
      securityEnabled: true,
      securityType: 'pin',
      biometricsEnabled: false,
      lockTimeout: 5,
    });
  });

  it('kayit acik, yontem "none" ve PIN yok -> kapali (sorulacak bir sey yok)', async () => {
    await saveSecuritySettings({
      securityEnabled: true,
      securityType: 'none',
      biometricsEnabled: false,
      lockTimeout: 0,
    });

    expect((await resolveEffectiveSecuritySettings())?.securityEnabled).toBe(false);
  });

  it('gecerli kayit + PIN -> kayit aynen doner', async () => {
    const stored = {
      securityEnabled: true,
      securityType: 'pin' as const,
      biometricsEnabled: false,
      lockTimeout: 15,
    };
    await SecureStore.setItemAsync(PIN_HASH_KEY, 'hash');
    await saveSecuritySettings(stored);

    expect(await resolveEffectiveSecuritySettings()).toEqual(stored);
  });
});
