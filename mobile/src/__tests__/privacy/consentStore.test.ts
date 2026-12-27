/**
 * Rıza kaydı — "kayıt yoksa/okunamazsa/başkasınınsa rıza YOK" sözleşmesi.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONSENT_TEXT_VERSION } from '../../config/legal';
import {
  CONSENT_STORAGE_KEY,
  __reloadConsentsForTests,
  getConsentStatus,
  isAiAllowed,
  isCloudSyncAllowed,
  loadConsents,
  resetConsents,
  setActiveConsentUser,
  setConsent,
  useConsentStore,
} from '../../stores/consentStore';

const stored = async () => JSON.parse((await AsyncStorage.getItem(CONSENT_STORAGE_KEY)) ?? 'null');

describe('consentStore', () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    await AsyncStorage.clear();
    __reloadConsentsForTests();
    setActiveConsentUser('user-a');
  });

  it('kayıt yokken iki konu da kararsızdır ve hiçbir şeye izin verilmez', async () => {
    await loadConsents();
    expect(getConsentStatus('ai', 'user-a')).toBe('undecided');
    expect(getConsentStatus('cloudSync', 'user-a')).toBe('undecided');
    expect(await isAiAllowed()).toBe(false);
    expect(await isCloudSyncAllowed('user-a')).toBe(false);
  });

  it('rızalar birbirinden AYRIDIR: birini vermek ötekini açmaz', async () => {
    await setConsent('ai', 'user-a', true);
    expect(await isAiAllowed()).toBe(true);
    expect(await isCloudSyncAllowed('user-a')).toBe(false);
  });

  it('karar, tarih ve metin sürümüyle diske yazılır ve yeniden açılışta okunur', async () => {
    await setConsent('cloudSync', 'user-a', true);
    const record = await stored();
    expect(record.userId).toBe('user-a');
    expect(record.decisions.cloudSync).toMatchObject({
      granted: true,
      textVersion: CONSENT_TEXT_VERSION.cloudSync,
    });
    expect(Number.isNaN(Date.parse(record.decisions.cloudSync.decidedAt))).toBe(false);

    __reloadConsentsForTests();
    expect(await isCloudSyncAllowed('user-a')).toBe(true);
  });

  it('geri alma hemen geçerlidir ve kalıcıdır', async () => {
    await setConsent('ai', 'user-a', true);
    const pending = setConsent('ai', 'user-a', false);
    // Diske yazılmasını beklemeden.
    expect(getConsentStatus('ai', 'user-a')).toBe('denied');
    await pending;
    __reloadConsentsForTests();
    await loadConsents();
    expect(getConsentStatus('ai', 'user-a')).toBe('denied');
  });

  it('rıza başka hesaba geçmez', async () => {
    await setConsent('cloudSync', 'user-a', true);
    await setConsent('ai', 'user-a', true);
    expect(await isCloudSyncAllowed('user-b')).toBe(false);
    setActiveConsentUser('user-b');
    expect(await isAiAllowed()).toBe(false);
  });

  it('yeni hesabın kararı eski hesabın kararlarını devralmaz', async () => {
    await setConsent('cloudSync', 'user-a', true);
    await setConsent('ai', 'user-b', true);
    expect(getConsentStatus('cloudSync', 'user-b')).toBe('undecided');
    expect(getConsentStatus('cloudSync', 'user-a')).toBe('undecided');
  });

  it('metin sürümü değiştiyse eski rıza sayılmaz, yeniden sorulur', async () => {
    await AsyncStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        userId: 'user-a',
        decisions: {
          ai: {
            granted: true,
            textVersion: CONSENT_TEXT_VERSION.ai - 1,
            decidedAt: '2026-01-01T00:00:00.000Z',
          },
        },
      })
    );
    await loadConsents();
    expect(getConsentStatus('ai', 'user-a')).toBe('undecided');
    expect(await isAiAllowed()).toBe(false);
  });

  it.each([
    ['bozuk JSON', '{'],
    ['yanlış şekil', JSON.stringify({ userId: 'user-a', decisions: { ai: { granted: 'evet' } } })],
    ['dizi', '[]'],
  ])('%s rıza sayılmaz', async (_ad, raw) => {
    await AsyncStorage.setItem(CONSENT_STORAGE_KEY, raw);
    expect(await isAiAllowed()).toBe(false);
    expect(getConsentStatus('ai', 'user-a')).toBe('undecided');
  });

  it('depo okunamazsa rıza yok sayılır, çağıran askıda kalmaz', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    expect(await isCloudSyncAllowed('user-a')).toBe(false);
    expect(useConsentStore.getState().isLoaded).toBe(true);
  });

  it('kaydedilemeyen rıza VERİLMİŞ sayılmaz', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(setConsent('ai', 'user-a', true)).rejects.toThrow('disk');
    expect(await isAiAllowed()).toBe(false);
  });

  it('kaydedilemeyen geri alma yine de bu oturumda geçerlidir ve hata bildirilir', async () => {
    await setConsent('ai', 'user-a', true);
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(setConsent('ai', 'user-a', false)).rejects.toThrow('disk');
    expect(await isAiAllowed()).toBe(false);
  });

  it('kaydedilemeyen geri alma, yeniden açılışta eski rızayı geri getirmez', async () => {
    await setConsent('cloudSync', 'user-a', true);
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    await expect(setConsent('cloudSync', 'user-a', false)).rejects.toThrow('disk');
    __reloadConsentsForTests();
    expect(await isCloudSyncAllowed('user-a')).toBe(false);
  });

  it('aynı anda verilen kararlar birbirini ezmez', async () => {
    await setConsent('cloudSync', 'user-a', true);
    await Promise.all([setConsent('ai', 'user-a', true), setConsent('cloudSync', 'user-a', false)]);
    expect(getConsentStatus('ai', 'user-a')).toBe('granted');
    expect(getConsentStatus('cloudSync', 'user-a')).toBe('denied');
    const record = await stored();
    expect(record.decisions.ai.granted).toBe(true);
    expect(record.decisions.cloudSync.granted).toBe(false);
  });

  it('misafir oturumunda bulut eşitlemesi rızayla bile açılmaz', async () => {
    await setConsent('cloudSync', 'guest_local_user', true);
    expect(await isCloudSyncAllowed('guest_local_user')).toBe(false);
    expect(await isCloudSyncAllowed(null)).toBe(false);
  });

  it('oturum bilinmiyorken yapay zekâ kapalıdır', async () => {
    await setConsent('ai', 'user-a', true);
    setActiveConsentUser(null);
    expect(await isAiAllowed()).toBe(false);
  });

  it('sıfırlama belleği ve diski temizler; süren yazma geri getiremez', async () => {
    const pending = setConsent('ai', 'user-a', true);
    await resetConsents();
    await pending.catch(() => undefined);
    expect(getConsentStatus('ai', 'user-a')).toBe('undecided');
    expect(await AsyncStorage.getItem(CONSENT_STORAGE_KEY)).toBeNull();
  });
});
