/**
 * Alarm ekranı tablet yerleşimi: geniş/uzun ekranda saat + ilaç kartı üstte/altta
 * dağılıp ortada büyük boşluk bırakıyordu. Tablette içerik dikeyde ortalanır ve
 * eylem düğmeleri okunur genişlikte ortalanır; telefon yerleşimi AYNEN kalır.
 */
import React from 'react';
import { render } from '@testing-library/react-native';
import { layout } from '../../theme/tokens';

let mockWidth = 360;
let mockHeight = 800;

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
  useWindowDimensions: () => ({
    width: mockWidth,
    height: mockHeight,
    scale: 2,
    fontScale: 1,
  }),
}));

jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));
jest.mock('../../screens/AlarmScreen/hooks/useAlarmController', () => ({
  useAlarmController: jest.fn(),
}));
jest.mock('../../screens/AlarmScreen/hooks/useLockScreenConcealment', () => ({
  useLockScreenConcealment: jest.fn(() => false),
}));
jest.mock('../../screens/AlarmScreen/hooks/useOpenAlarmRecord', () => ({
  useOpenAlarmRecord: jest.fn(),
}));
jest.mock('../../utils/notifications/content', () => ({ HIDDEN_MEDICINE_NAME: '***' }));
jest.mock('../../components/common/SkipReasonModal', () => ({
  SkipReasonModal: 'SkipReasonModal',
}));
jest.mock('../../components/common/MissedDoseTriageModal', () => ({
  MissedDoseTriageModal: 'MissedDoseTriageModal',
}));
jest.mock('../../screens/AlarmScreen/components/AlarmTimeHeader', () => ({
  AlarmTimeHeader: 'AlarmTimeHeader',
}));
jest.mock('../../screens/AlarmScreen/components/AlarmMedicineCard', () => ({
  AlarmMedicineCard: 'AlarmMedicineCard',
}));
jest.mock('../../screens/AlarmScreen/components/AlarmActionButtons', () => ({
  AlarmActionButtons: 'AlarmActionButtons',
}));

import AlarmScreen from '../../screens/AlarmScreen';
import { useAlarmController } from '../../screens/AlarmScreen/hooks/useAlarmController';

type Flat = Record<string, unknown>;
const flat = (style: unknown): Flat =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean)) as Flat;

function renderAlarm() {
  (useAlarmController as jest.Mock).mockReturnValue({
    navigation: { reset: jest.fn() },
    medicine: { id: 'm1', name: 'Aspirin', dosage: '500mg', color: '#4ECDC4' },
    isTestMode: false,
    t: (k: string) => k,
    language: 'tr',
    currentTime: '08:00',
    currentDate: 'Pazar',
    instructionDisplayText: '',
    instructionIconName: 'food',
    pulseAnim: {},
    canSnooze: true,
    remainingSnoozes: 3,
    snoozeDuration: 5,
    skipModalVisible: false,
    handleCancelSkip: jest.fn(),
    missedDoseModalVisible: false,
    setMissedDoseModalVisible: jest.fn(),
    plannedDoseAt: null,
    handleTake: jest.fn(),
    handleSkip: jest.fn(),
    handleConfirmSkip: jest.fn(),
    handleSnooze: jest.fn(),
  });
  const r = render(<AlarmScreen />);
  const scroll = r.UNSAFE_root.findByType('ScrollView');
  const buttons = r.UNSAFE_root.findByType('AlarmActionButtons');
  return { scroll: flat(scroll.props.contentContainerStyle), actionsWrap: buttons.parent };
}

describe('AlarmScreen tablet yerleşimi', () => {
  afterEach(() => {
    mockWidth = 360;
    mockHeight = 800;
  });

  it('telefonda içerik space-between kalır, eylem kutusu ek stil almaz', () => {
    const { scroll, actionsWrap } = renderAlarm();
    expect(scroll.justifyContent).toBe('space-between');
    expect(scroll.gap).toBeUndefined();
    expect(actionsWrap?.props.style).toBeUndefined();
  });

  it('tablette (800x1280) içerik dikeyde ortalanır', () => {
    mockWidth = 800;
    mockHeight = 1280;
    const { scroll } = renderAlarm();
    expect(scroll.justifyContent).toBe('center');
    expect(scroll.flexGrow).toBe(1);
  });

  it('tablette eylem düğmeleri okunur genişlikte ve ortalı', () => {
    mockWidth = 800;
    mockHeight = 1280;
    const { actionsWrap } = renderAlarm();
    const style = flat(actionsWrap?.props.style);
    expect(style.maxWidth).toBe(layout.readableContentMaxWidth);
    expect(style.alignSelf).toBe('center');
    expect(style.width).toBe('100%');
  });

  it('kısa kenarı 600dp altı (geniş ama kısa pencere) tablet sayılmaz', () => {
    mockWidth = 1000;
    mockHeight = 500;
    expect(renderAlarm().scroll.justifyContent).toBe('space-between');
  });
});
