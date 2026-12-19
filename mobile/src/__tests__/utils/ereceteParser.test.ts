import { parseDosageInstruction, parseEReceteInput } from '../../utils/ereceteParser';

describe('ereceteParser', () => {
  describe('parseDosageInstruction', () => {
    it('parses "3x1 Tok" correctly', () => {
      const result = parseDosageInstruction('3x1 Tok');
      expect(result.frequency).toBe(3);
      expect(result.instructions).toBe('after_meal');
      expect(result.dosageText).toContain('3x1 Tok');
    });

    it('parses "1x1 Aç Karnına" correctly', () => {
      const result = parseDosageInstruction('1x1 Aç Karnına');
      expect(result.frequency).toBe(1);
      expect(result.instructions).toBe('empty_stomach');
      expect(result.dosageText).toContain('1x1 Aç');
    });

    it('parses "Günde 2 kez yatmadan önce" correctly', () => {
      const result = parseDosageInstruction('Günde 2 kez yatmadan önce');
      expect(result.frequency).toBe(2);
      expect(result.instructions).toBe('before_sleep');
    });

    it('parses "Gunde 1x1.0" correctly', () => {
      const result = parseDosageInstruction('Gunde 1x1.0');
      expect(result.frequency).toBe(1);
      expect(result.instructions).toBe('after_meal');
    });
  });

  describe('parseEReceteInput', () => {
    it('parses single recipe code', () => {
      const result = parseEReceteInput('9AB87C');
      expect(result).not.toBeNull();
      expect(result?.recipeNo).toBe('9AB87C');
      expect(result?.medicines.length).toBe(0);
    });

    it('parses structured Turkish Ministry of Health / SGK SMS text', () => {
      const smsText = `Sn. ENES DEMIR, 28.08.2026 tarihli 9AB87C nolu e-receteniz:
1. PAROL 500 MG TABLET (3x1 Tok)
2. AUGMENTIN 1000 MG BID (2x1 Tok)
3. EUTHYROX 50 MCG (1x1 Aç)
Gecmis olsun.`;

      const result = parseEReceteInput(smsText);
      expect(result).not.toBeNull();
      expect(result?.recipeNo).toBe('9AB87C');
      expect(result?.medicines.length).toBe(3);
      expect(result?.medicines[0].name).toContain('PAROL');
      expect(result?.medicines[0].frequency).toBe(3);
      expect(result?.medicines[2].name).toContain('EUTHYROX');
      expect(result?.medicines[2].instructions).toBe('empty_stomach');
    });

    it('parses multi-medicine comma-separated SMS correctly', () => {
      const smsText =
        'SN. E*** D**** 07.09.2026 TARIHLI E-RECETE NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET PREPAGEL %1+%5  JEL (40 G TUP) (Gunde 1x1.0), 1 ADET NIMES COMBO 100 MG/ 8 MG 14 TABLET (Gunde 1x1.0), 1 ADET LANSOR 30 MG.28 KAPSUL (Gunde 1x1.0), 1 ADET NAPROSYN CR 750 MG UZATILMIS SALIMLI TABLET (10 TABLET) (Gunde 1x1.0) - ACIL SIFALAR DILERIZ B002';

      const result = parseEReceteInput(smsText);
      expect(result).not.toBeNull();
      expect(result?.recipeNo).toBe('2QJQRFP');
      expect(result?.medicines.length).toBe(4);
      expect(result?.medicines[0].name).toBe('PREPAGEL %1+%5 JEL');
      expect(result?.medicines[0].frequency).toBe(1);
      expect(result?.medicines[0].form).toBe('cream');
      expect(result?.medicines[0].dosage).toBe('%1+%5');
      expect(result?.medicines[1].name).toBe('NIMES COMBO 100 MG/ 8 MG 14 TABLET');
      expect(result?.medicines[1].form).toBe('tablet');
      expect(result?.medicines[1].dosage).toBe('100 MG');
      expect(result?.medicines[2].name).toBe('LANSOR 30 MG.28 KAPSUL');
      expect(result?.medicines[2].form).toBe('capsule');
      expect(result?.medicines[2].dosage).toBe('30 MG');
      expect(result?.medicines[3].name).toBe('NAPROSYN CR 750 MG UZATILMIS SALIMLI TABLET');
      expect(result?.medicines[3].form).toBe('tablet');
      expect(result?.medicines[3].dosage).toBe('750 MG');
      expect(result?.medicines[3]?.activeIngredients?.length ?? 0).toBeGreaterThan(0);
    });

    it('parses single-line dashed SMS from user report correctly', () => {
      const smsText =
        'NUMARANIZ: 20W0T04 - ILACLARINIZ: 2 ADET BETMIGA 50 MG UZATILMIS SALIMLI 30 FILM TABLET (Gunde 1x1.0) - ACIL SIFALAR DILERIZ B002';

      const result = parseEReceteInput(smsText);
      expect(result).not.toBeNull();
      expect(result?.recipeNo).toBe('20W0T04');
      expect(result?.medicines.length).toBe(1);
      expect(result?.medicines[0].name).toContain('BETMIGA 50 MG');
      expect(result?.medicines[0].frequency).toBe(1);
    });
  });

  describe('parseEReceteInput — doz doğrulama işareti (needsDoseReview)', () => {
    const sms = (item: string) =>
      `NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET ${item} - ACIL SIFALAR DILERIZ B002`;
    const first = (item: string) => parseEReceteInput(sms(item))?.medicines[0];

    it('tablet "(1x12)": işaretlenir, not "adet" içerir, dosageAmount klinik varsayılan', () => {
      const med = first('PAROL 500 MG TABLET (1x12)');
      expect(med?.form).toBe('tablet');
      expect(med?.needsDoseReview).toBe(true);
      expect(med?.doseReviewNote).toContain('adet');
      expect(med?.doseReviewNote).toContain('1x12');
      expect(med?.dosageAmount).toBe('1');
    });

    it('tablet "(12x1)": günlük doz sayısı okunamadı notu', () => {
      const med = first('PAROL 500 MG TABLET (12x1)');
      expect(med?.needsDoseReview).toBe(true);
      expect(med?.doseReviewNote).toContain('günlük doz sayısı');
      expect(med?.frequency).toBe(1);
    });

    it('tablet "(2x1)" ve "(1x1.0)" işaretlenmez', () => {
      expect(first('PAROL 500 MG TABLET (2x1)')?.needsDoseReview).toBeUndefined();
      expect(first('PAROL 500 MG TABLET (Gunde 1x1.0)')?.needsDoseReview).toBeUndefined();
    });

    it('şurup "(2x2)": işaretlenir, dosageAmount değişmez ("5")', () => {
      const med = first('AUGMENTIN BID 400 MG SURUP (2x2)');
      expect(med?.form).toBe('syrup');
      expect(med?.needsDoseReview).toBe(true);
      expect(med?.doseReviewNote).toContain('ml/ölçek');
      expect(med?.dosageAmount).toBe('5');
    });

    it('şurup "(2x1)" işaretlenmez', () => {
      expect(first('AUGMENTIN BID 400 MG SURUP (2x1)')?.needsDoseReview).toBeUndefined();
    });

    it('damla "(3x15)" işaretlenir, "(3x2)" (klinik varsayılan 2) işaretlenmez', () => {
      const flagged = first('VIGAMOX GOZ DAMLASI (3x15)');
      expect(flagged?.form).toBe('drops');
      expect(flagged?.needsDoseReview).toBe(true);
      expect(flagged?.doseReviewNote).toContain('damla');
      expect(first('VIGAMOX GOZ DAMLASI (3x2)')?.needsDoseReview).toBeUndefined();
    });
  });
});
