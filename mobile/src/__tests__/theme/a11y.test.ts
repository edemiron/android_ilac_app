/* global __dirname */
/**
 * Erişilebilirlik tabanı — yardımcılar + ALARM/DOZ yolu için kaynak kapısı.
 *
 * İkinci describe bloğu alışılmadık: kaynak dosyaları okuyup `fontSize`
 * literallerini sayıyor. Gerekçesi, kod tabanının ölçülmüş hâli:
 * 398 dosyada 14 puntodan küçük **415** `fontSize` var ve 1001 ham `<Text>`
 * karşısında yalnızca 2 `<ThemedText>` — yani ortak bir metin bileşeni
 * üzerinden davranışsal test yazmanın zemini yok. Kapıyı kaynak seviyesinde
 * kurmak, hiç kurmamaktan iyi.
 *
 * Kapı BİLEREK yalnızca alarm/doz yolunu kapsıyor; kalan ~376 nokta görsel
 * doğrulama gerektiren ölçülmüş bir birikim (bkz. arşiv v1.8.3).
 */

import fs from 'fs';
import path from 'path';

import {
  LARGE_FONT_SCALE_THRESHOLD,
  MIN_FONT_SIZE,
  MIN_TOUCH_TARGET,
  SENIOR_FONT_SCALE,
  SENIOR_MAX_FONT_SIZE_MULTIPLIER,
  SENIOR_MIN_FONT_SIZE,
  SENIOR_TOUCH_TARGET,
  TARGET_BODY_FONT_SIZE,
  AVATAR_INITIALS_TEXT_PROPS,
  AVATAR_MAX_FONT_SIZE_MULTIPLIER,
  AVATAR_MIN_FONT_SCALE,
  TARGET_TOUCH_TARGET,
  clampFontSize,
  isLargeFontScale,
  seniorFontSize,
  seniorLineHeight,
  touchTargetHitSlop,
  withSeniorStyle,
  meetsTouchTarget,
} from '../../theme/a11y';

describe('a11y sabitleri', () => {
  it('taban ve hedef degerler tutarli', () => {
    expect(MIN_FONT_SIZE).toBeLessThanOrEqual(TARGET_BODY_FONT_SIZE);
    expect(MIN_TOUCH_TARGET).toBeLessThanOrEqual(TARGET_TOUCH_TARGET);
    // WCAG 2.1 AA (2.5.5) 44px; Android kilavuzu 48dp.
    expect(MIN_TOUCH_TARGET).toBeGreaterThanOrEqual(48);
  });
});

describe('clampFontSize', () => {
  it('tabanin altini tabana cikarir', () => {
    expect(clampFontSize(9)).toBe(14);
    expect(clampFontSize(13)).toBe(14);
  });

  it('kesirli degerleri de dogru islar', () => {
    expect(clampFontSize(13.5)).toBe(14);
    expect(clampFontSize(11.5)).toBe(14);
    expect(clampFontSize(14.5)).toBe(14.5);
  });

  it('tabanin ustune DOKUNMAZ', () => {
    expect(clampFontSize(16)).toBe(16);
    expect(clampFontSize(32)).toBe(32);
  });

  it('NaN gelirse taban doner', () => {
    // fontSize: NaN React Native'de metni GORUNMEZ yapar; bu yuzden
    // sessizce gecirmek yerine tabana dusuruyoruz.
    expect(clampFontSize(NaN)).toBe(14);
    expect(clampFontSize(Infinity)).toBe(14);
  });

  it('ozel taban verilebilir', () => {
    expect(clampFontSize(14, 18)).toBe(18);
  });
});

describe('touchTargetHitSlop', () => {
  it('kutu yeterliyse hicbir tarafa tasma vermez', () => {
    expect(touchTargetHitSlop(48)).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
    expect(touchTargetHitSlop(64)).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
  });

  it('eksigi iki kenara bolerek dagitir', () => {
    // 32dp kutu -> her kenara 8dp -> etkin 48dp
    expect(touchTargetHitSlop(32)).toEqual({ top: 8, bottom: 8, left: 8, right: 8 });
    // 44dp kutu -> her kenara 2dp -> etkin 48dp
    expect(touchTargetHitSlop(44)).toEqual({ top: 2, bottom: 2, left: 2, right: 2 });
  });

  it('tek sayili eksikte hedefin ALTINDA kalmaz', () => {
    // 35dp kutu, eksik 13dp; 6.5 yerine 7 verilir -> etkin 49dp
    const slop = touchTargetHitSlop(35);

    expect(slop.top).toBe(7);
    expect(35 + slop.top + slop.bottom).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
  });

  it('bozuk olcude guvenli bir tasma dondurur', () => {
    expect(touchTargetHitSlop(0).top).toBe(24);
    expect(touchTargetHitSlop(NaN).top).toBe(24);
  });

  it('hedef degistirilebilir', () => {
    expect(touchTargetHitSlop(24, 48)).toEqual({ top: 12, bottom: 12, left: 12, right: 12 });
  });
});

describe('meetsTouchTarget', () => {
  it('tabana gore karar verir', () => {
    expect(meetsTouchTarget(48)).toBe(true);
    expect(meetsTouchTarget(44)).toBe(false);
    expect(meetsTouchTarget(47)).toBe(false);
    expect(meetsTouchTarget(NaN)).toBe(false);
  });
});

describe('isLargeFontScale', () => {
  it('esik ve ustunde true, altinda false', () => {
    expect(LARGE_FONT_SCALE_THRESHOLD).toBe(1.3);
    expect(isLargeFontScale(1)).toBe(false);
    expect(isLargeFontScale(1.15)).toBe(false);
    expect(isLargeFontScale(1.3)).toBe(true);
    expect(isLargeFontScale(2)).toBe(true);
  });

  it('Android float32 1.3 degerinde (1.2999999523) de true', () => {
    expect(isLargeFontScale(Math.fround(1.3))).toBe(true);
    expect(isLargeFontScale(1.299)).toBe(false);
  });

  it('gecersiz degerde false (varsayilan yerlesim korunur)', () => {
    expect(isLargeFontScale(undefined)).toBe(false);
    expect(isLargeFontScale(null)).toBe(false);
    expect(isLargeFontScale(NaN)).toBe(false);
    expect(isLargeFontScale(Infinity)).toBe(false);
  });
});

describe('Kolay Mod yardimcilari', () => {
  it('sabitler tabanin altina dusmez', () => {
    expect(SENIOR_TOUCH_TARGET).toBeGreaterThanOrEqual(TARGET_TOUCH_TARGET);
    expect(SENIOR_MIN_FONT_SIZE).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    expect(SENIOR_FONT_SCALE).toBeGreaterThan(1);
    expect(SENIOR_MAX_FONT_SIZE_MULTIPLIER).toBeGreaterThanOrEqual(1);
  });

  it('seniorFontSize kapaliyken girdiyi AYNEN doner', () => {
    for (const size of [9, 11.5, 14, 16, 28]) {
      expect(seniorFontSize(size, false)).toBe(size);
    }
    expect(seniorFontSize(NaN, false)).toBeNaN();
  });

  it('seniorFontSize aciksa buyutur ve tabana ceker', () => {
    expect(seniorFontSize(12, true)).toBe(16);
    expect(seniorFontSize(14, true)).toBe(17);
    expect(seniorFontSize(15, true)).toBe(18);
    expect(seniorFontSize(16, true)).toBe(19);
    expect(seniorFontSize(20, true)).toBe(24);
  });

  it('seniorFontSize bozuk girdide tabana duser', () => {
    expect(seniorFontSize(NaN, true)).toBe(16);
    expect(seniorFontSize(Infinity, true)).toBe(16);
  });

  it('seniorLineHeight orani korur', () => {
    expect(seniorLineHeight(22, 15, 18)).toBe(26);
    expect(seniorLineHeight(20, 14, 17)).toBe(24);
  });

  it('seniorLineHeight satir yuksekligi yoksa / taban gecersizse girdiyi doner', () => {
    expect(seniorLineHeight(undefined, 15, 18)).toBeUndefined();
    expect(seniorLineHeight(22, 0, 18)).toBe(22);
    expect(seniorLineHeight(22, NaN, 18)).toBe(22);
  });

  it('withSeniorStyle kapaliyken base i AYNI referansla doner (nesne ve dizi)', () => {
    const obj = { fontSize: 16 };
    const arr = [{ fontSize: 16 }, false] as const;
    const extra = { fontSize: 19 };
    expect(withSeniorStyle(obj, extra, false)).toBe(obj);
    expect(withSeniorStyle(arr, extra, false)).toBe(arr);
  });

  it('withSeniorStyle aciksa [base, extra] doner', () => {
    const obj = { fontSize: 16 };
    const extra = { fontSize: 19 };
    expect(withSeniorStyle(obj, extra, true)).toEqual([obj, extra]);
  });
});

// ---------------------------------------------------------------------------
// KAYNAK KAPISI — alarm/doz yolunda 14 puntodan kucuk yazi olmayacak.
// ---------------------------------------------------------------------------

const SRC_ROOT = path.join(__dirname, '..', '..');

/**
 * Alarm ve doz yolu: kullanicinin bir dozu alip almadigina karar verdigi
 * ekranlar. Bu listeye ekleme yapmak serbest, cikarma yapmak gerileme.
 */
const CRITICAL_PATHS = [
  'screens/AlarmScreen',
  'components/PatientFullScreenReminderModal.tsx',
  'components/common/SkipReasonModal.tsx',
  'components/common/MissedDoseTriageModal.tsx',
  'components/common/CustomAlert.tsx',
  'components/layouts/HomeScreenLayoutA.tsx',
  'screens/HomeScreen',
  // DIKKAT: 'screens/HomeScreen' YALNIZCA klasoru kapsiyor; ekranin kendisi
  // ayri bir dosya ve ilk gecisimde bu yuzden ATLANMISTI (8 kucuk yazi
  // taniyanamadi, yalnizca ESLint yakaladi). Klasor + dosya ikilisi olan
  // her yol icin ikisini de yazmak gerekiyor.
  'screens/HomeScreen.tsx',
];

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      out.push(...collectFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function criticalFiles(): string[] {
  const files: string[] = [];
  for (const rel of CRITICAL_PATHS) {
    const full = path.join(SRC_ROOT, rel);
    if (!fs.existsSync(full)) continue;
    if (fs.statSync(full).isDirectory()) files.push(...collectFiles(full));
    else files.push(full);
  }
  return files;
}

describe('alarm/doz yolu yazi boyutu kapisi', () => {
  it('kritik yolda dosya buluyor (kapinin bos calismadiginin kaniti)', () => {
    // Bu iddia olmadan, yol adlari bir gun degisirse kapi SESSIZCE
    // hicbir dosyayi taramaz ve her zaman yesil kalir.
    expect(criticalFiles().length).toBeGreaterThan(10);
  });

  it(`hicbir yerde fontSize < ${MIN_FONT_SIZE} yok`, () => {
    const offenders: string[] = [];

    for (const file of criticalFiles()) {
      const rel = path.relative(SRC_ROOT, file).replace(/\\/g, '/');
      fs.readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .forEach((line, index) => {
          const match = /fontSize:\s*(\d+(?:\.\d+)?)/.exec(line);
          if (match && Number(match[1]) < MIN_FONT_SIZE) {
            offenders.push(`${rel}:${index + 1} -> ${match[1]}pt`);
          }
        });
    }

    expect(offenders).toEqual([]);
  });
});

describe('AVATAR_INITIALS_TEXT_PROPS', () => {
  it('baş harf ölçeği tavanlı (1.2–1.3), tek satır ve sığdırmalı', () => {
    expect(AVATAR_MAX_FONT_SIZE_MULTIPLIER).toBeGreaterThanOrEqual(1.2);
    expect(AVATAR_MAX_FONT_SIZE_MULTIPLIER).toBeLessThanOrEqual(1.3);
    expect(AVATAR_MIN_FONT_SCALE).toBeGreaterThan(0);
    expect(AVATAR_MIN_FONT_SCALE).toBeLessThan(1);
    expect(AVATAR_INITIALS_TEXT_PROPS).toEqual({
      maxFontSizeMultiplier: AVATAR_MAX_FONT_SIZE_MULTIPLIER,
      numberOfLines: 1,
      adjustsFontSizeToFit: true,
      minimumFontScale: AVATAR_MIN_FONT_SCALE,
    });
  });

  it('font_scale 2.0 da etkin ölçek 1.2 yi aşmaz: 36dp avatarda MK taşmaz', () => {
    const size = 36;
    const fontSize = Math.round(size * 0.4);
    const effective = fontSize * Math.min(2.0, AVATAR_MAX_FONT_SIZE_MULTIPLIER);
    // En geniş iki büyük harf (M ≈ 0.9em, kalın) iç çapa (36 - 2*1.5 border) sığmalı.
    expect(effective * 0.9 * 2).toBeLessThanOrEqual(size - 3);
  });
});
