import { fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  ...require('../helpers/kutuTestKit').reactNativeMock(),
  useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1, scale: 1 }),
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../contexts/ThemeContext', () => {
  const { mockUseTheme } = require('../helpers/themeMock');
  return {
    ...(jest.requireActual('../../contexts/ThemeContext') as object),
    useTheme: () => mockUseTheme(),
  };
});
// Ortak bileşendir (kendi testi var): burada yalnız başlığı ve dokunması gerekir.
jest.mock('../../components/common/ClinicalButton', () => ({
  ClinicalButton: (p: { title: string; onPress: () => void }) =>
    require('react').createElement('TouchableOpacity', {
      accessibilityLabel: p.title,
      onPress: p.onPress,
    }),
}));

import {
  VitalCorrelationCard,
  classifyBloodPressure,
  buildVitalInsight,
} from '../../screens/StatisticsScreen/components/VitalCorrelationCard';
import { getCalendarCopy } from '../../screens/StatisticsScreen/copy';
import { useSymptomStore, type SymptomLog } from '../../stores/symptomStore';

const NOW = new Date(2026, 11, 29, 14, 10);

const measure = (daysAgo: number, values: Partial<SymptomLog>): SymptomLog =>
  ({
    id: `${daysAgo}-${JSON.stringify(values)}`,
    timestamp: new Date(2026, 11, 29 - daysAgo, 9, 0).toISOString(),
    ...values,
  }) as SymptomLog;

const bloodPressure = (daysAgo: number, systolic: number, diastolic: number, pulse = 72) =>
  measure(daysAgo, { type: 'blood_pressure', systolic, diastolic, pulse });

function open(logs: SymptomLog[], adherenceRate: number | null = 90) {
  useSymptomStore.setState({ logs });
  const onAdd = jest.fn();
  const view = render(
    <VitalCorrelationCard
      adherenceRate={adherenceRate}
      days={30}
      now={NOW}
      copy={getCalendarCopy('tr')}
      language="tr"
      senior={false}
      onAdd={onAdd}
    />
  );
  return { ...view, onAdd };
}

describe('Ölçümler bölümü', () => {
  it('ölçüm yokken boş kutucuk çizmez, kaydetmeye çağırır', () => {
    const { getByText, queryByText, getByLabelText, onAdd } = open([]);
    expect(getByText('Ölçümler')).toBeTruthy();
    expect(getByText(/Tansiyon veya şeker ölçümlerinizi kaydederek/)).toBeTruthy();
    expect(queryByText(/—|Ölçüm Yok/)).toBeNull();
    fireEvent.press(getByLabelText('Ölçüm ekle'));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('dönemin ortalamalarını birimi ve değerlendirmesiyle okur', () => {
    const { getByLabelText } = open([
      bloodPressure(1, 120, 80, 72),
      bloodPressure(2, 128, 80, 76),
      measure(3, { type: 'blood_sugar', glucose: 96 }),
    ]);
    expect(getByLabelText('Ortalama tansiyon, 124/80 mmHg, Evre 1 Yüksek')).toBeTruthy();
    expect(getByLabelText('Ortalama kan şekeri, 96 mg/dL, Normal')).toBeTruthy();
    expect(getByLabelText('Ortalama nabız, 74 atım/dk')).toBeTruthy();
  });

  it('dönemden önceki ölçüm ortalamaya girmez', () => {
    const { getByLabelText } = open([bloodPressure(1, 118, 76), bloodPressure(45, 170, 100)]);
    expect(getByLabelText('Ortalama tansiyon, 118/76 mmHg, Optimal')).toBeTruthy();
  });

  it('170/85 Evre 2 gösterilir ve hekime yönlendirir', () => {
    const { getByText, queryByText } = open([bloodPressure(1, 170, 85)]);
    expect(getByText('Evre 2 Yüksek')).toBeTruthy();
    expect(getByText(/hekiminizle paylaşın/)).toBeTruthy();
    expect(queryByText(/dengede/)).toBeNull();
  });

  it('yalnız şeker kayıtlıyken "ölçümlerinizi kaydedin" demez', () => {
    const { queryByText, getByText } = open([measure(1, { type: 'blood_sugar', glucose: 130 })]);
    expect(getByText('Takip Önerilir')).toBeTruthy();
    expect(queryByText(/kaydederek/)).toBeNull();
  });
});

describe('classifyBloodPressure (tablo tabanlı sınır değerler)', () => {
  const cases: Array<[number, number, string]> = [
    [110, 70, 'optimal'],
    [119, 79, 'optimal'],
    [120, 79, 'normal'],
    [129, 79, 'normal'],
    [120, 80, 'stage1'],
    [124, 80, 'stage1'],
    [119, 85, 'stage1'],
    [130, 70, 'stage1'],
    [139, 89, 'stage1'],
    [140, 90, 'stage2'],
    // Regresyon: eski `<=139 || <=89` mantığı bunları Evre 1 sayıyordu
    [170, 85, 'stage2'],
    [130, 95, 'stage2'],
    [140, 70, 'stage2'],
    [118, 90, 'stage2'],
    [180, 110, 'stage2'],
  ];
  it.each(cases)('%i/%i -> %s', (sys, dia, expected) => {
    expect(classifyBloodPressure(sys, dia)).toBe(expected);
  });
});

describe('buildVitalInsight', () => {
  const base = { avgSystolic: 124, avgDiastolic: 80 };

  it('Evre 2: hekime yönlendirir, nedensellik iddiası yapmaz (uyum yüksek olsa da)', () => {
    const r = buildVitalInsight({
      stage: 'stage2',
      avgSystolic: 170,
      avgDiastolic: 85,
      adherenceRate: 90,
    });
    expect(r.tone).toBe('alert');
    expect(r.tr).toContain('hekiminizle');
    expect(r.tr).toContain('kendiniz değiştirmeyin');
    expect(r.tr).not.toContain('dengede');
    expect(r.tr).not.toContain('yardımcı');
    expect(r.en).not.toMatch(/helping|stable/);
  });

  it('Evre 2 ve uyum <%80: uyum yüzdesini ekler', () => {
    const r = buildVitalInsight({
      stage: 'stage2',
      avgSystolic: 170,
      avgDiastolic: 85,
      adherenceRate: 50,
    });
    expect(r.tr).toContain('%50');
    expect(r.en).toContain('(50%)');
  });

  it('Evre 1: caution tonu ve hekime yönlendirme', () => {
    const r = buildVitalInsight({ stage: 'stage1', ...base, adherenceRate: 90 });
    expect(r.tone).toBe('caution');
    expect(r.tr).toContain('hekiminizle');
    expect(r.tr).not.toContain('aksatmak');
  });

  it('Evre 1 ve uyum <%80: doz aksatma uyarısını ekler', () => {
    const r = buildVitalInsight({ stage: 'stage1', ...base, adherenceRate: 60 });
    expect(r.tone).toBe('caution');
    expect(r.tr).toContain('Dozları aksatmak');
  });

  it('Normal ve uyum >=%80: info tonu, uyum ve ortalama tansiyonu yan yana verir', () => {
    const r = buildVitalInsight({
      stage: 'normal',
      avgSystolic: 124,
      avgDiastolic: 79,
      adherenceRate: 85,
    });
    expect(r.tone).toBe('info');
    expect(r.tr).toContain('%85');
    expect(r.tr).toContain('124/79 mmHg');
    expect(r.tr).not.toMatch(/yardımcı|dengede/);
    expect(r.en).not.toMatch(/helping|stable/);
  });

  it('Optimal ve uyum <%80: caution tonu', () => {
    const r = buildVitalInsight({
      stage: 'optimal',
      avgSystolic: 110,
      avgDiastolic: 70,
      adherenceRate: 60,
    });
    expect(r.tone).toBe('caution');
    expect(r.tr).toContain('%80');
  });

  it('Tansiyon ölçümü yok: varsayılan metin, info tonu', () => {
    const r = buildVitalInsight({
      stage: null,
      avgSystolic: null,
      avgDiastolic: null,
      adherenceRate: 90,
    });
    expect(r.tone).toBe('info');
    expect(r.tr).toContain('Tansiyon veya şeker ölçümlerinizi kaydederek');
  });

  it('uyum oranını yuvarlar (84.6 -> %85)', () => {
    const r = buildVitalInsight({ stage: 'normal', ...base, adherenceRate: 84.6 });
    expect(r.tr).toContain('%85');
  });

  it('dönemde doz kaydı yoksa uyumdan söz etmez, "%0 uyum" yazmaz', () => {
    const normal = { stage: 'normal' as const, avgSystolic: 124, avgDiastolic: 79 };
    const r = buildVitalInsight({ ...normal, adherenceRate: null });
    expect(r.tone).toBe('info');
    expect(r.tr).toContain('124/79 mmHg');
    expect(r.tr + r.en).not.toMatch(/uyum|adherence|%/i);
    const high = buildVitalInsight({ ...normal, stage: 'stage2', adherenceRate: null });
    expect(high.tr).not.toMatch(/uyum/);
    expect(high.tr).toContain('hekiminizle paylaşın');
  });
});
