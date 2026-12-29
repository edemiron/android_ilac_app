import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native', () => require('../../helpers/kutuTestKit').reactNativeMock());
jest.mock('../../../contexts/AccentContext', () => ({
  useAccent: () => ({
    accentId: 'mint',
    palette: jest.requireActual('../../../theme/palettes').ACCENT_PALETTES.mint,
  }),
}));

import { DoseHero } from '../../../screens/HomeScreen/components/DoseHero';
import { getHomeCopy } from '../../../screens/HomeScreen/copy';
import { buildDaySlots, resolveHero } from '../../../screens/HomeScreen/dayBox';
import type { TimeSlotKey } from '../../../screens/HomeScreen/types';
import { makeDoses, type DoseSpec } from '../../helpers/kutuTestKit';

const copy = getHomeCopy('tr');
const TODAY = new Date(2026, 8, 9);
const TOMORROW = new Date(2026, 8, 10);
const at = (hour: number, minute = 0) => new Date(2026, 8, 9, hour, minute);

interface Options {
  specs: DoseSpec[];
  now: Date;
  /** Açık gün; verilmezse bugün. */
  date?: Date;
  /** Kullanıcının dokunduğu göz. */
  slot?: TimeSlotKey;
  snoozesLeft?: number;
  senior?: boolean;
  hasMedicines?: boolean;
  tomorrow?: DoseSpec[];
}

function renderHero(options: Options) {
  const { specs, now, date = TODAY, slot, snoozesLeft = 3, senior = false } = options;
  const isToday = date.getTime() === TODAY.getTime();
  const isFuture = date > TODAY;
  const doses = makeDoses(specs, now, { date });
  const hero = resolveHero({
    upNext: isToday ? doses : [],
    openSlot: buildDaySlots(doses).find(item => item.key === slot),
    readOnly: isFuture,
  });
  const handlers = {
    onListen: jest.fn(),
    onTake: jest.fn(),
    onSnooze: jest.fn(),
    onSkip: jest.fn(),
    onLateGuide: jest.fn(),
    onDosePress: jest.fn(),
    onCloseSlot: jest.fn(),
    onBackToToday: jest.fn(),
    onAddMedicine: jest.fn(),
  };
  const view = render(
    <DoseHero
      hero={hero}
      date={date}
      now={now}
      isToday={isToday}
      isFuture={isFuture}
      doses={doses}
      tomorrow={makeDoses(options.tomorrow ?? [], now, { date: TOMORROW })}
      hasMedicines={options.hasMedicines ?? true}
      snoozesLeft={() => snoozesLeft}
      copy={copy}
      senior={senior}
      speaking={false}
      {...handlers}
    />
  );
  return { ...view, ...handlers, doses };
}

describe('DoseHero: işaretleme düğmeleri', () => {
  it('vakti gelen normal dozda Aldım, Ertele ve Dozu atla vardır ve dozu iletir', () => {
    const { getByLabelText, onTake, onSnooze, onSkip, doses } = renderHero({
      specs: [{ time: '08:00', name: 'Parol' }],
      now: at(8, 0),
    });

    fireEvent.press(getByLabelText('Aldım'));
    fireEvent.press(getByLabelText('Ertele'));
    fireEvent.press(getByLabelText('Dozu atla'));

    expect(onTake).toHaveBeenCalledWith(doses);
    expect(onSnooze).toHaveBeenCalledWith(doses);
    expect(onSkip).toHaveBeenCalledWith(doses);
  });

  it('vakti 45 dakikadan uzak dozda Erken aldım vardır, Ertele yoktur; 45 dakikada normaldir', () => {
    const early = renderHero({ specs: [{ time: '08:00' }], now: at(7, 14) });
    expect(early.getByLabelText('Erken aldım')).toBeTruthy();
    expect(early.queryByLabelText('Ertele')).toBeNull();
    expect(early.getByLabelText('Dozu atla')).toBeTruthy();

    const boundary = renderHero({ specs: [{ time: '08:00' }], now: at(7, 15) });
    expect(boundary.getByLabelText('Aldım')).toBeTruthy();
    // Alarm daha çalmadı: ertelemek ikinci bir alarm kurardı.
    expect(boundary.queryByLabelText('Ertele')).toBeNull();
  });

  it('dokunulan göz sıradaki doz değilse geri dönüş düğmesi vardır', () => {
    const specs = [{ time: '08:00' }, { time: '20:00' }];
    const away = renderHero({ specs, now: at(8, 0), slot: 'evening' });
    fireEvent.press(away.getByLabelText('Sıradaki doza dön'));
    expect(away.onCloseSlot).toHaveBeenCalledTimes(1);

    const home = renderHero({ specs, now: at(8, 0), slot: 'morning' });
    expect(home.queryByLabelText('Sıradaki doza dön')).toBeNull();
  });

  it('kaçmış dozda Ertele yoktur; Geciken doz hakkında vardır ve rehberi açar', () => {
    const { getByLabelText, queryByLabelText, queryByText, onLateGuide, doses } = renderHero({
      specs: [{ time: '08:00' }],
      now: at(9, 30),
      slot: 'morning',
    });

    expect(getByLabelText('Geç de olsa aldım')).toBeTruthy();
    expect(queryByLabelText('Ertele')).toBeNull();
    expect(queryByText(copy.noSnoozeLeft)).toBeNull();
    expect(getByLabelText('Dozu atla')).toBeTruthy();

    fireEvent.press(getByLabelText('Geciken doz hakkında'));
    expect(onLateGuide).toHaveBeenCalledWith(doses);
  });

  it('gecikmiş ama kaçmamış dozda Ertele durur, rehber düğmesi çıkmaz', () => {
    const { getByLabelText, queryByLabelText } = renderHero({
      specs: [{ time: '08:00' }],
      now: at(8, 30),
    });

    expect(getByLabelText('Ertele')).toBeTruthy();
    expect(queryByLabelText('Geciken doz hakkında')).toBeNull();
  });

  it('erteleme hakkı bitince Ertele yerine açıklama gösterilir; Aldım ve Dozu atla kalır', () => {
    const { getByText, getByLabelText, queryByLabelText } = renderHero({
      specs: [{ time: '08:00' }],
      now: at(8, 0),
      snoozesLeft: 0,
    });

    expect(queryByLabelText('Ertele')).toBeNull();
    expect(getByText('Bu doz için erteleme hakkınız bitti.')).toBeTruthy();
    expect(getByLabelText('Aldım')).toBeTruthy();
    expect(getByLabelText('Dozu atla')).toBeTruthy();
  });

  it('Kolay Mod\'da erteleme süre sormadan "15 dakika ertele" tek dokunuşudur', () => {
    const { getByLabelText, queryByLabelText, onSnooze, doses } = renderHero({
      specs: [{ time: '08:00' }],
      now: at(8, 0),
      senior: true,
    });

    expect(queryByLabelText('Ertele')).toBeNull();
    fireEvent.press(getByLabelText('15 dakika ertele'));
    expect(onSnooze).toHaveBeenCalledWith(doses);
  });

  it('gelecek günde hiçbir işaretleme düğmesi yoktur, gözün dozları yalnız okunur', () => {
    const { queryByLabelText, getByText } = renderHero({
      specs: [{ time: '08:00', name: 'Parol' }],
      now: at(9, 0),
      date: TOMORROW,
      slot: 'morning',
    });

    for (const label of ['Aldım', 'Erken aldım', 'Ertele', 'Dozu atla']) {
      expect(queryByLabelText(label)).toBeNull();
    }
    expect(getByText('Bu dozlar günü gelince işaretlenir.')).toBeTruthy();
    expect(getByText('Parol')).toBeTruthy();
  });

  it('gelecek günde göz açık değilken de işaretleme düğmesi çıkmaz', () => {
    const { queryByLabelText, getByText } = renderHero({
      specs: [{ time: '08:00' }, { time: '20:00' }],
      now: at(9, 0),
      date: TOMORROW,
    });

    expect(getByText('2 dozdan 0 tanesi alındı')).toBeTruthy();
    expect(queryByLabelText('Aldım')).toBeNull();
    expect(queryByLabelText('Erken aldım')).toBeNull();
    expect(queryByLabelText('Dozu atla')).toBeNull();
  });
});

describe('DoseHero: boş durumlar', () => {
  it('hiç ilaç yokken Kutunuz boş der ve İlaç ekle yolunu açar', () => {
    const { getByText, getByLabelText, onAddMedicine } = renderHero({
      specs: [],
      now: at(8, 0),
      hasMedicines: false,
    });

    expect(getByText('Kutunuz boş')).toBeTruthy();
    fireEvent.press(getByLabelText('İlaç ekle'));
    expect(onAddMedicine).toHaveBeenCalledTimes(1);
  });

  it('ilaç var ama bugün doz yoksa bunu ve yarını söyler', () => {
    const { getByText, queryByLabelText } = renderHero({ specs: [], now: at(8, 0) });

    expect(getByText('Bugün planlı doz yok')).toBeTruthy();
    expect(getByText('Yarın için planlı doz yok.')).toBeTruthy();
    expect(queryByLabelText('İlaç ekle')).toBeNull();
  });

  it('hepsi alınınca kutu tamam der ve yarınki ilk dozu yazar', () => {
    const { getByText } = renderHero({
      specs: [
        { time: '08:00', status: 'taken' },
        { time: '20:00', status: 'taken' },
      ],
      now: at(21, 0),
      tomorrow: [{ time: '08:00', name: 'Parol' }],
    });

    expect(getByText('Bugünün kutusu tamam')).toBeTruthy();
    expect(getByText('Sıradaki doz yarın 08:00, Parol.')).toBeTruthy();
  });

  it('atlanan doz varsa kutu tamam denmez; alınan ve atlanan sayıları yazılır', () => {
    const { getByText, queryByText } = renderHero({
      specs: [
        { time: '08:00', status: 'taken' },
        { time: '13:00', status: 'skipped' },
      ],
      now: at(21, 0),
    });

    expect(queryByText('Bugünün kutusu tamam')).toBeNull();
    expect(getByText('Bekleyen doz kalmadı')).toBeTruthy();
    expect(getByText('1 doz alındı, 1 doz atlandı. Yarın için planlı doz yok.')).toBeTruthy();
  });
});
