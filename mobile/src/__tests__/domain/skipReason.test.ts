import { describeSkipReason } from '../../domain/skipReason';

describe('describeSkipReason', () => {
  it('nedeni dilinde, notu varsa yanında yazar', () => {
    expect(describeSkipReason({ skipReason: 'side_effect' }, 'tr')).toBe('Yan etki');
    expect(describeSkipReason({ skipReason: 'side_effect' }, 'en')).toBe('Side effect');
    expect(describeSkipReason({ skipReason: 'other', skipReasonNote: 'tahlil günü' }, 'tr')).toBe(
      'Diğer: tahlil günü'
    );
  });

  it('neden yoksa boş, bilinmiyorsa kendisi', () => {
    expect(describeSkipReason({}, 'tr')).toBe('');
    expect(describeSkipReason({ skipReason: 'yeni_neden' }, 'tr')).toBe('yeni_neden');
  });
});
