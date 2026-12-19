/**
 * Kısmi analiz (bütçeye sığmayan ilaçlar analiz dışı) — skor kartı.
 *
 * Eskiden `overallSafetyScore` KISMİ listeden hesaplanıp tam analizle aynı
 * belirginlikte ("✅ Güvenli Kombinasyon") gösteriliyordu: dışarıda kalan
 * ilaçlar için yanlış güven. Kısmi iken skor gizlenir, analiz dışı kalan
 * ilaçlar adıyla yazılır.
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import { AIClinicalShieldCard } from '../../screens/InteractionsScreen/components/AIClinicalShieldCard';
import type { ClinicalInteractionAIReport } from '../../services/aiMedicineService';
import type { ThemeColors } from '../../contexts/ThemeContext';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../services/drugInteraction', () => ({ getSeverityColor: () => '#000000' }));

const colors = {
  card: '#fff',
  text: '#000',
  textSecondary: '#555',
  primary: '#0D9488',
} as unknown as ThemeColors;

const baseReport: ClinicalInteractionAIReport = {
  success: true,
  overallSafetyScore: 92,
  summary: 'Uyumlu görünüyor.',
  criticalAlerts: [],
  foodDrinkWarnings: [],
  lifestyleTips: [],
  analyzedMedicines: ['Aspirin'],
};

const renderCard = (report: ClinicalInteractionAIReport) =>
  render(
    <AIClinicalShieldCard
      report={report}
      isLoading={false}
      onRefresh={jest.fn()}
      colors={colors}
      language="tr"
    />
  );

describe('AIClinicalShieldCard — kısmi analiz', () => {
  it('tam analizde skor ve hüküm gösterilir (regresyon korunur)', () => {
    const { queryByText, queryByTestId } = renderCard(baseReport);
    expect(queryByText('92')).toBeTruthy();
    expect(queryByText('✅ Güvenli Kombinasyon')).toBeTruthy();
    expect(queryByTestId('ai-clinical-partial-card')).toBeNull();
  });

  it('⚠️ partial iken skor ve "Güvenli Kombinasyon" hükmü GİZLENİR, analiz dışı ilaçlar yazılır', () => {
    const { queryByText, getByTestId, getByText } = renderCard({
      ...baseReport,
      partial: true,
      omittedMedicines: ['Cipro', 'Aprovel'],
    });
    expect(queryByText('92')).toBeNull();
    expect(queryByText('/100')).toBeNull();
    expect(queryByText('✅ Güvenli Kombinasyon')).toBeNull();
    expect(getByTestId('ai-clinical-partial-card')).toBeTruthy();
    expect(getByText('⚠️ Kısmi analiz')).toBeTruthy();
    expect(getByText(/Cipro, Aprovel/)).toBeTruthy();
  });
});
