import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: (s: any) => s,
    hairlineWidth: 1,
    flatten: (s: any) => s,
  },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// ClinicalButton ortak bileşendir (kendi testi var): burada sözleşmesi taklit edilir —
// görünen başlık erişilebilirlik etiketidir, dokunma kutusu en az 48dp.
jest.mock('../../components/common/ClinicalButton', () => ({
  ClinicalButton: (p: { title: string; onPress: () => void; style?: object }) =>
    require('react').createElement(
      'TouchableOpacity',
      {
        accessibilityRole: 'button',
        accessibilityLabel: p.title,
        onPress: p.onPress,
        style: Object.assign({ minHeight: 48 }, p.style),
      },
      require('react').createElement('Text', null, p.title)
    ),
}));

import {
  VitalCorrelationCard,
  classifyBloodPressure,
  buildVitalInsight,
} from '../../screens/StatisticsScreen/components/VitalCorrelationCard';
import { useSymptomStore } from '../../stores/symptomStore';
import type { Medicine } from '../../types';

const mockColors: any = {
  card: '#1E293B',
  border: '#334155',
  text: '#FFFFFF',
  textMuted: '#94A3B8',
  primary: '#0D9488',
};

const mockMedicines: Medicine[] = [
  {
    id: 'med-1',
    name: 'Amlodipin 5mg',
    dosage: '1 tablet',
    frequency: 1,
    category: 'heart',
    color: '#3B82F6',
    startDate: '2026-01-01',
    isActive: true,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  },
];

describe('VitalCorrelationCard', () => {
  beforeEach(() => {
    useSymptomStore.getState().clearAllLogs();
  });

  it('renders default empty metrics when no logs exist', () => {
    const onOpen = jest.fn();
    const { getByText, getAllByText } = render(
      <VitalCorrelationCard
        medicines={mockMedicines}
        overallAdherenceRate={85}
        onOpenRecordVital={onOpen}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );

    expect(getByText('Vital Bulgular & Korelasyon')).toBeTruthy();
    expect(getByText('Ölçüm ekle')).toBeTruthy();
    expect(getAllByText('Ölçüm Yok').length).toBeGreaterThan(0);
  });

  it('calculates averages and renders status badges when logs are present', () => {
    useSymptomStore.getState().addSymptomLog({
      type: 'blood_pressure',
      systolic: 120,
      diastolic: 80,
      pulse: 72,
    });
    useSymptomStore.getState().addSymptomLog({
      type: 'blood_pressure',
      systolic: 128,
      diastolic: 80,
      pulse: 76,
    });
    useSymptomStore.getState().addSymptomLog({
      type: 'blood_sugar',
      glucose: 96,
    });

    const { getByText, getAllByText } = render(
      <VitalCorrelationCard
        medicines={mockMedicines}
        overallAdherenceRate={90}
        onOpenRecordVital={jest.fn()}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );

    // Ortalama tansiyon: 124/80 (hem metrik kutusunda hem içgörü şeridinde geçer) ve şeker: 96
    expect(getAllByText(/124\/80/).length).toBeGreaterThan(0);
    expect(getByText(/96/)).toBeTruthy();
    expect(getByText('Normal')).toBeTruthy();
  });

  it('calls onOpenRecordVital on button press', () => {
    const onOpen = jest.fn();
    const { getByLabelText } = render(
      <VitalCorrelationCard
        medicines={mockMedicines}
        overallAdherenceRate={85}
        onOpenRecordVital={onOpen}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );

    const btn = getByLabelText('Ölçüm ekle');
    fireEvent.press(btn);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});

describe('VitalCorrelationCard yerleşim sözleşmesi', () => {
  const flat = (style: unknown): Record<string, unknown> =>
    Object.assign({}, ...(Array.isArray(style) ? style : [style]).filter(Boolean));

  it('kart diğer kartlarla aynı yatay kenar boşluğunu taşır, düğme 48dp ve başlık satırı sarar', () => {
    const { getByLabelText, toJSON } = render(
      <VitalCorrelationCard
        medicines={mockMedicines}
        overallAdherenceRate={85}
        onOpenRecordVital={jest.fn()}
        colors={mockColors}
        isDark={false}
        language="tr"
      />
    );
    const root = toJSON() as { props: { style: unknown }; children: any[] };
    expect(flat(root.props.style).paddingHorizontal).toBe(16);

    const btn = getByLabelText('Ölçüm ekle');
    expect(flat(btn.props.style).minHeight).toBeGreaterThanOrEqual(48);

    const card = root.children[0] as { children: any[] };
    const header = card.children[0] as { props: { style: unknown } };
    expect(flat(header.props.style).flexWrap).toBe('wrap');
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

  it('bileşen 170/85 ortalamasını Evre 2 olarak gösterir', () => {
    useSymptomStore.getState().clearAllLogs();
    useSymptomStore.getState().addSymptomLog({
      type: 'blood_pressure',
      systolic: 170,
      diastolic: 85,
      pulse: 70,
    });
    const { getByText, queryByText } = render(
      <VitalCorrelationCard
        medicines={mockMedicines}
        overallAdherenceRate={90}
        onOpenRecordVital={jest.fn()}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );
    expect(getByText('Evre 2 Yüksek')).toBeTruthy();
    expect(queryByText('Evre 1 Yüksek')).toBeNull();
    // Evre 2: nedensellik iddiası yok, hekime yönlendirme var
    expect(getByText(/hekiminizle paylaşın/)).toBeTruthy();
    expect(queryByText(/dengede/)).toBeNull();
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
});
