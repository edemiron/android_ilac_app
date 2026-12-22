import { withTimeout } from '../../utils/withTimeout';

describe('withTimeout', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('süre dolmadan çözülen sözün değerini döndürür ve zamanlayıcı bırakmaz', async () => {
    await expect(withTimeout(Promise.resolve('tamam'), 1000, 'geç kaldı')).resolves.toBe('tamam');
    expect(jest.getTimerCount()).toBe(0);
  });

  it('sözün kendi hatasını aynen iletir', async () => {
    await expect(withTimeout(Promise.reject(new Error('red')), 1000, 'geç kaldı')).rejects.toThrow(
      'red'
    );
  });

  it('hiç çözülmeyen sözde süre dolunca reddeder', async () => {
    const result = withTimeout(new Promise(() => {}), 1000, 'geç kaldı');
    const assertion = expect(result).rejects.toThrow('geç kaldı');
    await jest.advanceTimersByTimeAsync(1000);
    await assertion;
  });
});
