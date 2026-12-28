import {
  detectFoodInteractions,
  resolveCanonicalIngredient,
  checkDuplicateTherapy,
  evaluateMissedDoseAction,
  getTitckKubKtUrl,
  FOOD_INTERACTION_DETAILS,
} from '../../utils/clinicalSafetyEngine';
import { Medicine } from '../../types';

describe('clinicalSafetyEngine', () => {
  describe('detectFoodInteractions', () => {
    it('detects grapefruit and alcohol for statin/cholesterol drugs', () => {
      const interactions = detectFoodInteractions('Ator 20 mg Film Tablet');
      expect(interactions).toContain('grapefruit');
      expect(interactions).toContain('alcohol');
    });

    it('detects dairy and empty stomach for thyroid medications', () => {
      const interactions = detectFoodInteractions('Euthyrox 50 mcg Tablet');
      expect(interactions).toContain('empty_stomach_strict');
      expect(interactions).toContain('dairy');
    });

    it('detects dairy and sunlight for quinolone/tetracycline antibiotics', () => {
      const interactions = detectFoodInteractions('Cipro 500 mg Film Tablet');
      expect(interactions).toContain('dairy');
      expect(interactions).toContain('sunlight');
    });

    it('detects alcohol risk for paracetamol combinations', () => {
      const interactions = detectFoodInteractions('Parol 500 mg Tablet');
      expect(interactions).toContain('alcohol');
    });

    it('detects vitamin_k for Turkish warfarin spellings (Kumadin, Orfarin)', () => {
      expect(detectFoodInteractions('Kumadin 5 mg')).toContain('vitamin_k');
      expect(detectFoodInteractions('Orfarin 5 mg')).toContain('vitamin_k');
    });

    it('detects vitamin_k and alcohol for warfarin/coumadin', () => {
      const interactions = detectFoodInteractions('Coumadin 5 mg Tablet');
      expect(interactions).toContain('vitamin_k');
      expect(interactions).toContain('alcohol');
    });

    it('detects potassium risk for ACE inhibitors and ARBs', () => {
      const interactions = detectFoodInteractions('Delix 2.5 mg Kapsül');
      expect(interactions).toContain('potassium');
      expect(interactions).toContain('alcohol');
    });

    it('detects tyramine risk for MAO inhibitors', () => {
      const interactions = detectFoodInteractions('Aurorix 150 mg Film Tablet');
      expect(interactions).toContain('tyramine');
    });

    it('provides localized details for all food interaction types', () => {
      const dairy = FOOD_INTERACTION_DETAILS.dairy;
      expect(dairy.icon).toBe('🥛');
      expect(dairy.titleTr).toContain('Süt');
      expect(dairy.warningTr).toContain('kalsiyum');
      expect(dairy.severity).toBe('critical');

      const vitK = FOOD_INTERACTION_DETAILS.vitamin_k;
      expect(vitK.icon).toBe('🥬');
      expect(vitK.titleTr).toContain('K Vitamini');

      const pot = FOOD_INTERACTION_DETAILS.potassium;
      expect(pot.icon).toBe('🍌');
      expect(pot.titleTr).toContain('Potasyum');

      const tyr = FOOD_INTERACTION_DETAILS.tyramine;
      expect(tyr.icon).toBe('🧀');
      expect(tyr.titleTr).toContain('Tiramin');
    });
  });

  describe('checkDuplicateTherapy', () => {
    const existingMeds: Medicine[] = [
      {
        id: '1',
        name: 'Parol 500 mg Tablet',
        dosage: '1 tablet',
        frequency: 2,
        color: '#10B981',
        startDate: '2026-08-28',
        isActive: true,
        createdAt: '2026-08-28',
        updatedAt: '2026-08-28',
      },
      {
        id: '2',
        name: 'Coraspin 100 mg',
        dosage: '1 tablet',
        frequency: 1,
        color: '#3B82F6',
        startDate: '2026-08-28',
        isActive: true,
        createdAt: '2026-08-28',
        updatedAt: '2026-08-28',
      },
    ];

    it('warns when adding another paracetamol-containing drug', () => {
      const warning = checkDuplicateTherapy(existingMeds, 'Tylolhot Poşet');
      expect(warning).not.toBeNull();
      expect(warning?.duplicateIngredient).toBe('Parasetamol');
      expect(warning?.conflictingMedicines).toContain('Parol 500 mg Tablet');
      expect(warning?.warningMessageTr).toContain('DİKKAT');
    });

    it('warns when adding another aspirin/ASA drug', () => {
      const warning = checkDuplicateTherapy(existingMeds, 'Ecopirin 100 mg');
      expect(warning).not.toBeNull();
      expect(warning?.duplicateIngredient).toContain('Aspirin');
      expect(warning?.conflictingMedicines).toContain('Coraspin 100 mg');
    });

    it('returns null when there is no duplicate active ingredient', () => {
      const warning = checkDuplicateTherapy(existingMeds, 'Augmentin 1000 mg');
      expect(warning).toBeNull();
    });
  });

  describe('evaluateMissedDoseAction', () => {
    // Uygulama tibbi karar / doz onerisi VERMEZ. Eskiden bu fonksiyon genel
    // bir kuralla "hemen al" ya da "bu dozu atla" diyordu.
    const NOW = new Date(2026, 11, 28, 10, 30);
    const at = (day: number, hh: number, mm: number) => new Date(2026, 11, day, hh, mm);
    const evaluate = (scheduledAt: Date | null, medicineName?: string) =>
      evaluateMissedDoseAction({ scheduledAt, now: NOW, medicineName });
    const DURATION = /\d+ (gün|sa|dk|days?|h|min)\b/;

    const cases = [
      { label: 'kucuk gecikme', scheduledAt: at(28, 9, 30) },
      { label: 'buyuk gecikme', scheduledAt: at(27, 8, 0) },
      { label: 'zamani bilinmeyen doz', scheduledAt: null },
      { label: 'saati gelmemis doz', scheduledAt: at(28, 11, 0) },
    ];

    it.each(cases)('$label: al/atla KARARI vermez, danismaya yonlendirir', c => {
      const evaluation = evaluate(c.scheduledAt, 'Test');

      expect(evaluation.action).toBe('CONSULT_DOCTOR');
      const text = [
        evaluation.titleTr,
        evaluation.descriptionTr,
        evaluation.safetyTipTr,
        evaluation.titleEn,
        evaluation.descriptionEn,
        evaluation.safetyTipEn,
      ].join(' ');
      expect(text).not.toMatch(
        /Hemen Şimdi Al|alabilirsiniz|Atlayınız|ATLAYIN|Take It Now|SKIP this dose/
      );
      expect(evaluation.safetyTipTr).toMatch(/doktorunuza ya da eczacınıza danışın/);
      expect(evaluation.safetyTipEn).toMatch(/doctor or pharmacist/);
    });

    it.each([
      ['ayni gun', at(28, 8, 0), '2 sa 30 dk', '2 h 30 min'],
      ['bir saatten az', at(28, 10, 25), '5 dk', '5 min'],
      ['gece yarisini gecen', at(27, 23, 0), '11 sa 30 dk', '11 h 30 min'],
      ['dun kalan', at(27, 8, 0), '1 gün 2 sa 30 dk', '1 day 2 h 30 min'],
      ['tam iki gun', at(26, 10, 30), '2 gün', '2 days'],
    ])('%s dozda gecen sureyi tam tarihten hesaplar', (_label, scheduledAt, tr, en) => {
      const evaluation = evaluate(scheduledAt, 'Parol');

      expect(evaluation.titleTr).toBe('Doz Saati Geçti');
      expect(evaluation.descriptionTr).toContain(`Parol için planlanan saatten ${tr} geçti.`);
      expect(evaluation.descriptionEn).toContain(`The scheduled time for Parol was ${en} ago.`);
    });

    it.each([
      ['zamani bilinmeyen', null],
      ['gecersiz tarihli', new Date('bozuk')],
      ['saati gelmemis', at(28, 11, 0)],
      ['yarin calacak', at(29, 9, 0)],
      ['tam simdi calan', NOW],
    ])('%s dozda sure yazmaz, saatin gectigini de soylemez', (_label, scheduledAt) => {
      const evaluation = evaluate(scheduledAt, 'Parol');

      expect(evaluation.descriptionTr).not.toMatch(DURATION);
      expect(evaluation.descriptionEn).not.toMatch(DURATION);
      expect(evaluation.descriptionTr).not.toMatch(/planlanan saatten/i);
      expect(evaluation.descriptionEn).not.toMatch(/scheduled time/);
      expect(evaluation.titleTr).not.toMatch(/Geçti/);
      expect(evaluation.titleEn).not.toMatch(/Passed/);
      expect(evaluation.descriptionTr).toMatch(/bu uygulama bu kararı veremez/);
    });

    it('ad verilmezse iki dilde de adsiz cumle kurar', () => {
      const evaluation = evaluate(at(28, 8, 0));

      expect(evaluation.descriptionTr).toMatch(/^Planlanan saatten 2 sa 30 dk geçti\./);
      expect(evaluation.descriptionEn).toMatch(/^The scheduled time was 2 h 30 min ago\./);
      expect(evaluation.descriptionEn).not.toMatch(/İlacınız|undefined/);
    });
  });

  describe('getTitckKubKtUrl', () => {
    it('returns official TİTCK KÜB/KT portal URL', () => {
      const url = getTitckKubKtUrl('Parol 500 mg', '8699525010015');
      expect(url).toBe('https://www.titck.gov.tr/kubkt');
    });

    it('returns official TİTCK KÜB/KT portal URL without barcode', () => {
      const url = getTitckKubKtUrl('Avelox 400 mg');
      expect(url).toBe('https://www.titck.gov.tr/kubkt');
    });
  });

  describe('kısa anahtar kelimeler: tam token eşleşmesi (sahte uyarı engeli)', () => {
    // Alt dize olarak 'asa' (aspirin) / 'ator' (statin) / 'enap' (ACE) içeren ama ilgisiz adlar
    const falsePositives = [
      'Nasal Sprey',
      'Kasa Pansuman',
      'Masa Spreyi',
      'Inhalator Cihazi',
      'Regulator',
      'Calculator Plus',
      'Fenapol',
    ];
    it.each(falsePositives)('"%s" sahte etkileşim üretmez', name => {
      expect(detectFoodInteractions(name)).toEqual([]);
      expect(resolveCanonicalIngredient(name)).toBeNull();
    });

    const truePositives: Array<[string, string]> = [
      ['ASA', 'Asetilsalisilik Asit (Aspirin)'],
      ['ASA 100 mg', 'Asetilsalisilik Asit (Aspirin)'],
      ['asa100', 'Asetilsalisilik Asit (Aspirin)'],
      ['Ator 20 mg', 'Statin (Kolesterol Düşürücü)'],
      ['Enap-H', 'ACE İnhibitörü / ARB (Renin-Anjiyotensin)'],
      ['Aspirin Protect', 'Asetilsalisilik Asit (Aspirin)'],
      ['Euthyrox50mcg', 'Levotiroksin'],
    ];
    it.each(truePositives)('"%s" -> %s', (name, canonical) => {
      expect(resolveCanonicalIngredient(name)).toBe(canonical);
    });

    it('etken madde listesindeki kısa kelime de tam token ister', () => {
      expect(resolveCanonicalIngredient('Bilinmeyen', ['Nasal'])).toBeNull();
      expect(resolveCanonicalIngredient('Bilinmeyen', ['ASA'])).toBe(
        'Asetilsalisilik Asit (Aspirin)'
      );
    });

    it('sahte parasetamol/aspirin eşleşmesi mükerrer tedavi uyarısı üretmez', () => {
      const med = (name: string): any => ({ id: name, name, isActive: true });
      expect(checkDuplicateTherapy([med('Aspirin 100')], 'Nasal Sprey')).toBeNull();
      expect(checkDuplicateTherapy([med('Aspirin 100')], 'ASA 300')).not.toBeNull();
    });
  });
});
