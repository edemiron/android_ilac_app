import React, { useState } from 'react';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native', () => require('../../helpers/kutuTestKit').reactNativeMock());
// Pencere yalnız açıkken çizilir; kilit deposuna bağlı gerçek taban bu testin konusu değildir.
jest.mock('../../../components/common/AppModal', () => ({
  AppModal: ({ visible = true, children }: { visible?: boolean; children?: unknown }) =>
    visible ? children : null,
}));
jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));

import { DoseSheets, type SheetKind } from '../../../screens/HomeScreen/components/DoseSheets';
import { getHomeCopy } from '../../../screens/HomeScreen/copy';
import type { DayDose } from '../../../screens/HomeScreen/dayBox';
import { makeDoses, type DoseSpec } from '../../helpers/kutuTestKit';

const copy = getHomeCopy('tr');
const TOMORROW = new Date(2026, 8, 10);
const at = (hour: number, minute = 0) => new Date(2026, 8, 9, hour, minute);

interface Options {
  specs: DoseSpec[];
  now: Date;
  open?: SheetKind;
  date?: Date;
  readOnly?: boolean;
  snoozesLeft?: number;
}

/** HomeScreen'deki `setSheet` mantığı: `onOpen` değiştirir, `onClose` yalnız hâlâ açık olanı kapatır. */
function Harness({
  doses,
  now,
  date,
  readOnly,
  snoozesLeft,
  initial,
  spies,
}: {
  doses: DayDose[];
  now: Date;
  date: Date;
  readOnly: boolean;
  snoozesLeft: number;
  initial: SheetKind;
  spies: Record<string, jest.Mock>;
}) {
  const [open, setOpen] = useState<SheetKind | null>(initial);
  return (
    <DoseSheets
      open={open}
      doses={doses}
      date={date}
      now={now}
      readOnly={readOnly}
      copy={copy}
      language="tr"
      snoozesLeft={() => snoozesLeft}
      onOpen={kind => setOpen(kind)}
      onClose={kind => {
        spies.onClose(kind);
        setOpen(current => (current === kind ? null : current));
      }}
      onRequestTake={spies.onRequestTake}
      onTake={spies.onTake}
      onSnooze={spies.onSnooze}
      onSkip={spies.onSkip}
      onLeafletPress={spies.onLeafletPress}
      onEditPress={spies.onEditPress}
    />
  );
}

function renderSheets({
  specs,
  now,
  open = 'options',
  date = now,
  readOnly = false,
  snoozesLeft = 3,
}: Options) {
  const doses = makeDoses(specs, now, { date });
  const spies = {
    onClose: jest.fn(),
    onRequestTake: jest.fn(),
    onTake: jest.fn(),
    onSnooze: jest.fn(),
    onSkip: jest.fn(),
    onLeafletPress: jest.fn(),
    onEditPress: jest.fn(),
  };
  const view = render(
    <Harness
      doses={doses}
      now={now}
      date={date}
      readOnly={readOnly}
      snoozesLeft={snoozesLeft}
      initial={open}
      spies={spies}
    />
  );
  return { ...view, ...spies, doses };
}

describe('DoseSheets: seçenekler penceresi', () => {
  it('doz bekliyorsa ilacın adı başlıktır ve bütün eylemler sıralıdır', () => {
    const { getByText, getByLabelText, onRequestTake, doses } = renderSheets({
      specs: [{ time: '08:00', name: 'Parol' }],
      now: at(8, 0),
    });

    expect(getByText('Parol')).toBeTruthy();
    for (const label of ['Ertele', 'Dozu atla', 'Kullanma talimatı', 'İlacı düzenle']) {
      expect(getByLabelText(label)).toBeTruthy();
    }
    fireEvent.press(getByLabelText('Aldım'));
    expect(onRequestTake).toHaveBeenCalledWith(doses);
  });

  it.each<[string, Options, string[], string[]]>([
    [
      'alınmış dozda işaretleme yoktur',
      { specs: [{ time: '08:00', status: 'taken' }], now: at(9, 0) },
      ['Kullanma talimatı', 'İlacı düzenle'],
      ['Aldım', 'Aslında aldım', 'Ertele', 'Dozu atla'],
    ],
    [
      'atlanmış dozda yalnız Aslında aldım vardır',
      { specs: [{ time: '08:00', status: 'skipped' }], now: at(9, 0) },
      ['Aslında aldım', 'Kullanma talimatı', 'İlacı düzenle'],
      ['Aldım', 'Ertele', 'Dozu atla'],
    ],
    [
      'gelecek günde yalnız Kullanma talimatı ve İlacı düzenle vardır',
      { specs: [{ time: '08:00' }], now: at(9, 0), date: TOMORROW, readOnly: true },
      ['Kullanma talimatı', 'İlacı düzenle'],
      ['Aldım', 'Erken aldım', 'Aslında aldım', 'Ertele', 'Dozu atla'],
    ],
    [
      'kaçmış dozda Ertele yoktur, rehber vardır',
      { specs: [{ time: '08:00' }], now: at(9, 30) },
      ['Geç de olsa aldım', 'Geciken doz hakkında', 'Dozu atla'],
      ['Ertele'],
    ],
    [
      'vakti 45 dakikadan uzak dozda Ertele yoktur',
      { specs: [{ time: '08:00' }], now: at(7, 0) },
      ['Erken aldım', 'Dozu atla'],
      ['Ertele'],
    ],
    [
      'alarmı daha çalmamış dozda Ertele yoktur',
      { specs: [{ time: '08:00' }], now: at(7, 40) },
      ['Aldım', 'Dozu atla'],
      ['Ertele'],
    ],
    [
      'erteleme hakkı bitince Ertele yoktur',
      { specs: [{ time: '08:00' }], now: at(8, 0), snoozesLeft: 0 },
      ['Aldım', 'Dozu atla'],
      ['Ertele'],
    ],
  ])('%s', (_name, options, present, absent) => {
    const { queryByLabelText } = renderSheets(options);

    for (const label of present) expect(queryByLabelText(label)).not.toBeNull();
    for (const label of absent) expect(queryByLabelText(label)).toBeNull();
  });

  it('Aslında aldım erken alım kapısından geçmek için dozları onaya gönderir', () => {
    const { getByLabelText, onRequestTake, doses } = renderSheets({
      specs: [{ time: '08:00', status: 'skipped' }],
      now: at(9, 0),
    });

    fireEvent.press(getByLabelText('Aslında aldım'));

    expect(onRequestTake).toHaveBeenCalledWith(doses);
  });

  it.each([
    ['Kullanma talimatı', 'onLeafletPress'],
    ['İlacı düzenle', 'onEditPress'],
  ] as const)('%s dozu iletir', (label, handler) => {
    const view = renderSheets({ specs: [{ time: '08:00', status: 'taken' }], now: at(9, 0) });

    fireEvent.press(view.getByLabelText(label));

    expect(view[handler]).toHaveBeenCalledWith(view.doses[0]);
  });

  it('doz yoksa hiçbir pencere çizilmez', () => {
    const { toJSON } = renderSheets({ specs: [], now: at(8, 0) });

    expect(toJSON()).toBeNull();
  });
});

describe('DoseSheets: pencereler arası geçiş', () => {
  it.each([
    ['Ertele', 'Ne kadar sonra çalsın?', { specs: [{ time: '08:00' }], now: at(8, 0) }],
    ['Dozu atla', 'İlacı atlama nedeni', { specs: [{ time: '08:00' }], now: at(8, 0) }],
    ['Geciken doz hakkında', 'Tamam, anladım', { specs: [{ time: '08:00' }], now: at(9, 30) }],
  ])('%s: seçenekler penceresi kapanır, yeni pencere açık kalır', (action, opened, options) => {
    const { getByLabelText, getByText, queryByLabelText, onClose } = renderSheets(options);

    fireEvent.press(getByLabelText(action));

    // Eylem menüsü önce `onOpen`, sonra `onClose('options')` çağırır; ikincisi yeniyi kapatmamalı.
    expect(onClose).toHaveBeenCalledWith('options');
    expect(queryByLabelText('İlacı düzenle')).toBeNull();
    expect(getByText(opened)).toBeTruthy();
  });
});

describe('DoseSheets: erteleme penceresi', () => {
  it('seçenekler 5, 10, 15 ve 30 dakikadır', () => {
    const { getAllByLabelText } = renderSheets({
      specs: [{ time: '08:00' }],
      now: at(8, 0),
      open: 'snooze',
    });

    expect(getAllByLabelText(/^\d+ dakika$/).map(item => item.props.accessibilityLabel)).toEqual([
      '5 dakika',
      '10 dakika',
      '15 dakika',
      '30 dakika',
    ]);
  });

  it('kalan hakkı söyler: son hak ve çoklu hak', () => {
    const last = renderSheets({
      specs: [{ time: '08:00' }],
      now: at(8, 0),
      open: 'snooze',
      snoozesLeft: 1,
    });
    expect(last.getByText('Son erteleme hakkınız.')).toBeTruthy();

    const two = renderSheets({
      specs: [{ time: '08:00' }],
      now: at(8, 0),
      open: 'snooze',
      snoozesLeft: 2,
    });
    expect(two.getByText('2 erteleme hakkınız var.')).toBeTruthy();
  });

  it('seçilen süreyi yalnız işaretlenebilir dozlarla iletir; alınmış doz ertelenmez', () => {
    const { getByLabelText, onSnooze, doses } = renderSheets({
      specs: [
        { time: '08:00', name: 'A' },
        { time: '08:00', name: 'B', status: 'taken' },
      ],
      now: at(8, 0),
      open: 'snooze',
    });

    fireEvent.press(getByLabelText('10 dakika'));

    expect(onSnooze).toHaveBeenCalledTimes(1);
    expect(onSnooze).toHaveBeenCalledWith([doses[0]], 10);
  });
});

describe('DoseSheets: erken alım onayı', () => {
  const early: Options = {
    specs: [{ time: '08:00', name: 'Parol' }],
    now: at(7, 0),
    open: 'early',
  };

  it('uyarı metnini gösterir ve Vazgeç dozu yazmaz', () => {
    const { getByText, getByLabelText, queryByText, onTake, onClose } = renderSheets({ ...early });

    expect(getByText('Erken ilaç alım uyarısı')).toBeTruthy();
    expect(getByText(/doz aşımı/)).toBeTruthy();

    fireEvent.press(getByLabelText('Vazgeç'));

    expect(onTake).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledWith('early');
    expect(queryByText('Erken ilaç alım uyarısı')).toBeNull();
  });

  it('Evet, erken aldım dozu yazar ve pencereyi kapatır', () => {
    const { getByLabelText, queryByText, onTake, doses } = renderSheets({ ...early });

    fireEvent.press(getByLabelText('Evet, erken aldım'));

    expect(onTake).toHaveBeenCalledTimes(1);
    expect(onTake).toHaveBeenCalledWith(doses);
    expect(queryByText('Erken ilaç alım uyarısı')).toBeNull();
  });
});

describe('DoseSheets: atlama nedeni', () => {
  it('neden seçilip kaydedilince işaretlenebilir dozları nedenle atlar ve kapanır', () => {
    const { getByLabelText, queryByText, onSkip, doses } = renderSheets({
      specs: [
        { time: '08:00', name: 'A' },
        { time: '08:00', name: 'B', status: 'taken' },
      ],
      now: at(8, 0),
      open: 'skip',
    });

    fireEvent.press(getByLabelText('Zamanı çok geçti / Unuttum'));
    fireEvent.press(getByLabelText('Atla ve kaydet'));

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onSkip).toHaveBeenCalledWith([doses[0]], 'forgot', undefined);
    expect(queryByText('İlacı atlama nedeni')).toBeNull();
  });
});
