import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native', () => require('../../helpers/kutuTestKit').reactNativeMock());
jest.mock('../../../components/common/AppModal', () => ({
  AppModal: ({ visible = true, children }: { visible?: boolean; children?: unknown }) =>
    visible ? children : null,
}));
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});

import { DayList } from '../../../screens/HomeScreen/components/DayList';
import { ExpiryWarning } from '../../../screens/HomeScreen/components/ExpiryWarning';
import { LowStockGroup } from '../../../screens/HomeScreen/components/LowStockGroup';
import { getHomeCopy } from '../../../screens/HomeScreen/copy';
import type { Medicine } from '../../../types';
import { createMedicine } from '../../helpers/factories';
import { makeDoses } from '../../helpers/kutuTestKit';

const copy = getHomeCopy('tr');
// 9 Eylül 2026, 12:00.
const NOW = new Date(2026, 8, 9, 12, 0);
const YESTERDAY = new Date(2026, 8, 8);

describe('DayList', () => {
  it('her doz adı, saati ve durumuyla bir düğmedir; başlık yalnız açık günün alınanını sayar', () => {
    const today = makeDoses(
      [
        { time: '08:00', name: 'Parol', status: 'taken', takenAt: '2026-09-09T08:05:00' },
        { time: '13:00', name: 'Aspirin' },
      ],
      NOW
    );
    const { getByLabelText, getByText } = render(
      <DayList
        doses={today}
        countedDoses={today}
        date={NOW}
        copy={copy}
        senior={false}
        onDosePress={jest.fn()}
      />
    );

    expect(getByText('Günün listesi')).toBeTruthy();
    expect(getByText('1 / 2 alındı')).toBeTruthy();
    expect(getByLabelText('Parol, 08:00, sabah, Alındı 08:05').props.accessibilityRole).toBe(
      'button'
    );
    expect(getByLabelText('Aspirin, 13:00, öğle, Bekliyor')).toBeTruthy();
  });

  it('dünden kalan geciken doz "Dün" diye işaretlenir ve başlıktaki sayıya girmez', () => {
    // Gece yarısını yeni geçti: dünün 23:30 dozu hâlâ yanıt bekliyor.
    const now = new Date(2026, 8, 9, 0, 10);
    const leftover = makeDoses([{ time: '23:30', name: 'Gece ilacı' }], now, { date: YESTERDAY });
    const today = makeDoses([{ time: '13:00', name: 'Aspirin' }], now);
    const onDosePress = jest.fn();
    const { getByLabelText, getByText } = render(
      <DayList
        doses={[...leftover, ...today]}
        countedDoses={today}
        date={NOW}
        copy={copy}
        senior={false}
        onDosePress={onDosePress}
      />
    );

    expect(getByText('0 / 1 alındı')).toBeTruthy();
    fireEvent.press(getByLabelText('Gece ilacı, Dün 23:30, Gecikti'));
    expect(onDosePress).toHaveBeenCalledWith(leftover[0]);
  });

  it('doz yoksa hiçbir şey çizmez', () => {
    const { toJSON } = render(
      <DayList
        doses={[]}
        countedDoses={[]}
        date={NOW}
        copy={copy}
        senior={false}
        onDosePress={jest.fn()}
      />
    );

    expect(toJSON()).toBeNull();
  });
});

describe('LowStockGroup', () => {
  const renderGroup = (medicines: Medicine[], onPharmaciesPress = jest.fn()) =>
    render(
      <LowStockGroup
        medicines={medicines}
        copy={copy}
        senior={false}
        onPharmaciesPress={onPharmaciesPress}
      />
    );

  it('biten ilaç "bitti", azalan ilaç "azalıyor" ve kalan sayıyı yazar', () => {
    const { getByText, queryByText } = renderGroup([
      createMedicine({ id: 'a', name: 'Parol', stockCount: 0 }),
      createMedicine({ id: 'b', name: 'Aspirin', stockCount: 3, stockUnit: 'tablet' }),
      createMedicine({ id: 'c', name: 'Cetirizin', stockCount: 2 }),
    ]);

    expect(getByText('Parol bitti')).toBeTruthy();
    expect(queryByText('Parol azalıyor')).toBeNull();
    expect(getByText('Aspirin azalıyor')).toBeTruthy();
    expect(getByText('3 tablet kaldı')).toBeTruthy();
    expect(getByText('2 adet kaldı')).toBeTruthy();
  });

  it('yarım dozdan kalan stoku dile göre yazar', () => {
    const { getByText } = renderGroup([
      createMedicine({ name: 'Aspirin', stockCount: 4.5, stockUnit: 'tablet' }),
    ]);

    expect(getByText('4,5 tablet kaldı')).toBeTruthy();
    expect(getHomeCopy('en').stockLeft(4.5, 'tablet')).toBe('4.5 tablet left');
  });

  it('nöbetçi eczane yolu açılır', () => {
    const onPharmaciesPress = jest.fn();
    const { getByLabelText } = renderGroup(
      [createMedicine({ name: 'Parol', stockCount: 0 })],
      onPharmaciesPress
    );

    fireEvent.press(getByLabelText('Nöbetçi eczaneler'));

    expect(onPharmaciesPress).toHaveBeenCalledTimes(1);
  });

  it('azalan ilaç yoksa hiçbir şey çizmez', () => {
    expect(renderGroup([]).toJSON()).toBeNull();
  });
});

describe('ExpiryWarning', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const renderWarning = (medicines: Medicine[]) =>
    render(<ExpiryWarning medicines={medicines} copy={copy} senior={false} />);
  const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

  it('süresi geçmiş ya da yaklaşan ilacı, ekran yerleştikten sonra bir kez sorar', () => {
    const { queryByText, getByText } = renderWarning([
      createMedicine({ id: 'a', name: 'Parol', expiryDate: '2026-09-01' }),
      createMedicine({ id: 'b', name: 'Aspirin', expiryDate: '2026-09-20' }),
    ]);

    wait(999);
    expect(queryByText('Son kullanma tarihi uyarısı')).toBeNull();

    wait(1);
    expect(getByText('Son kullanma tarihi uyarısı')).toBeTruthy();
    expect(getByText(/^Süresi doldu/)).toBeTruthy();
    expect(getByText(/^11 gün kaldı/)).toBeTruthy();
  });

  it('Tamam pencereyi kapatır ve aynı oturumda yeniden açmaz', () => {
    const medicines = [createMedicine({ name: 'Parol', expiryDate: '2026-09-01' })];
    const { getByLabelText, queryByText, rerender } = renderWarning(medicines);
    wait(1000);

    fireEvent.press(getByLabelText('Tamam'));
    expect(queryByText('Son kullanma tarihi uyarısı')).toBeNull();

    rerender(<ExpiryWarning medicines={[...medicines]} copy={copy} senior={false} />);
    wait(5000);
    expect(queryByText('Son kullanma tarihi uyarısı')).toBeNull();
  });

  it('uyarı penceresi ilaca özgüdür: varsayılan 30 gün, ilacın kendi günü varsa o, pasif ilaç hiç', () => {
    const farAway = '2026-11-01';
    const { queryByText } = renderWarning([
      createMedicine({ name: 'Uzak', expiryDate: farAway }),
      createMedicine({ name: 'Pasif', expiryDate: '2026-09-01', isActive: false }),
      createMedicine({ name: 'Tarihsiz' }),
    ]);
    wait(2000);
    expect(queryByText('Son kullanma tarihi uyarısı')).toBeNull();

    const custom = renderWarning([
      createMedicine({ name: 'Uzak ama 90 gün', expiryDate: farAway, expiryReminderDays: 90 }),
    ]);
    wait(1000);
    expect(custom.getByText('Uzak ama 90 gün')).toBeTruthy();
  });
});
