/** Arama alanı: tam adıyla okunur, temizleme düğmesi yeterince büyüktür. */
import { fireEvent, render } from '@testing-library/react-native';
import { flatStyle } from '../../helpers/kutuTestKit';

jest.mock('react-native', () => require('../../helpers/kutuTestKit').reactNativeMock());
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../contexts/ThemeContext', () => ({ useTheme: () => ({ colors: {} }) }));

import { ClinicalSearchBar } from '../../../components/common/ClinicalSearchBar';

describe('ClinicalSearchBar', () => {
  const setup = (value: string, senior = false) => {
    const onChangeText = jest.fn();
    const view = render(
      <ClinicalSearchBar
        value={value}
        onChangeText={onChangeText}
        placeholder="İlaç ara"
        accessibilityLabel="İlaç adı ya da etken madde ara"
        clearLabel="Aramayı temizle"
        senior={senior}
      />
    );
    return { ...view, onChangeText };
  };

  it('alan tam adıyla bulunur ve en az 48dp yüksekliktedir', () => {
    const { getByLabelText, onChangeText } = setup('');
    const input = getByLabelText('İlaç adı ya da etken madde ara');
    expect(flatStyle(input.props.style).minHeight).toBeGreaterThanOrEqual(48);
    fireEvent.changeText(input, 'parol');
    expect(onChangeText).toHaveBeenCalledWith('parol');
  });

  it('temizleme düğmesi yalnız yazı varken çıkar ve alanı boşaltır', () => {
    expect(setup('').queryByLabelText('Aramayı temizle')).toBeNull();
    const { getByLabelText, onChangeText } = setup('parol');
    fireEvent.press(getByLabelText('Aramayı temizle'));
    expect(onChangeText).toHaveBeenCalledWith('');
  });

  it.each([
    [false, 48],
    [true, 56],
  ])('Kolay Mod %s iken temizleme düğmesi %idp', (senior, size) => {
    const clear = setup('parol', senior).getByLabelText('Aramayı temizle');
    expect(flatStyle(clear.props.style)).toMatchObject({ width: size, height: size });
  });
});
