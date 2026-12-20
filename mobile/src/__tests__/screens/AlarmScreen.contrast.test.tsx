/**
 * Alarm ekranı zemin-duyarlı yazı rengi (YENI-4): ilaç adı, başlık, saat, tarih ve
 * rozetler zemin rengine göre okunur mürekkep alır (mercan zeminde beyaz 2,51:1 idi).
 */
import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  Animated: { View: 'Animated.View' },
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MaterialCommunityIcons');
jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));
jest.mock('../../utils/clinicalSafetyEngine', () => ({
  detectFoodInteractions: () => ['alcohol'],
  FOOD_INTERACTION_DETAILS: { alcohol: { icon: '!', titleTr: 'Alkol' } },
}));

import { AlarmMedicineCard } from '../../screens/AlarmScreen/components/AlarmMedicineCard';
import { AlarmTimeHeader } from '../../screens/AlarmScreen/components/AlarmTimeHeader';
import { MEDICINE_COLORS } from '../../constants';
import { MIN_TEXT_CONTRAST, contrastRatio } from '../../theme/contrast';
import { getAlarmInk } from '../../theme/alarmInk';
import type { Medicine } from '../../types';

type Flat = Record<string, string | number | undefined>;
function flat(style: unknown): Flat {
  const items = (Array.isArray(style) ? style : [style]).flat(Infinity).filter(Boolean);
  return Object.assign({}, ...items) as Flat;
}

const makeMedicine = (color: string) =>
  ({
    id: 'm1',
    name: 'Aspirin',
    dosage: '500mg',
    color,
    isActive: true,
  }) as unknown as Medicine;

describe('AlarmMedicineCard / AlarmTimeHeader zemin-duyarlı yazı', () => {
  it.each([...MEDICINE_COLORS])('zemin %s: başlık, ad ve rozetler >= 4,5:1', background => {
    const { getByText } = render(
      <>
        <AlarmMedicineCard
          medicine={makeMedicine(background)}
          pulseAnim={{} as never}
          instructionDisplayText="Herhangi bir zaman"
          t={() => 'İlaç zamanı!'}
        />
      </>
    );
    for (const text of ['İlaç zamanı!', 'Aspirin']) {
      const color = flat(getByText(text).props.style).color as string;
      expect(contrastRatio(color, background)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    }
    // Çipler (talimat + gıda): yazı, yarı saydam çipin görünen zemininde okunur.
    const chipBackdrop = getAlarmInk(background).chipBackdrop;
    for (const text of ['Herhangi bir zaman', '! Alkol']) {
      const color = flat(getByText(text).props.style).color as string;
      expect(contrastRatio(color, chipBackdrop)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    }
  });

  it('saat ve tarih verilen textColor ile boyanır', () => {
    const { getByText } = render(
      <AlarmTimeHeader currentTime="08:12" currentDate="20 Aralık" textColor="#0F172A" />
    );
    expect(flat(getByText('08:12').props.style).color).toBe('#0F172A');
    expect(flat(getByText('20 Aralık').props.style).color).toBe('#0F172A');
  });

  it('textColor verilmezse eski beyaz kalır', () => {
    const { getByText } = render(<AlarmTimeHeader currentTime="08:12" currentDate="d" />);
    expect(flat(getByText('08:12').props.style).color).toBe('#FFFFFF');
  });
});
