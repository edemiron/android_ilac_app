/**
 * clinicalMedicineDeduction.test.ts
 *
 * Barkod ve TİTCK ilaç veri modelinden Form, Dozaj, Sıklık ve Kullanım Talimatı
 * otomatik çıkarım test paketi.
 */

import {
  deduceMedicineForm,
  deduceDosage,
  deduceFrequencyAndInstruction,
  deduceMedicineDetails,
  normalizeDeductionText,
  normalizeMedicineForm,
} from '../../utils/clinicalMedicineDeduction';
import { MEDICINE_FORMS } from '../../utils/medicineForms';

describe('clinicalMedicineDeduction', () => {
  describe('normalizeDeductionText', () => {
    it('normalizes Turkish characters and accents to lowercase latin', () => {
      expect(normalizeDeductionText('İLAÇ Şurubu Çiğneme Kapsülü')).toBe(
        'ilac surubu cigneme kapsulu'
      );
      expect(normalizeDeductionText('')).toBe('');
      expect(normalizeDeductionText(undefined)).toBe('');
    });
  });

  describe('deduceMedicineForm', () => {
    it('detects tablet forms accurately', () => {
      expect(deduceMedicineForm('PAROL 500 MG TABLET')).toBe('tablet');
      expect(deduceMedicineForm('APRANAX FORTE 550 MG FILM TABLET')).toBe('tablet');
      expect(deduceMedicineForm('DILATREND 6.25 MG KOMPRIME')).toBe('tablet');
      expect(deduceMedicineForm('CORASPIN 100 MG ENTERIK KAPLI DRAJE')).toBe('tablet');
      expect(deduceMedicineForm('RILATIF 10 MG EFARVESAN TAB')).toBe('tablet');
    });

    it('detects capsule forms accurately', () => {
      expect(deduceMedicineForm('NEXIUM 40 MG ENTERIK KAPSUL')).toBe('capsule');
      expect(deduceMedicineForm('KLASID 500 MG SERT JELATIN KAPSUL')).toBe('capsule');
      expect(deduceMedicineForm('GABATEVA 300 MG KAPS.')).toBe('capsule');
    });

    it('detects syrup and suspension forms', () => {
      expect(deduceMedicineForm('CALPOL 120 MG/5 ML SURUP')).toBe('syrup');
      expect(deduceMedicineForm('KLACID 125 MG/5 ML PEDIATRIK SUSPANSIYON')).toBe('syrup');
      expect(deduceMedicineForm('VENTOLIN SURUP')).toBe('syrup');
      expect(deduceMedicineForm('MUCOVIT C ELIKSIR')).toBe('syrup');
    });

    it('detects drops with high priority over liquids', () => {
      expect(deduceMedicineForm('TOBRADEX OFTALMIK DAMLA')).toBe('drops');
      expect(deduceMedicineForm('DEVIT-3 ORAL DAMLA 15 ML')).toBe('drops');
      expect(deduceMedicineForm('OTRIVINE GOZ DAMLASI')).toBe('drops');
    });

    it('detects spray forms accurately', () => {
      expect(deduceMedicineForm('ILLIADIN NAZAL SPREY 10 ML')).toBe('spray');
      expect(deduceMedicineForm('OTRIVINE DOZ AYARLI BURUN SPREYI')).toBe('spray');
    });

    it('detects inhaler forms accurately', () => {
      expect(deduceMedicineForm('VENTOLIN INHALER')).toBe('inhaler');
      expect(deduceMedicineForm('FOSTER 100/6 MCG AEROSOL INHALASYON')).toBe('inhaler');
      expect(deduceMedicineForm('AIRMAX DISKUS')).toBe('inhaler');
    });

    it('detects injection forms accurately', () => {
      expect(deduceMedicineForm('NOVALGIN 1 G/2 ML AMPUL')).toBe('injection');
      expect(deduceMedicineForm('CLEXANE 4000 ANTI-XA ENJEKSIYONLUK COZELTI')).toBe('injection');
      expect(deduceMedicineForm('HUMALOG FLAKON')).toBe('injection');
    });

    it('detects creams and ointments accurately', () => {
      expect(deduceMedicineForm('FUCIDIN %2 KREM')).toBe('cream');
      expect(deduceMedicineForm('TERRAMYCIN GOZ MERHEMI')).toBe('cream');
      expect(deduceMedicineForm('VOLTAREN EMULGEL %1 JEL')).toBe('cream');
    });

    it('detects powder, sachets, and suppositories', () => {
      expect(deduceMedicineForm('TYLOLHOT PEDIATRIK SASE')).toBe('powder');
      expect(deduceMedicineForm('MONUROL 3 G GRANUL')).toBe('powder');
      expect(deduceMedicineForm('PARANAZ SUPPOZITUVAR')).toBe('suppository');
      expect(deduceMedicineForm('PROCTO-GLYVENOL FITIL')).toBe('suppository');
      expect(deduceMedicineForm('NICOTINELL TTS 10 FLASTER')).toBe('patch');
    });

    it.each([
      ['BATTICON %10 TOPIKAL COZELTI (100 ML)', 'cream'],
      ['% 0,9 SODYUM KLORUR SOLUSYONU 1000 ML(SETLI)', 'injection'],
      ['VEGAFERON 100 MG/5 ML ORAL COZELTI ( 20 FLAKON)', 'syrup'],
      ['FLUREND PLUS % 0,25 + % 0,12 GARGARA (200 ML/SISE)', 'other'],
    ])('trusts the catalogue form over words in the name: %s → %s', (name, form) => {
      expect(deduceMedicineDetails({ name, titckForm: form, fromCatalogue: true }).form).toBe(form);
    });

    it.each([
      ['PAROL 500 MG TABLET', 'other', 'tablet'],
      ['SEF 500 MG/5 ML ORAL SUSPANSIYON', 'injection', 'syrup'],
    ])('treats the form of any other source as a hint only: %s (%s)', (name, hint, form) => {
      expect(deduceMedicineDetails({ name, titckForm: hint }).form).toBe(form);
    });

    it('does not read "çiğneme" as a needle or a brand starting with "Drop" as drops', () => {
      expect(deduceMedicineForm('SINMONT 4 MG 28 CIGNEME TABLETI')).toBe('tablet');
      expect(deduceMedicineForm('DROPIA 15 MG 30 TABLET')).toBe('tablet');
      expect(deduceMedicineForm('MULTI-TABS VITAMIN ACD DROPS')).toBe('drops');
      expect(deduceMedicineForm('XYZ HAZIR IGNE')).toBe('injection');
    });

    it('uses titckForm metadata if name does not contain the form explicitly', () => {
      expect(deduceMedicineForm('CALPOL 120 MG', 'ŞURUP')).toBe('syrup');
      expect(deduceMedicineForm('EUTHYROX 50 MCG', 'TABLET')).toBe('tablet');
    });

    it('keeps an "injection" hint only when no other word names the form', () => {
      expect(deduceMedicineForm('LANTUS 100 U/ML', 'injection')).toBe('injection');
      expect(deduceMedicineForm('SEF ORAL SUSPANSIYON', 'injection')).toBe('syrup');
    });

    it('defaults to tablet when unknown', () => {
      expect(deduceMedicineForm('BILINMEYEN ILAC XYZ')).toBe('tablet');
    });
  });

  describe('normalizeMedicineForm', () => {
    it.each(MEDICINE_FORMS.map(form => [form]))('keeps the known code %s', form => {
      expect(normalizeMedicineForm(form)).toBe(form);
      expect(normalizeMedicineForm(` ${form.toUpperCase()} `)).toBe(form);
    });

    it('does not guess: unrecognised text is "other", a missing value is undefined', () => {
      expect(normalizeMedicineForm('ovül')).toBe('other');
      [undefined, null, '', '  ', 3, {}].forEach(value =>
        expect(normalizeMedicineForm(value)).toBeUndefined()
      );
    });

    it.each([['null'], ['unknown'], ['N/A'], ['-'], ['Bilinmiyor'], ['belirtilmemiş']])(
      'treats the placeholder "%s" as a missing value',
      text => {
        expect(normalizeMedicineForm(text)).toBeUndefined();
      }
    );

    it.each([
      ['topikal çözelti', 'other'],
      ['cilt solüsyonu', 'other'],
      ['kulak solüsyonu', 'other'],
      ['oral süspansiyon için dağılabilir tablet', 'other'],
      ['içilebilir ampul', 'other'],
      ['oral süspansiyon (ölçü enjektörlü)', 'other'],
      ['oftalmik merhem', 'other'],
      ['nazal merhem', 'other'],
    ])('is "other" when the route contradicts the matched word: %s', (text, form) => {
      expect(normalizeMedicineForm(text)).toBe(form);
    });

    it.each([
      ['oral çözelti', 'syrup'],
      ['oral süspansiyon hazırlamak için kuru toz', 'syrup'],
      ['göz damlası, çözelti', 'drops'],
      ['göz merhemi', 'cream'],
      ['burun spreyi, çözelti', 'spray'],
      ['enjeksiyonluk çözelti için toz', 'injection'],
      ['powder for solution for injection', 'injection'],
      ['inhalation powder', 'inhaler'],
      ['inhalasyon kapsülü', 'inhaler'],
      ['ağızda dağılan tablet', 'tablet'],
    ])('keeps an unambiguous text: %s → %s', (text, form) => {
      expect(normalizeMedicineForm(text)).toBe(form);
    });
  });

  describe('deduceDosage', () => {
    it('extracts mg values from medicine name', () => {
      const result = deduceDosage('PAROL 500 MG TABLET', undefined, 'tablet');
      expect(result.dosage).toBe('500 MG');
      expect(result.dosageAmount).toBe('1');
    });

    it('extracts compound or ratio dosages for syrups', () => {
      const result = deduceDosage('CALPOL 120 MG/5 ML SURUP', undefined, 'syrup');
      expect(result.dosage).toBe('120 MG/5 ML');
      expect(result.dosageAmount).toBe('5');
    });

    it('extracts decimal dosages correctly', () => {
      const result = deduceDosage('DILATREND 6.25 MG TABLET', undefined, 'tablet');
      expect(result.dosage).toBe('6.25 MG');
      expect(result.dosageAmount).toBe('1');
    });

    it('extracts percentage values for creams', () => {
      const result = deduceDosage('FUCIDIN %2 KREM', undefined, 'cream');
      expect(result.dosage).toBe('%2');
      expect(result.dosageAmount).toBe('1');
    });

    it('extracts microgram (mcg) values', () => {
      const result = deduceDosage('EUTHYROX 50 MCG TABLET', undefined, 'tablet');
      expect(result.dosage).toBe('50 MCG');
      expect(result.dosageAmount).toBe('1');
    });

    it.each([
      ['CARDOFIX PLUS 10/160/25 MG 28 FILM KAPLI TABLET', '10/160/25 MG'],
      ['DEPOSILIN 1.200.000 IU ENJEKSIYONLUK COZELTI', '1.200.000 IU'],
      ['KLAVUNAT ES 600/42,9 MG ORAL SUSPANSIYON', '600/42,9 MG'],
      ['BREZIVA 137 MCG + 50 MCG BURUN SPREYI', '137 MCG + 50 MCG'],
      ['A-FERIN PLUS PEDIYATRIK SURUP', '1 MG + 15 MG + 160 MG/5 ML'],
    ])('uses the catalogue dosage as written instead of trimming it: %s', (name, rawDosage) => {
      expect(deduceMedicineDetails({ name, rawDosage, fromCatalogue: true }).dosage).toBe(
        rawDosage
      );
    });

    it('does not read a needle gauge as a dosage when the catalogue has none', () => {
      const result = deduceMedicineDetails({
        name: 'NOVOFINE 31G 6MM IGNE UCU',
        rawDosage: '',
        titckForm: 'other',
        fromCatalogue: true,
      });
      expect(result.form).toBe('other');
      expect(result.dosage).toBe('1 doz');
    });

    it('does not take the package count of another source as the dosage', () => {
      expect(deduceDosage('PAROL 500 MG TABLET', '30 tablet', 'tablet').dosage).toBe('500 MG');
    });

    it('reads the dosage from the name when the source has none', () => {
      expect(deduceDosage('PAROL 500 MG TABLET', '', 'tablet').dosage).toBe('500 MG');
      expect(deduceDosage('PAROL 500 MG TABLET', '  ', 'tablet').dosage).toBe('500 MG');
    });

    it('defaults dosage amount intelligently by form if not in name', () => {
      expect(deduceDosage('XYZ SURUP', undefined, 'syrup').dosageAmount).toBe('5');
      expect(deduceDosage('XYZ DAMLA', undefined, 'drops').dosageAmount).toBe('2');
      expect(deduceDosage('XYZ SPREY', undefined, 'spray').dosageAmount).toBe('1');
    });
  });

  describe('deduceFrequencyAndInstruction', () => {
    it('BID yalnız sıklığı belirler; aç/tok ilacın kendi kuralından gelir', () => {
      const result = deduceFrequencyAndInstruction('AUGMENTIN-BID 1000 MG FILM TABLET');
      expect(result.frequency).toBe(2);
      expect(result.instruction).toBe('after_meal');
      expect(result.reason).toContain('BID');
    });

    it('detects TID indicators and defaults to 3x', () => {
      const result = deduceFrequencyAndInstruction('KLASID-TID 500 MG TABLET');
      expect(result.frequency).toBe(3);
    });

    it.each([
      ['BETMIGA BID 50 MG TABLET', 2],
      ['BETMIGA B.I.D. 50 MG TABLET', 2],
      ['BETMIGA-TID 50 MG TABLET', 3],
      ['BETMIGA QID 50 MG TABLET', 4],
    ])('"%s": tanınmayan ilaçta sıklık okunur, talimat uydurulmaz', (name, frequency) => {
      const result = deduceFrequencyAndInstruction(name);
      expect(result.frequency).toBe(frequency);
      expect(result.instruction).toBeUndefined();
    });

    it('BID, ilacın "aç karnına" kuralını ezmez', () => {
      const result = deduceFrequencyAndInstruction('NEXIUM BID 40 MG KAPSUL');
      expect(result.frequency).toBe(2);
      expect(result.instruction).toBe('before_meal');
    });

    it('detects Proton Pump Inhibitors (PPI) and sets 1x before meal / empty stomach', () => {
      const nexium = deduceFrequencyAndInstruction('NEXIUM 40 MG KAPSUL');
      expect(nexium.frequency).toBe(1);
      expect(nexium.instruction).toBe('before_meal');

      const panto = deduceFrequencyAndInstruction('PANTO 40 MG TABLET');
      expect(panto.frequency).toBe(1);
      expect(panto.instruction).toBe('before_meal');

      const atcPpi = deduceFrequencyAndInstruction('MIGREX 20 MG', 'A02BC01');
      expect(atcPpi.frequency).toBe(1);
      expect(atcPpi.instruction).toBe('before_meal');
    });

    it('detects Statins and sets 1x before sleep', () => {
      const lipitor = deduceFrequencyAndInstruction('LIPITOR 20 MG FILM TABLET');
      expect(lipitor.frequency).toBe(1);
      expect(lipitor.instruction).toBe('before_sleep');

      const crestor = deduceFrequencyAndInstruction('CRESTOR 10 MG TABLET');
      expect(crestor.frequency).toBe(1);
      expect(crestor.instruction).toBe('before_sleep');

      const atcStatin = deduceFrequencyAndInstruction('GENERIC STATIN', 'C10AA05');
      expect(atcStatin.frequency).toBe(1);
      expect(atcStatin.instruction).toBe('before_sleep');
    });

    it('detects Levothyroxine and sets 1x before breakfast', () => {
      const euthyrox = deduceFrequencyAndInstruction('EUTHYROX 50 MCG TABLET');
      expect(euthyrox.frequency).toBe(1);
      expect(euthyrox.instruction).toBe('before_meal');
    });

    it('detects NSAIDs and sets after meal to protect gastrointestinal mucosa', () => {
      const apranax = deduceFrequencyAndInstruction('APRANAX FORTE 550 MG');
      expect(apranax.instruction).toBe('after_meal');

      const arveles = deduceFrequencyAndInstruction('ARVELES 25 MG FILM TABLET');
      expect(arveles.instruction).toBe('after_meal');

      const majezik = deduceFrequencyAndInstruction('MAJEZIK 100 MG FILM TABLET');
      expect(majezik.instruction).toBe('after_meal');
    });

    it('detects Retard / Prolonged Release formulations and sets 1x daily', () => {
      const retard = deduceFrequencyAndInstruction('DILATREND RETARD 25 MG');
      expect(retard.frequency).toBe(1);

      const chrono = deduceFrequencyAndInstruction('DEPAKINE CHRONO 500 MG');
      expect(chrono.frequency).toBe(1);
    });

    it('sets appropriate default for eye and ear drops (2x daily)', () => {
      const drops = deduceFrequencyAndInstruction(
        'TOBRADEX GOZ DAMLASI',
        undefined,
        undefined,
        'drops'
      );
      expect(drops.frequency).toBe(2);
    });
  });

  describe('deduceMedicineDetails', () => {
    it('integrates form, dosage, frequency, and produces a complete clinical deduction object', () => {
      const input = {
        name: 'AUGMENTIN-BID 1000 MG 14 FILM TABLET',
        rawDosage: '1000 MG',
        titckForm: 'FILM TABLET',
        atcCode: 'J01CR02',
        genericName: 'Amoksisilin ve enzim inhibitoru',
      };

      const result = deduceMedicineDetails(input);

      expect(result.form).toBe('tablet');
      expect(result.dosage).toBe('1000 MG');
      expect(result.dosageAmount).toBe('1');
      expect(result.frequency).toBe(2);
      expect(result.instruction).toBe('after_meal');
      expect(result.autoTimes).toEqual(['08:00', '21:00']);
      expect(result.badgeText).toContain('Tablet');
      expect(result.badgeText).toContain('1000 MG');
      expect(result.badgeText).toContain('2x');
      expect(result.badgeText).toContain('Tok Karnına');
    });

    it('correctly handles liquid syrup antibiotic', () => {
      const input = {
        name: 'KLACID 125 MG/5 ML PEDIATRIK SUSPANSIYON',
        titckForm: 'SÜSPANSİYON',
      };

      const result = deduceMedicineDetails(input);

      expect(result.form).toBe('syrup');
      expect(result.dosage).toBe('125 MG/5 ML');
      expect(result.dosageAmount).toBe('5');
      expect(result.instruction).toBe('after_meal');
    });

    it('correctly handles morning fasting drug (PPI)', () => {
      const input = {
        name: 'LANSOR 30 MG MIKROPELLET KAPSUL',
        atcCode: 'A02BC03',
      };

      const result = deduceMedicineDetails(input);

      expect(result.form).toBe('capsule');
      expect(result.dosage).toBe('30 MG');
      expect(result.frequency).toBe(1);
      expect(result.instruction).toBe('before_meal');
      expect(result.autoTimes).toEqual(['08:00']);
    });

    it('correctly handles Novaqua %1,4 + %0,6 Tek Dozluk Göz Damlası (from product box)', () => {
      const input = {
        name: 'Novaqua %1,4 + %0,6 Tek Dozluk Göz Damlası, Çözelti',
      };

      const result = deduceMedicineDetails(input);

      expect(result.form).toBe('drops');
      expect(result.dosage).toBe('%1,4 + %0,6');
      expect(result.dosageAmount).toBe('1');
      expect(result.frequency).toBe(2);
      expect(result.instruction).toBe('any_time');
      expect(result.badgeText).toContain('Damla');
      expect(result.badgeText).toContain('%1,4 + %0,6');
      expect(result.badgeText).toContain('2x');
      expect(result.badgeText).toContain('Fark Etmez');
    });

    it('correctly handles Novaqua barcode 8699525610171 where TİTCK form was misclassified as injection due to flakon', () => {
      const input = {
        name: 'NOVAQUA TEK DOZLUK GOZ DAMLASI 30 FLAKON',
        titckForm: 'injection',
        atcCode: 'S01XA20',
        genericName: 'artificial tears and other indifferent preparations',
      };

      const result = deduceMedicineDetails(input);

      expect(result.form).toBe('drops'); // Override injection with drops due to Göz Damlası priority
      expect(result.dosage).toBe('1 flakon');
      expect(result.dosageAmount).toBe('1');
      expect(result.frequency).toBe(2);
      expect(result.instruction).toBe('any_time');
      expect(result.badgeText).toContain('Damla');
      expect(result.badgeText).toContain('1 flakon');
    });
  });
});
