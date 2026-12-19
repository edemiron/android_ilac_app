import { shouldClearForUserChange } from '../../domain/sessionBoundary';

describe('shouldClearForUserChange', () => {
  it('ayni hesap: temizleme', () => {
    expect(
      shouldClearForUserChange({ previousUserId: 'A', persistedUserId: 'A', newUserId: 'A' })
    ).toBe(false);
  });

  it('oturum acikken baska hesap: temizle', () => {
    expect(
      shouldClearForUserChange({ previousUserId: 'A', persistedUserId: 'A', newUserId: 'B' })
    ).toBe(true);
  });

  it('ASIL REGRESYON: SOGUK ACILIS + diskteki userId baska hesap -> temizle', () => {
    expect(
      shouldClearForUserChange({ previousUserId: null, persistedUserId: 'A', newUserId: 'B' })
    ).toBe(true);
  });

  it('soguk acilis, ayni hesap: temizleme', () => {
    expect(
      shouldClearForUserChange({ previousUserId: null, persistedUserId: 'A', newUserId: 'A' })
    ).toBe(false);
  });

  it('ilk kurulum (diskte userId yok): temizleme', () => {
    expect(
      shouldClearForUserChange({ previousUserId: null, persistedUserId: null, newUserId: 'A' })
    ).toBe(false);
    expect(
      shouldClearForUserChange({ previousUserId: null, persistedUserId: undefined, newUserId: 'A' })
    ).toBe(false);
  });

  it('misafirken girilen veri ilk hesaba tasinir: soguk acilista temizleme', () => {
    expect(
      shouldClearForUserChange({
        previousUserId: null,
        persistedUserId: 'guest_local_user',
        newUserId: 'A',
      })
    ).toBe(false);
  });

  it('AYNI OTURUMDA misafirden hesaba gecis: temizle (mevcut davranis, sessionBoundary.ts yorumu)', () => {
    expect(
      shouldClearForUserChange({
        previousUserId: 'guest_local_user',
        persistedUserId: 'guest_local_user',
        newUserId: 'A',
      })
    ).toBe(true);
  });
});
