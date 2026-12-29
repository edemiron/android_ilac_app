/**
 * İlaçlarım ekranı bütünüyle: gerçek bileşenler ve gerçek kontrolcüyle çizilir; yalnız depo,
 * gezinme ve cihaza dokunan katmanlar taklit edilir.
 * Kural: toplu silme yalnız EKRANDA GÖRÜNEN ve SEÇİLEN ilaçlara dokunur.
 */
import type { ReactNode } from 'react';
import { addDays } from 'date-fns';
import { act, fireEvent, render, within } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import type { Medicine } from '../../../types';
import { createMedicine } from '../../helpers/factories';
import { flatStyle } from '../../helpers/kutuTestKit';

let mockFontScale = 1;
let mockLanguage = 'tr';
let mockSenior = false;
let mockBackHandlers: (() => boolean)[] = [];
let mockBlur: (() => void)[] = [];

jest.mock('react-native', () => {
  const { createElement } = require('react');
  const { reactNativeMock } = require('../../helpers/kutuTestKit');
  const base = reactNativeMock();
  return {
    ...base,
    // Gerçek TouchableOpacity erişilebilir öğedir; taklit de öyle çizilir.
    TouchableOpacity: (props: object) =>
      createElement('TouchableOpacity', { accessible: true, ...props }),
    Modal: ({ visible, children }: { visible: boolean; children: ReactNode }) =>
      visible ? children : null,
    AccessibilityInfo: { ...base.AccessibilityInfo, announceForAccessibility: jest.fn() },
    BackHandler: {
      addEventListener: (_event: string, handler: () => boolean) => {
        mockBackHandlers.push(handler);
        return { remove: () => (mockBackHandlers = mockBackHandlers.filter(h => h !== handler)) };
      },
    },
    PixelRatio: { getFontScale: () => 1, get: () => 1 },
    Dimensions: { get: () => ({ width: 390, height: 844, fontScale: 1, scale: 1 }) },
    useWindowDimensions: () => ({ width: 390, height: 844, fontScale: mockFontScale, scale: 1 }),
  };
});
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'SafeAreaView',
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../components/common/MotiPressable', () => ({
  MotiPressable: 'MotiPressable',
}));

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => {
  const { useEffect } = require('react');
  return {
    useNavigation: () => ({ navigate: mockNavigate }),
    useFocusEffect: (effect: () => void | (() => void)) =>
      useEffect(() => {
        const cleanup = effect();
        if (cleanup) mockBlur.push(cleanup);
        return cleanup;
      }, [effect]),
  };
});
jest.mock('../../../contexts/ThemeContext', () => {
  const { mockUseTheme } = require('../../helpers/themeMock');
  return {
    ...(jest.requireActual('../../../contexts/ThemeContext') as object),
    useTheme: () => mockUseTheme(),
  };
});
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: mockLanguage }),
}));
jest.mock('../../../hooks/useSeniorMode', () => ({ useSeniorMode: () => mockSenior }));
jest.mock('../../../stores/appLockStore', () => ({
  useAppLockStore: (select: (state: object) => unknown) =>
    select({ isLocked: false, isCovering: false }),
}));

const mockStore = {
  medicines: [] as Medicine[],
  times: {} as Record<string, string[]>,
  getReminderTimesForMedicine: (id: string) =>
    (mockStore.times[id] ?? []).map((time: string) => ({ time })),
  toggleMedicineActive: jest.fn(() => Promise.resolve()),
  deleteMedicine: jest.fn(() => Promise.resolve()),
};
jest.mock('../../../stores/medicineStore', () => ({ useMedicineStore: () => mockStore }));

import { getLocalDateKey } from '../../../domain/doseLog';
import MedicinesScreen from '../../../screens/MedicinesScreen';

const stock = (stockCount: number) => ({ stockEnabled: true, stockCount, stockUnit: 'tablet' });

const beloc = createMedicine({ id: 'beloc', name: 'Beloc', dosage: '50 mg', ...stock(24) });
const coraspin = createMedicine({
  id: 'coraspin',
  name: 'Coraspin',
  dosage: '100 mg',
  activeIngredients: ['Asetilsalisilik asit'],
  ...stock(4),
});
const parol = createMedicine({
  id: 'parol',
  name: 'Parol',
  dosage: '500 mg',
  isActive: false,
  ...stock(2),
});

const announced = () =>
  jest.mocked(AccessibilityInfo.announceForAccessibility).mock.calls.map(([text]) => text);

const deletedIds = () =>
  (mockStore.deleteMedicine.mock.calls as unknown as [string][]).map(([id]) => id).sort();

describe('İlaçlarım ekranı', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFontScale = 1;
    mockLanguage = 'tr';
    mockSenior = false;
    mockBackHandlers = [];
    mockBlur = [];
    mockStore.medicines = [beloc, coraspin, parol];
    mockStore.times = { beloc: ['08:00'], coraspin: ['13:00'], parol: ['09:00', '21:00'] };
  });

  const open = () => {
    const view = render(<MedicinesScreen />);
    const row = (name: string) => view.getByLabelText(new RegExp(`^${name}, `));
    return {
      ...view,
      row,
      hasRow: (name: string) => view.queryByLabelText(new RegExp(`^${name}, `)) !== null,
      press: (label: string) => fireEvent.press(view.getByLabelText(label)),
      filter: (label: string) => fireEvent.press(view.getByLabelText(new RegExp(`^${label}, \\d`))),
      search: (text: string) =>
        fireEvent.changeText(view.getByLabelText('İlaç adı ya da etken madde ara'), text),
    };
  };

  describe('satır', () => {
    it('okunan etiket ekranda yazanla aynı bilgiyi taşır', () => {
      const { row } = open();
      expect(row('Beloc').props.accessibilityLabel).toBe(
        'Beloc, 50 mg, Saat 08:00, 24 tablet kaldı'
      );
      expect(row('Coraspin').props.accessibilityLabel).toBe(
        'Coraspin, 100 mg, Saat 13:00, Stok azalıyor, 4 tablet kaldı'
      );
      expect(row('Parol').props.accessibilityLabel).toBe(
        'Parol, 500 mg, Saat 09:00, 21:00, Duraklatıldı, 2 tablet kaldı'
      );
    });

    it.each([
      ['tr', '4,67 tablet kaldı'],
      ['en', '4.67 tablet left'],
    ])('yarım dozdan kalan stoku dile göre yazar (%s)', (language, text) => {
      mockLanguage = language;
      mockStore.medicines = [{ ...coraspin, stockCount: 4.6667 }];
      const { row } = open();
      expect(within(row('Coraspin')).getByText(text)).toBeTruthy();
      expect(row('Coraspin').props.accessibilityLabel).toContain(text);
    });

    it('duraklatılan ilaç stok uyarısı vermez', () => {
      const { row } = open();
      expect(within(row('Parol')).queryByText('Stok azalıyor')).toBeNull();
    });

    it('biten stok yalnız süzgecin de saydığı ilaçta uyarıdır; duraklatılanda sayı yazar', () => {
      mockStore.medicines = [
        { ...coraspin, stockCount: 0 },
        { ...parol, stockCount: 0 },
      ];
      const { row, queryByLabelText } = open();
      expect(within(row('Coraspin')).getByText('Stok bitti')).toBeTruthy();
      expect(within(row('Parol')).queryByText('Stok bitti')).toBeNull();
      expect(within(row('Parol')).getByText('0 tablet kaldı')).toBeTruthy();
      expect(queryByLabelText('Stoku azalan, 1')).toBeTruthy();
    });

    it('bitiş tarihi geçen ilaç "devam eden" sayılmaz ve bittiği yazar', () => {
      const day = (offset: number) => getLocalDateKey(addDays(new Date(), offset));
      mockStore.medicines = [
        { ...beloc, endDate: day(0) },
        { ...coraspin, endDate: day(-1) },
      ];
      const { row, getByText, queryByLabelText, filter, hasRow } = open();
      expect(getByText('Tedavi süresi biten')).toBeTruthy();
      expect(within(row('Coraspin')).getByText('Tedavi süresi bitti')).toBeTruthy();
      expect(within(row('Coraspin')).getByText(/^Bitiş: \d{2}\.\d{2}\.\d{4}$/)).toBeTruthy();
      expect(within(row('Beloc')).queryByText('Tedavi süresi bitti')).toBeNull();
      expect(queryByLabelText('Devam eden, 1')).toBeTruthy();
      filter('Devam eden');
      expect([hasRow('Beloc'), hasRow('Coraspin')]).toEqual([true, false]);
    });

    it('her gün alınmayan ilacın günü yazar', () => {
      mockStore.medicines = [
        createMedicine({
          id: 'haftalik',
          name: 'Trexan',
          dosage: '2,5 mg',
          scheduleType: 'specific_days',
          specificDays: [1],
        }),
      ];
      mockStore.times = { haftalik: ['09:00'] };
      expect(open().getByText('Yalnız pazartesi')).toBeTruthy();
    });

    it('doz sayısı biriminden ayrılmaz', () => {
      // Kitaplık boşlukları normalde tekleştirir; burada ayrımı görmek için kapatılır.
      expect(open().getByText(/50\u00A0mg/, { normalizer: text => text })).toBeTruthy();
    });

    it('kaç gün yeteceğini söylemez: doz başına adet kayıtta yok', () => {
      expect(open().queryByText(/gün yeter/)).toBeNull();
    });

    it('dokununca düzenleme, üç noktayla eylem menüsü açılır', () => {
      const { row, press, getByText } = open();
      fireEvent.press(row('Beloc'));
      expect(mockNavigate).toHaveBeenCalledWith('AddMedicine', { medicineId: 'beloc' });

      press('Beloc seçenekleri');
      fireEvent.press(getByText('Tedaviyi duraklat'));
      expect(mockStore.toggleMedicineActive).toHaveBeenCalledWith('beloc');
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Beloc duraklatıldı');
    });

    it('menü açıkken eşitleme ilacı duraklatırsa menü yeni durumu gösterir', () => {
      const { press, rerender, queryByText } = open();
      press('Beloc seçenekleri');
      mockStore.medicines = [{ ...beloc, isActive: false }, coraspin, parol];
      rerender(<MedicinesScreen />);
      expect(queryByText('Tedaviyi duraklat')).toBeNull();
      expect(queryByText('Tedaviye devam et')).toBeTruthy();
    });
  });

  describe('arama ve süzgeç', () => {
    it('iki grup varsa başlık yazar, süzülünce yazmaz', () => {
      const { queryAllByText, filter } = open();
      expect(queryAllByText('Devam eden')).toHaveLength(1);
      expect(queryAllByText('Duraklatılan')).toHaveLength(1);
      filter('Duraklatılan');
      expect(queryAllByText('Duraklatılan')).toHaveLength(0);
    });

    it('seçili süzgece yeniden dokunmak süzgeci kaldırır', () => {
      const { filter, hasRow } = open();
      filter('Stoku azalan');
      expect([hasRow('Beloc'), hasRow('Coraspin'), hasRow('Parol')]).toEqual([false, true, false]);
      filter('Stoku azalan');
      expect([hasRow('Beloc'), hasRow('Coraspin'), hasRow('Parol')]).toEqual([true, true, true]);
    });

    it('etken maddeyle bulunan ilaç, neden çıktığını yazar', () => {
      const { search, getByText, hasRow } = open();
      search('salisilik');
      expect(getByText('Etken madde: Asetilsalisilik asit')).toBeTruthy();
      expect(hasRow('Beloc')).toBe(false);
    });

    it('sonuç yoksa açıklar ve tek dokunuşla hepsini geri getirir', () => {
      const { search, getByText, hasRow, press } = open();
      search('yok böyle');
      expect(
        getByText('"yok böyle" ile eşleşen ilaç yok. Adın bir kısmını ya da etken maddeyi deneyin.')
      ).toBeTruthy();
      press('Tüm ilaçları göster');
      expect(hasRow('Beloc')).toBe(true);
    });

    it('sonuç sayısı yazma durunca bir kez duyurulur, süzgeç kapalıyken duyurulmaz', () => {
      jest.useFakeTimers();
      try {
        const { search, filter } = open();
        search('par');
        act(() => void jest.advanceTimersByTime(300));
        search('parol');
        act(() => void jest.advanceTimersByTime(1000));
        expect(announced()).toEqual(['1 ilaç bulundu']);
        search('xyz');
        act(() => void jest.advanceTimersByTime(1000));
        search('');
        act(() => void jest.advanceTimersByTime(1000));
        expect(announced()).toEqual(['1 ilaç bulundu', 'İlaç bulunamadı']);
        filter('Duraklatılan');
        act(() => void jest.advanceTimersByTime(1000));
        expect(announced().pop()).toBe('1 ilaç bulundu');
      } finally {
        jest.useRealTimers();
      }
    });

    it('klavye açıkken listeye ilk dokunuş yutulmaz', () => {
      const { UNSAFE_getAllByType } = open();
      for (const scroll of UNSAFE_getAllByType('ScrollView' as never))
        expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    });
  });

  describe('seçim ve silme', () => {
    it('"Seç" boş seçimle başlar; silme düğmesi ilaç seçilene kadar kapalıdır', () => {
      const { press, row, getAllByText, getByLabelText } = open();
      press('Birden çok ilaç seç');
      expect(getAllByText('İlaç seçin')).toHaveLength(2);
      expect(row('Beloc').props.accessibilityRole).toBe('checkbox');
      expect(getByLabelText('İlaç seçin').props.disabled).toBe(true);

      fireEvent.press(row('Beloc'));
      expect(row('Beloc').props.accessibilityState).toEqual({ checked: true });
      expect(getByLabelText('1 ilacı sil').props.disabled).toBe(false);
    });

    it('seçimde uzun basmak da dokunmak gibi işaretler; tanımsız kalırsa RN ikinci dokunuş üretir', () => {
      const { row } = open();
      fireEvent(row('Beloc'), 'longPress');
      expect(row('Beloc').props.accessibilityState).toEqual({ checked: true });
      expect(row('Beloc').props.onLongPress).toBeDefined();
      fireEvent(row('Coraspin'), 'longPress');
      expect(row('Coraspin').props.accessibilityState).toEqual({ checked: true });
    });

    it('seçimin açıldığı, sayısı ve kapandığı duyurulur; TalkBack başlığı kendisi okumaz', () => {
      const { press, getByText } = open();
      press('Birden çok ilaç seç');
      fireEvent.press(getByText('Tümünü seç'));
      press('Vazgeç');
      expect(announced()).toEqual(['İlaç seçin', '3 seçildi', 'Seçim kapandı']);
    });

    it('süzgeç açıkken "Tümünü seç" yalnız görünenleri siler', () => {
      const { filter, press } = open();
      filter('Stoku azalan');
      press('Birden çok ilaç seç');
      press('Tümünü seç');
      press('1 ilacı sil');
      press('Evet, ilacı sil');
      expect(deletedIds()).toEqual(['coraspin']);
    });

    it('seçimden sonra süzgeç değişirse görünmeyen ilaç sayılmaz ve silinmez', () => {
      const { row, filter, press } = open();
      fireEvent(row('Beloc'), 'longPress');
      fireEvent.press(row('Coraspin'));
      filter('Stoku azalan');
      press('1 ilacı sil');
      press('Evet, ilacı sil');
      expect(deletedIds()).toEqual(['coraspin']);
    });

    it('arama değişince önceki seçim korunur', () => {
      const { row, search, press } = open();
      fireEvent(row('Beloc'), 'longPress');
      search('coras');
      fireEvent.press(row('Coraspin'));
      search('');
      press('2 ilacı sil');
      press('Evet, 2 ilacı sil');
      expect(deletedIds()).toEqual(['beloc', 'coraspin']);
    });

    it('silme onaysız olmaz; sonuç pencereyle değil duyuruyla bildirilir', () => {
      const { press, getByText, queryByText } = open();
      press('Beloc seçenekleri');
      fireEvent.press(getByText('İlacı sil'));
      expect(getByText('Beloc silinsin mi?')).toBeTruthy();
      expect(mockStore.deleteMedicine).not.toHaveBeenCalled();

      press('Vazgeç');
      expect(mockStore.deleteMedicine).not.toHaveBeenCalled();

      press('Beloc seçenekleri');
      fireEvent.press(getByText('İlacı sil'));
      press('Evet, ilacı sil');
      expect(deletedIds()).toEqual(['beloc']);
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Beloc silindi');
      expect(queryByText('Beloc silinsin mi?')).toBeNull();
    });

    it('onay beklerken eşitleme ilacı silerse pencere kapanır, yeniden silinmez', () => {
      const { press, rerender, getByText, queryByText } = open();
      press('Beloc seçenekleri');
      fireEvent.press(getByText('İlacı sil'));
      mockStore.medicines = [coraspin, parol];
      rerender(<MedicinesScreen />);
      expect(queryByText('Beloc silinsin mi?')).toBeNull();
      expect(mockStore.deleteMedicine).not.toHaveBeenCalled();
    });

    it('seçimdeyken bütün ilaçlar giderse seçim çubuğu boş ekranla birlikte kalmaz', () => {
      const { row, rerender, queryByLabelText, queryByText } = open();
      fireEvent(row('Beloc'), 'longPress');
      mockStore.medicines = [];
      rerender(<MedicinesScreen />);
      expect(queryByLabelText('Vazgeç')).toBeNull();
      expect(queryByText('İlk ilacınızı ekleyin')).toBeTruthy();
      expect(mockBackHandlers).toHaveLength(0);
    });

    it('geri tuşu yalnız seçim modunda yakalanır ve seçimi kapatır', () => {
      const { row, queryByText } = open();
      expect(mockBackHandlers).toHaveLength(0);
      fireEvent(row('Beloc'), 'longPress');
      expect(queryByText('1 seçildi')).toBeTruthy();
      act(() => {
        expect(mockBackHandlers[0]()).toBe(true);
      });
      expect(queryByText('1 seçildi')).toBeNull();
      expect(mockBackHandlers).toHaveLength(0);
    });

    it('ekrandan çıkınca (alarm açılınca) silme penceresi ve seçim kalmaz', () => {
      const { row, press, queryByText } = open();
      fireEvent(row('Beloc'), 'longPress');
      press('1 ilacı sil');
      expect(queryByText('Beloc silinsin mi?')).toBeTruthy();
      act(() => mockBlur.forEach(cleanup => cleanup()));
      expect(queryByText('Beloc silinsin mi?')).toBeNull();
      expect(queryByText('1 seçildi')).toBeNull();
    });
  });

  it('ilaç yokken arama ve "Seç" çizilmez, "İlaç ekle" ekleme ekranını açar', () => {
    mockStore.medicines = [];
    const { queryByLabelText, press } = open();
    expect(queryByLabelText('Birden çok ilaç seç')).toBeNull();
    expect(queryByLabelText('İlaç adı ya da etken madde ara')).toBeNull();
    press('İlaç ekle');
    expect(mockNavigate).toHaveBeenCalledWith('AddMedicine', {});
  });

  it('Kolay Mod adı büyütür, üç nokta düğmesi en az 56dp olur', () => {
    const nameSize = () => {
      const { getByText, getByLabelText, unmount } = open();
      const size = flatStyle(getByText(/^Beloc/).props.style).fontSize as number;
      const options = flatStyle(getByLabelText('Beloc seçenekleri').props.style);
      unmount();
      return { size, options };
    };
    const normal = nameSize();
    mockSenior = true;
    const senior = nameSize();
    expect(normal.options).toMatchObject({ width: 48, height: 48 });
    expect(senior.options).toMatchObject({ width: 56, height: 56 });
    expect(senior.size).toBeGreaterThan(normal.size);
  });

  it.each(['tr', 'en'])('uzun ad ve büyük yazıda hiçbir metin kırpılmaz (%s)', language => {
    mockLanguage = language;
    mockFontScale = 2;
    const name = 'Metoprolol Süksinat Uzatılmış Salımlı Film Kaplı Tablet Sandoz';
    mockStore.medicines = [{ ...beloc, name }];
    const { getByLabelText } = render(<MedicinesScreen />);
    const row = getByLabelText(new RegExp(`^${name}, `));
    for (const text of within(row).UNSAFE_getAllByType('Text' as never))
      expect(text.props.numberOfLines).toBeUndefined();
  });
});
