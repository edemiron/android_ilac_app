import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: { create: (styles: unknown) => styles, flatten: (style: unknown) => style },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../components/common/PillboxIllustration', () => ({
  PillboxIllustration: () => null,
}));
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: {}, isDark: false }),
}));
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));
jest.mock('../../../hooks/useHaptics', () => ({ useHaptics: () => ({ medium: jest.fn() }) }));

import { MedicineNoResults } from '../../../screens/MedicinesScreen/components/MedicineNoResults';

describe('MedicineNoResults', () => {
  it('süzgece uygun başlığı gösterir, düğme bütün ilaçlara döndürür', () => {
    const onShowAll = jest.fn();
    const { getByText } = render(
      <MedicineNoResults filterMode="lowStock" searchQuery="" onShowAll={onShowAll} language="tr" />
    );
    getByText('Stoku azalan ilaç yok');
    fireEvent.press(getByText('Tüm ilaçları göster'));
    expect(onShowAll).toHaveBeenCalledTimes(1);
  });

  it('arama varsa aranan metni gösterir', () => {
    const { getByText } = render(
      <MedicineNoResults
        filterMode="lowStock"
        searchQuery=" xyz "
        onShowAll={jest.fn()}
        language="en"
      />
    );
    getByText('No results for "xyz"');
  });
});
