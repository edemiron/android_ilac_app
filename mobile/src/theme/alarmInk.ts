/**
 * Alarm ekranı mürekkep renkleri: zemin ilacın rengidir (MEDICINE_COLORS hepsi açık
 * tonlar), bu yüzden düz beyaz yazı kırmızıda 2,5:1, sarıda 1,4:1 kalıyordu.
 *
 * Çözüm zemini değiştirmez (ilaç kimliği olan renk korunur); yazı/ikon rengi zemine
 * göre `pickOnColor` ile seçilir: açık zeminde koyu lacivert, koyu zeminde beyaz.
 * Çipler (talimat, gıda rozeti) yarı saydam bir "örtü" kullanır; örtü yazının
 * tersi renktedir (koyu yazı → beyaz örtü, beyaz yazı → siyah örtü), yani çip
 * zemini her zaman yazıdan UZAKLAŞIR ve kontrast yalnızca artar.
 */
import { compositeOver, pickOnColor } from './contrast';

/** Çip zemini örtüsünün opaklığı. */
export const ALARM_CHIP_VEIL_ALPHA = 0.3;

/** Hero ikon dairesi örtüsünün opaklığı (süs; ikon 3:1 ister, burada >= 4,5 sağlanır). */
export const ALARM_ICON_DISC_ALPHA = 0.2;

/** Çip kenarlığı opaklığı (yalnız süs). */
const ALARM_CHIP_BORDER_ALPHA = 0.35;

const WHITE = '#FFFFFF';
const BLACK = '#000000';

export interface AlarmInk {
  /** Düz metin ve ikon rengi (saat, tarih, başlık, ilaç adı, rozet ikonları). */
  text: string;
  /** Çip (talimat / gıda rozeti) yarı saydam zemini. */
  chipSurface: string;
  /** Çip kenarlığı. */
  chipBorder: string;
  /** Hero ikon dairesi yarı saydam zemini. */
  iconDisc: string;
  /** Çipin GÖRÜNEN opak zemini (`text` bunun üzerinde okunur); ölçüm/test içindir. */
  chipBackdrop: string;
  /** Hero ikon dairesinin GÖRÜNEN opak zemini. */
  iconDiscBackdrop: string;
}

const rgba = (rgb: string, alpha: number): string => `rgba(${rgb},${alpha})`;

/** `background` (alarm zemini) üzerinde okunur mürekkep + çip/daire yüzeyleri. */
export function getAlarmInk(background: string): AlarmInk {
  const text = pickOnColor(background);
  const darkInk = text !== WHITE;
  const veilHex = darkInk ? WHITE : BLACK;
  const veilRgb = darkInk ? '255,255,255' : '0,0,0';
  const inkRgb = darkInk ? '0,0,0' : '255,255,255';
  return {
    text,
    chipSurface: rgba(veilRgb, ALARM_CHIP_VEIL_ALPHA),
    chipBorder: rgba(inkRgb, ALARM_CHIP_BORDER_ALPHA),
    iconDisc: rgba(veilRgb, ALARM_ICON_DISC_ALPHA),
    chipBackdrop: compositeOver(veilHex, ALARM_CHIP_VEIL_ALPHA, background),
    iconDiscBackdrop: compositeOver(veilHex, ALARM_ICON_DISC_ALPHA, background),
  };
}
