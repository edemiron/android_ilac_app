/**
 * Alarm kartı — ilaç adı gizliyken (telefon kilitli + "Hatırlatmalarda ilaç adını
 * gizle" açık) ilaca özgü hiçbir rozet çizilmez: "Hayati İlaç", kullanım talimatı ve
 * besin etkileşimi, ad yazmasa da ilaç hakkında bilgi verir. Kilit açılınca geri gelir.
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
jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: () => false }));

import { AlarmMedicineCard } from '../../screens/AlarmScreen/components/AlarmMedicineCard';
import { FOOD_INTERACTION_DETAILS } from '../../utils/clinicalSafetyEngine';
import type { Medicine } from '../../types';

const medicine = {
  id: 'm1',
  name: 'Coumadin',
  dosage: '5 mg',
  color: '#4ECDC4',
  isActive: true,
  isCritical: true,
  foodInteractions: ['alcohol'],
} as unknown as Medicine;

const card = (concealed: boolean) => (
  <AlarmMedicineCard
    medicine={medicine}
    pulseAnim={{} as never}
    instructionDisplayText="Tok karnına"
    instructionIconName="restaurant-outline"
    t={() => 'İlaç zamanı!'}
    onOpenMissedDoseGuide={() => undefined}
    concealed={concealed}
  />
);

const BADGES: [string, RegExp | string][] = [
  ['hayati ilaç', /Hayati İlaç/],
  ['kullanım talimatı', 'Tok karnına'],
  ['besin etkileşimi', new RegExp(FOOD_INTERACTION_DETAILS.alcohol.titleTr)],
];

describe('AlarmMedicineCard — ad gizliyken rozetler', () => {
  it.each(BADGES)('%s rozeti kilitliyken yok, kilit açılınca var', (_label, text) => {
    const view = render(card(true));
    expect(view.queryByText(text)).toBeNull();

    view.rerender(card(false));
    expect(view.getByText(text)).toBeTruthy();
  });

  it('kilitliyken başlık, kilit açma yönergesi ve "Geç mi Kaldım?" düğmesi kalır', () => {
    const { getByText } = render(card(true));
    expect(getByText('İlaç zamanı!')).toBeTruthy();
    expect(getByText('İlacın adını görmek için telefonun kilidini açın')).toBeTruthy();
    expect(getByText('Geç mi Kaldım? Ne Yapmalıyım?')).toBeTruthy();
  });
});
