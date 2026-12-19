/**
 * PremiumScreen yerlesim: icerik (iki gorunumde de) okunur genislikte (640dp) ortalanir.
 * Kaydirma hareketi tam genislikte kalir; yalnizca contentContainerStyle sinirlanir.
 */

import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  ScrollView: 'ScrollView',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
}));

const mockController = jest.fn();

jest.mock('../../screens/PremiumScreen/hooks/usePremiumController', () => ({
  usePremiumController: () => mockController(),
}));

jest.mock('../../screens/PremiumScreen/components/PremiumActiveView', () => ({
  PremiumActiveView: () => null,
}));
jest.mock('../../screens/PremiumScreen/components/PremiumHeader', () => ({
  PremiumHeader: () => null,
}));
jest.mock('../../screens/PremiumScreen/components/PremiumFeaturesCard', () => ({
  PremiumFeaturesCard: () => null,
}));
jest.mock('../../screens/PremiumScreen/components/PricingOptionCard', () => ({
  PricingOptionCard: () => null,
}));
jest.mock('../../screens/PremiumScreen/components/PremiumActionButtons', () => ({
  PremiumActionButtons: () => null,
}));

import PremiumScreen from '../../screens/PremiumScreen';

const baseController = {
  colors: { background: '#FFFFFF' },
  language: 'tr',
  remainingDays: 30,
  monthlyPrice: '₺49,99',
  yearlyPrice: '₺399,99',
  lifetimePrice: '₺999,99',
  yearlySavings: { percentage: 33 },
  features: [],
  selectedPeriod: 'yearly',
  setSelectedPeriod: jest.fn(),
  isLoading: false,
  handlePurchase: jest.fn(),
  handleRestore: jest.fn(),
  subscriptionPlans: { premium: { price: { yearly: 399.99 } } },
};

const flat = (style: unknown): Record<string, any> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('PremiumScreen okunur icerik genisligi', () => {
  it.each([
    ['premium olmayan (satin alma) gorunum', false],
    ['premium uye (aktif) gorunum', true],
  ])('%s: ScrollView icerigi 640dp ortali', (_name, isPremium) => {
    mockController.mockReturnValue({ ...baseController, isPremium });
    const { UNSAFE_root } = render(<PremiumScreen />);
    const scrolls = UNSAFE_root.findAllByType('ScrollView');
    expect(scrolls).toHaveLength(1);
    const content = flat(scrolls[0].props.contentContainerStyle);
    expect(content.maxWidth).toBe(640);
    expect(content.alignSelf).toBe('center');
    expect(content.width).toBe('100%');
  });
});
