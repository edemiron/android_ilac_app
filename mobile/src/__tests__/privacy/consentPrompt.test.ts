/* global setImmediate */
/**
 * Rıza sorma akışı: soran kod karardan önce ilerlemez, karar yoksa iş yapılmaz.
 */
import {
  closeConsentPrompt,
  requestConsent,
  useConsentPromptStore,
} from '../../services/consentPrompt';
import {
  __reloadConsentsForTests,
  setActiveConsentUser,
  useConsentStore,
} from '../../stores/consentStore';
import { grantConsent } from '../helpers/consent';

const openKind = () => useConsentPromptStore.getState().kind;
const flush = () => new Promise(resolve => setImmediate(resolve));

describe('requestConsent', () => {
  beforeEach(() => {
    closeConsentPrompt(false);
    __reloadConsentsForTests();
    setActiveConsentUser('test-user');
  });

  it('rıza varsa pencere açmadan izin verir', async () => {
    grantConsent('ai');
    expect(await requestConsent('ai')).toBe(true);
    expect(openKind()).toBeNull();
  });

  it('rıza yoksa pencereyi açar ve karara kadar bekler', async () => {
    let settled: boolean | null = null;
    void requestConsent('ai').then(ok => {
      settled = ok;
    });
    await flush();
    expect(openKind()).toBe('ai');
    expect(settled).toBeNull();

    closeConsentPrompt(true);
    await flush();
    expect(settled).toBe(true);
    expect(openKind()).toBeNull();
  });

  it('pencere karar verilmeden kapanırsa iş yapılmaz ve karar KAYDEDİLMEZ', async () => {
    const answer = requestConsent('ai');
    await flush();
    closeConsentPrompt(false);
    expect(await answer).toBe(false);
    expect(useConsentStore.getState().record).toBeNull();
  });

  it('iki kez basmak tek pencere açar, ikisi de aynı kararı alır', async () => {
    const answers = [requestConsent('ai'), requestConsent('ai')];
    await flush();
    closeConsentPrompt(true);
    expect(await Promise.all(answers)).toEqual([true, true]);
  });

  it('başka konu sorulursa önceki bekleyen iş izinsiz sayılır', async () => {
    const first = requestConsent('ai');
    await flush();
    const second = requestConsent('cloudSync');
    expect(await first).toBe(false);
    expect(openKind()).toBe('cloudSync');
    closeConsentPrompt(true);
    expect(await second).toBe(true);
  });

  it('misafire eşitleme sorulmaz; oturum yokken hiçbir şey sorulmaz', async () => {
    setActiveConsentUser('guest_local_user');
    expect(await requestConsent('cloudSync')).toBe(false);
    setActiveConsentUser(null);
    expect(await requestConsent('ai')).toBe(false);
    expect(openKind()).toBeNull();
  });
});
