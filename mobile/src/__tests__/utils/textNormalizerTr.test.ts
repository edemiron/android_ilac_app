import {
  numberToTurkishWords,
  normalizeDecimalNumber,
  normalizeDosageTr,
  normalizeInstructionTr,
  normalizeInstructionEn,
  buildNormalizedReminderSentence,
} from '../../utils/textNormalizerTr';

describe('Text Normalizer TR (Klinik Fonetik Metin Motoru)', () => {
  describe('numberToTurkishWords', () => {
    it('should correctly convert single digits', () => {
      expect(numberToTurkishWords(0)).toBe('sıfır');
      expect(numberToTurkishWords(1)).toBe('bir');
      expect(numberToTurkishWords(5)).toBe('beş');
      expect(numberToTurkishWords(9)).toBe('dokuz');
    });

    it('should correctly convert tens and two digits', () => {
      expect(numberToTurkishWords(10)).toBe('on');
      expect(numberToTurkishWords(15)).toBe('on beş');
      expect(numberToTurkishWords(20)).toBe('yirmi');
      expect(numberToTurkishWords(42)).toBe('kırk iki');
      expect(numberToTurkishWords(99)).toBe('doksan dokuz');
    });

    it('should correctly convert hundreds and thousands', () => {
      expect(numberToTurkishWords(100)).toBe('yüz');
      expect(numberToTurkishWords(250)).toBe('iki yüz elli');
      expect(numberToTurkishWords(500)).toBe('beş yüz');
      expect(numberToTurkishWords(1000)).toBe('bin');
      expect(numberToTurkishWords(1500)).toBe('bin beş yüz');
      expect(numberToTurkishWords(2026)).toBe('iki bin yirmi altı');
    });
  });

  describe('normalizeDecimalNumber', () => {
    it('should handle special fractions', () => {
      expect(normalizeDecimalNumber('1/2')).toBe('yarım');
      expect(normalizeDecimalNumber('0.5')).toBe('yarım');
      expect(normalizeDecimalNumber('1/4')).toBe('çeyrek');
      expect(normalizeDecimalNumber('0.25')).toBe('çeyrek');
      expect(normalizeDecimalNumber('3/4')).toBe('üç çeyrek');
      expect(normalizeDecimalNumber('0.75')).toBe('üç çeyrek');
      expect(normalizeDecimalNumber('1.5')).toBe('bir buçuk');
      expect(normalizeDecimalNumber('2.5')).toBe('iki buçuk');
    });
  });

  describe('normalizeDosageTr', () => {
    it('should convert standard medicine dosages into words', () => {
      expect(normalizeDosageTr('500 mg')).toBe('beş yüz miligram');
      expect(normalizeDosageTr('500mg')).toBe('beş yüz miligram');
      expect(normalizeDosageTr('10 ml')).toBe('on mililitre');
      expect(normalizeDosageTr('100 mcg')).toBe('yüz mikrogram');
      expect(normalizeDosageTr('1 tb')).toBe('bir tablet');
      expect(normalizeDosageTr('2 tablet')).toBe('iki tablet');
      expect(normalizeDosageTr('1 ölçek')).toBe('bir ölçek');
      expect(normalizeDosageTr('5 damla')).toBe('beş damla');
    });

    it('should convert fractional dosages', () => {
      expect(normalizeDosageTr('1/2 tb')).toBe('yarım tablet');
      expect(normalizeDosageTr('1/4 tablet')).toBe('çeyrek tablet');
      expect(normalizeDosageTr('1.5 ölçek')).toBe('bir buçuk ölçek');
    });

    it('should convert per-day usage formats', () => {
      expect(normalizeDosageTr('1x1')).toBe('günde bir defa');
      expect(normalizeDosageTr('2x1')).toBe('günde iki defa');
      expect(normalizeDosageTr('3x1')).toBe('günde üç defa');
      expect(normalizeDosageTr('1x2')).toBe('günde bir defa iki adet');
    });
  });

  describe('normalizeInstructionTr & En', () => {
    it('should normalize Turkish instructions to clear medical phrases', () => {
      expect(normalizeInstructionTr('before_meal')).toBe('aç karnına');
      expect(normalizeInstructionTr('after_meal')).toBe('tok karnına');
      expect(normalizeInstructionTr('tok')).toBe('tok karnına');
      expect(normalizeInstructionTr('aç')).toBe('aç karnına');
      expect(normalizeInstructionTr('with_meal')).toBe('yemekle birlikte');
      expect(normalizeInstructionTr('any_time')).toBe('aç veya tok karnına');
      expect(normalizeInstructionTr('fark etmez')).toBe('aç veya tok karnına');
    });

    it('should normalize English instructions', () => {
      expect(normalizeInstructionEn('before_meal')).toBe('before meal');
      expect(normalizeInstructionEn('after_meal')).toBe('after meal');
      expect(normalizeInstructionEn('with_meal')).toBe('with meal');
    });
  });

  describe('buildNormalizedReminderSentence', () => {
    it('should build a complete, natural Turkish reminder sentence', () => {
      const sentence = buildNormalizedReminderSentence(
        'Parasetamol',
        '500 mg',
        'after_meal',
        'tr'
      );
      expect(sentence).toBe(
        'İlaç zamanı!, Parasetamol, beş yüz miligram. Lütfen tok karnına alınız.'
      );
    });

    it('should respect sentence options (e.g. speakDosage false)', () => {
      const sentence = buildNormalizedReminderSentence(
        'Aspirin',
        '100 mg',
        'before_meal',
        'tr',
        {
          speakMedicineName: true,
          speakDosage: false,
          speakInstructions: true,
        }
      );
      expect(sentence).toBe(
        'İlaç zamanı!, Aspirin. Lütfen aç karnına alınız.'
      );
    });

    it('should build an English sentence correctly', () => {
      const sentence = buildNormalizedReminderSentence(
        'Aspirin',
        '100 mg',
        'before_meal',
        'en'
      );
      expect(sentence).toBe(
        'Medicine time!, Aspirin, 100 mg. Please take before meal.'
      );
    });
  });
});
