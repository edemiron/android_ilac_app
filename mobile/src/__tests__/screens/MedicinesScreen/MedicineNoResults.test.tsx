import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
}));
jest.mock('../../../components/common/ClinicalButton', () => ({
  ClinicalButton: 'ClinicalButton',
}));

import { MedicineNoResults } from '../../../screens/MedicinesScreen/components/MedicineNoResults';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const renderNoResults = (searchQuery: string, language: string, onShowAll = jest.fn()) =>
  render(
    <MedicineNoResults
      filterMode="lowStock"
      searchQuery={searchQuery}
      onShowAll={onShowAll}
      colors={{} as ThemeColors}
      language={language}
    />
  );

describe('MedicineNoResults', () => {
  it('süzgece uygun başlığı gösterir, düğme bütün ilaçlara döndürür', () => {
    const onShowAll = jest.fn();
    const screen = renderNoResults('', 'tr', onShowAll);
    screen.getByText('Stoku azalan ilaç yok');

    const button = screen.UNSAFE_root.findByType('ClinicalButton' as never).props;
    expect(button.title).toBe('Tüm ilaçları göster');
    button.onPress();
    expect(onShowAll).toHaveBeenCalledTimes(1);
  });

  it('arama varsa aranan metni gösterir', () => {
    renderNoResults(' xyz ', 'en').getByText('No results for "xyz"');
  });
});
