/**
 * Toplu silme cubugu: gorunen yazi kisa, ekran okuyucu etiketi neyin silinecegini soyler.
 */
import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  StyleSheet: { create: <T,>(s: T): T => s, hairlineWidth: 1 },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../components/common/ClinicalButton', () => ({
  ClinicalButton: 'ClinicalButton',
}));

import { SelectionActionBar } from '../../../screens/MedicinesScreen/components/SelectionActionBar';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const button = (selectedCount: number, language: string) =>
  render(
    <SelectionActionBar
      selectedCount={selectedCount}
      onDeleteSelected={jest.fn()}
      colors={{} as ThemeColors}
      language={language}
    />
  ).UNSAFE_root.findAllByType('ClinicalButton' as never)[0]?.props;

describe('SelectionActionBar', () => {
  it('etiket gorunen yaziyi icerir ve secili oldugunu soyler', () => {
    expect(button(3, 'tr')).toMatchObject({
      title: '3 ilacı sil',
      accessibilityLabel: 'Seçili 3 ilacı sil',
      variant: 'dangerOutline',
    });
  });

  it('Ingilizcede tekil ve cogul ayrilir', () => {
    expect(button(1, 'en').accessibilityLabel).toBe('Delete 1 selected medicine');
    expect(button(2, 'en').accessibilityLabel).toBe('Delete 2 selected medicines');
  });

  it('secim yoksa cubuk cizilmez', () => {
    expect(button(0, 'tr')).toBeUndefined();
  });
});
