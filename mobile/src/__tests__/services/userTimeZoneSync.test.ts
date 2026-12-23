/**
 * `services/userTimeZoneSync.ts` — cihaz saat dilimini `users/{uid}.timeZone`a yazma.
 * Yalnız değişince yazılır; ağ hatası sessizdir (yeniden denenir).
 */

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db: unknown, ...path: string[]) => ({ path: path.join('/') })),
  setDoc: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../config/firebase', () => ({ db: {} }));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('../../domain/timeZone', () => ({
  ...jest.requireActual('../../domain/timeZone'),
  getDeviceTimeZone: jest.fn(),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { setDoc } from 'firebase/firestore';
import { getDeviceTimeZone } from '../../domain/timeZone';
import { syncUserTimeZone } from '../../services/userTimeZoneSync';

const mockZone = getDeviceTimeZone as jest.Mock;

describe('syncUserTimeZone', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    (setDoc as jest.Mock).mockResolvedValue(undefined);
    await AsyncStorage.clear();
    mockZone.mockReturnValue('Europe/Istanbul');
  });

  it('ilk kez: users/{uid} belgesine YALNIZ timeZone alanını birleştirerek yazar', async () => {
    await expect(syncUserTimeZone('uid-1')).resolves.toBe(true);
    expect(setDoc).toHaveBeenCalledTimes(1);
    expect(setDoc).toHaveBeenCalledWith(
      { path: 'users/uid-1' },
      { timeZone: 'Europe/Istanbul' },
      {
        merge: true,
      }
    );
  });

  it('değişmediyse ağa HİÇ gitmez', async () => {
    await syncUserTimeZone('uid-1');
    (setDoc as jest.Mock).mockClear();

    await expect(syncUserTimeZone('uid-1')).resolves.toBe(false);
    expect(setDoc).not.toHaveBeenCalled();
  });

  it('saat dilimi değişince (seyahat) yeniden yazar', async () => {
    await syncUserTimeZone('uid-1');
    mockZone.mockReturnValue('America/New_York');

    await expect(syncUserTimeZone('uid-1')).resolves.toBe(true);
    expect(setDoc).toHaveBeenLastCalledWith(
      { path: 'users/uid-1' },
      { timeZone: 'America/New_York' },
      { merge: true }
    );
  });

  it('kullanıcı başına ayrı önbellek: başka hesap yeniden yazar', async () => {
    await syncUserTimeZone('uid-1');
    await expect(syncUserTimeZone('uid-2')).resolves.toBe(true);
    expect(setDoc).toHaveBeenCalledTimes(2);
  });

  it('ağ/izin hatası SESSİZ: fırlatmaz, önbellek güncellenmez, sonraki çağrıda yeniden dener', async () => {
    (setDoc as jest.Mock).mockRejectedValueOnce(new Error('unavailable'));

    await expect(syncUserTimeZone('uid-1')).resolves.toBe(false);
    await expect(syncUserTimeZone('uid-1')).resolves.toBe(true);
    expect(setDoc).toHaveBeenCalledTimes(2);
  });

  it('eşzamanlı iki çağrı (açılış + ön plana dönüş) tek yazım yapar', async () => {
    const results = await Promise.all([syncUserTimeZone('uid-1'), syncUserTimeZone('uid-1')]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(setDoc).toHaveBeenCalledTimes(1);
  });

  it.each([null, undefined, '', 'guest_local_user'])('uid %p için yazmaz', async uid => {
    await expect(syncUserTimeZone(uid)).resolves.toBe(false);
    expect(setDoc).not.toHaveBeenCalled();
  });

  it('cihaz saat dilimi belirlenemezse yazmaz', async () => {
    mockZone.mockReturnValue(null);
    await expect(syncUserTimeZone('uid-1')).resolves.toBe(false);
    expect(setDoc).not.toHaveBeenCalled();
  });
});
