/**
 * TtsVoiceSelectCard tests
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { TtsVoiceSelectCard } from '../../screens/TtsSettingsScreen/components/TtsVoiceSelectCard';
import { mockUseTheme } from '../helpers/themeMock';

jest.mock('react-native', () => ({
  StyleSheet: {
    create: <T,>(styles: T): T => styles,
    flatten: <T,>(styles: T): T => styles,
  },
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
}));

describe('TtsVoiceSelectCard', () => {
  const colors = mockUseTheme().colors;

  const mockVoices = [
    { id: 'tr-tr-x-dfg-local', name: 'tr-tr-x-dfg-local', language: 'tr-TR' },
    { id: 'tr-tr-x-efg-network', name: 'tr-tr-x-efg-network', language: 'tr-TR' },
    { id: 'en-us-x-sfg-local', name: 'en-us-x-sfg-local', language: 'en-US' },
  ];

  it('renders correctly with default system voice selected', () => {
    const onSelectVoice = jest.fn();
    const { root } = render(
      <TtsVoiceSelectCard
        voices={mockVoices}
        selectedVoiceId={undefined}
        onSelectVoice={onSelectVoice}
        colors={colors}
        language="tr"
      />
    );
    expect(root).toBeTruthy();
  });

  it('calls onSelectVoice with undefined when System Default is pressed', () => {
    const onSelectVoice = jest.fn();
    const { root } = render(
      <TtsVoiceSelectCard
        voices={mockVoices}
        selectedVoiceId="tr-tr-x-dfg-local"
        onSelectVoice={onSelectVoice}
        colors={colors}
        language="tr"
      />
    );

    const touchables = root.findAllByType('TouchableOpacity');
    expect(touchables.length).toBeGreaterThan(0);
    // First touchable is system default
    fireEvent.press(touchables[0]);
    expect(onSelectVoice).toHaveBeenCalledWith(undefined);
  });

  it('calls onSelectVoice with voice id when a Turkish voice is pressed', () => {
    const onSelectVoice = jest.fn();
    const { root } = render(
      <TtsVoiceSelectCard
        voices={mockVoices}
        selectedVoiceId={undefined}
        onSelectVoice={onSelectVoice}
        colors={colors}
        language="tr"
      />
    );

    const touchables = root.findAllByType('TouchableOpacity');
    // Second touchable is first voice in list
    fireEvent.press(touchables[1]);
    expect(onSelectVoice).toHaveBeenCalledWith('tr-tr-x-dfg-local');
  });

  it('handles English language mode properly', () => {
    const onSelectVoice = jest.fn();
    const { root } = render(
      <TtsVoiceSelectCard
        voices={mockVoices}
        selectedVoiceId="en-us-x-sfg-local"
        onSelectVoice={onSelectVoice}
        colors={colors}
        language="en"
      />
    );
    expect(root).toBeTruthy();
  });

  it('handles empty voice list gracefully with fallback', () => {
    const onSelectVoice = jest.fn();
    const { root } = render(
      <TtsVoiceSelectCard
        voices={[]}
        selectedVoiceId={undefined}
        onSelectVoice={onSelectVoice}
        colors={colors}
        language="tr"
      />
    );
    expect(root).toBeTruthy();
  });
});
