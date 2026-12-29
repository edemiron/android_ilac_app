import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { SkipReasonModal } from '../../components/common/SkipReasonModal';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  Modal: 'Modal',
  Pressable: 'Pressable',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'android', select: (objs: any) => objs.android ?? objs.default },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Mock contexts
jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      card: '#ffffff',
      border: '#e2e8f0',
      text: '#0f172a',
      textSecondary: '#64748b',
      primary: '#4ecdc4',
      inputBackground: '#f8fafc',
    },
    isDark: false,
  }),
}));

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'tr',
    t: (key: string) => key,
  }),
}));

describe('SkipReasonModal', () => {
  it('renders correctly when visible', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();

    const { getByText } = render(
      <SkipReasonModal
        visible={true}
        medicineName="Parol 500mg"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(getByText('İlacı atlama nedeni')).toBeTruthy();
    expect(getByText('Parol 500mg')).toBeTruthy();
    expect(getByText('Yan etki yaptı / Rahatsız etti')).toBeTruthy();
  });

  it('calls onConfirm with selected reason', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();

    const { getByText } = render(
      <SkipReasonModal
        visible={true}
        medicineName="Parol 500mg"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    // Click "İlacım bitti / Yanımda yok"
    fireEvent.press(getByText('İlacım bitti / Yanımda yok'));

    // Click confirm
    fireEvent.press(getByText('Atla ve kaydet'));

    expect(onConfirm).toHaveBeenCalledWith('out_of_stock', undefined);
  });

  it('calls onCancel when cancel button is clicked', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();

    const { getByText } = render(
      <SkipReasonModal
        visible={true}
        medicineName="Parol 500mg"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    fireEvent.press(getByText('Vazgeç'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  describe('neden seçimi', () => {
    const REASONS = [
      'Yan etki yaptı / Rahatsız etti',
      'İlacım bitti / Yanımda yok',
      'Kendimi iyi hissediyorum',
      'Doktor / Eczacı önerisi ile',
      'Zamanı çok geçti / Unuttum',
      'Diğer / Açıklama ekle',
    ];
    const isChecked = (view: ReturnType<typeof render>, label: string) =>
      view.getByLabelText(label).props.accessibilityState.checked;
    const renderModal = (onConfirm = jest.fn(), onCancel = jest.fn()) => {
      const view = render(<SkipReasonModal visible onConfirm={onConfirm} onCancel={onCancel} />);
      return { ...view, onConfirm, onCancel };
    };

    it('nedenler tek seçimli radyo satırıdır ve baştan hiçbiri seçili değildir', () => {
      const view = renderModal();

      for (const label of REASONS) {
        expect(view.getByLabelText(label).props.accessibilityRole).toBe('radio');
        expect(isChecked(view, label)).toBe(false);
      }

      fireEvent.press(view.getByLabelText(REASONS[1]));
      fireEvent.press(view.getByLabelText(REASONS[2]));

      expect(REASONS.filter(label => isChecked(view, label))).toEqual([REASONS[2]]);
    });

    it('neden seçilmeden Atla ve kaydet kapalıdır ve kayıt göndermez', () => {
      const { getByLabelText, onConfirm } = renderModal();

      expect(getByLabelText('Atla ve kaydet').props.accessibilityState.disabled).toBe(true);
      fireEvent.press(getByLabelText('Atla ve kaydet'));
      expect(onConfirm).not.toHaveBeenCalled();

      fireEvent.press(getByLabelText(REASONS[0]));
      expect(getByLabelText('Atla ve kaydet').props.accessibilityState.disabled).toBe(false);
    });

    it('Diğer için yazılan not yalnız Diğer seçiliyken kayda gider', () => {
      const withNote = renderModal();
      fireEvent.press(withNote.getByLabelText(REASONS[5]));
      fireEvent.changeText(withNote.getByLabelText('Açıklama'), '  Mide bulandı  ');
      fireEvent.press(withNote.getByLabelText('Atla ve kaydet'));
      expect(withNote.onConfirm).toHaveBeenCalledWith('other', 'Mide bulandı');

      const switched = renderModal();
      fireEvent.press(switched.getByLabelText(REASONS[5]));
      fireEvent.changeText(switched.getByLabelText('Açıklama'), 'Gizli not');
      fireEvent.press(switched.getByLabelText(REASONS[1]));
      fireEvent.press(switched.getByLabelText('Atla ve kaydet'));
      expect(switched.onConfirm).toHaveBeenCalledWith('out_of_stock', undefined);
    });

    it('vazgeçip pencere yeniden açılınca seçim ve not sıfırlanır', () => {
      const onCancel = jest.fn();
      const view = renderModal(jest.fn(), onCancel);
      fireEvent.press(view.getByLabelText(REASONS[5]));
      fireEvent.changeText(view.getByLabelText('Açıklama'), 'Eski not');

      fireEvent.press(view.getByText('Vazgeç'));
      expect(onCancel).toHaveBeenCalledTimes(1);
      view.rerender(<SkipReasonModal visible={false} onConfirm={jest.fn()} onCancel={onCancel} />);
      view.rerender(<SkipReasonModal visible onConfirm={jest.fn()} onCancel={onCancel} />);

      expect(REASONS.filter(label => isChecked(view, label))).toEqual([]);
      expect(view.getByLabelText('Atla ve kaydet').props.accessibilityState.disabled).toBe(true);
      fireEvent.press(view.getByLabelText(REASONS[5]));
      expect(view.getByLabelText('Açıklama').props.value).toBe('');
    });

    it('kayıttan sonra da seçim sıfırlanır', () => {
      const view = renderModal();
      fireEvent.press(view.getByLabelText(REASONS[3]));
      fireEvent.press(view.getByLabelText('Atla ve kaydet'));

      expect(view.onConfirm).toHaveBeenCalledWith('doctor_advised', undefined);
      expect(isChecked(view, REASONS[3])).toBe(false);
    });
  });
});
