import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useCallback,
  ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createScopedLogger } from '../utils/logger';
import { useAccent } from './AccentContext';
import { derivePrimaryTokens } from '../theme/palettes';

const log = createScopedLogger('ThemeContext');

// Modern Healthcare Renk Paleti - MD3 Tonal (WCAG AA+)
// Sprint 55: error rengi #B91C1C (Red 700).
// AA 2026-12 (token kontrastı): metin tokenları tüm metin yüzeylerinde >= 4,5:1.
// Açık: error #B91C1C (#EF4444'te beyaz 3,76:1). Koyu: error #FCA5A5. Hiyerarşi korunur:
// text > textSecondary > textMuted. Dolgu renkleri (success/warning) DEĞİŞMEZ; metin rolü için
// successText/warningText kullanılır. Tablo testi: __tests__/theme/contrast.test.ts.
export const lightColors = {
  // Ana renkler - Google Stitch Clinical Modernity
  primary: '#0D9488', // Teal 600
  primaryDark: '#115E59', // Teal 800
  primaryText: '#0D9488', // metin amaçlı primary (palet türevi ThemeProvider'da hesaplanır)
  primaryLight: '#CCFBF1', // Teal 100
  primaryContainer: '#CCFBF1', // Teal 100
  onPrimaryContainer: '#0F766E', // Teal 700
  secondary: '#2563EB', // Royal Blue
  secondaryContainer: '#DBEAFE', // Blue 100
  accent: '#F43F5E', // Rose 500
  accentLight: '#FFE4E6', // Rose 100

  // Gradient renkler - Clinical Teal Gradient
  gradientStart: '#0D9488',
  gradientEnd: '#0F766E',

  // Yüzeyler: "Kutu" nötrleri (docs/design/yeniden-tasarim), hafif yeşile çalan gri
  background: '#F1F5F4',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  cardElevated: '#FFFFFF',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F1F5F4',
  surfaceContainer: '#EFF4F2', // durum kaplaması üstünde renkli yazı >= 4,5:1
  surfaceContainerHigh: '#E0E8E6',
  surfaceContainerHighest: '#D3DCD9',

  // Metin renkleri - High Contrast
  text: '#10201D',
  textSecondary: '#44544F', // AA tüm yüzeylerde
  textMuted: '#53645F', // en koyu açık yüzeyde dahi >= 4,5:1
  textOnPrimary: '#FFFFFF',

  // MD3 On-surface variants
  onSurface: '#10201D',
  onSurfaceVariant: '#44544F',
  onSurfaceMuted: '#53645F',

  // Durum renkleri - Google Stitch Tokens
  // success/warning DOLGU rengidir (yüzeyde metin için successText/warningText kullan).
  success: '#10B981', // Emerald 500
  warning: '#F59E0B', // Amber 500
  error: '#B91C1C', // Red 700: beyaz üstü 6,47:1, açık yüzeylerde metin >= 5,2:1
  info: '#2563EB', // Blue 600
  successText: '#0A714F', // success'in metin türevi (aynı ton 160°, koyulaştırılmış)
  warningText: '#8E5B06', // warning'in metin türevi (aynı ton 38°, koyulaştırılmış)

  // MD3 Outline
  outline: '#6B7D78', // boş göz halkası ve ikincil düğme: yüzeylerde >= 3:1
  outlineVariant: '#D3DCD9',

  // Sınır ve ayırıcı
  border: '#D3DCD9',
  borderFocused: '#0D9488', // Teal 600
  divider: '#E8EEEC',

  // Tab bar
  tabBar: '#FFFFFF',
  tabBarBorder: '#D3DCD9',
  tabActive: '#0D9488',
  tabInactive: '#53645F', // metin etiketi: textMuted ile aynı (AA)

  // Header
  header: '#FFFFFF',
  headerText: '#10201D',

  // Input
  inputBackground: '#F1F5F4',
  inputBorder: '#B9C7C3',
  placeholder: '#53645F', // metin: textMuted ile aynı (AA)

  // Özel
  overlay: 'rgba(16, 32, 29, 0.5)',
  shadow: 'rgba(16, 32, 29, 0.08)',

  // Kart arka plan renkleri (status)
  cardTaken: '#D1FAE5', // Emerald 100
  cardSkipped: '#FEF3C7', // Amber 100
  cardPending: '#FFFFFF',

  // MD3 Container tokens - Stitch Clinical Clarity
  warningContainer: '#FEF3C7', // Amber 100
  onWarningContainer: '#78350F', // Amber 900
  successContainer: '#D1FAE5', // Emerald 100
  onSuccessContainer: '#064E3B', // Emerald 900
  errorContainer: '#FEE2E2', // Red 100
  onErrorContainer: '#7F1D1D', // Red 900

  // MD3 Inverse + Fixed tokens
  inversePrimary: '#14B8A6',
  primaryFixed: '#0D9488',
  inverseOnSurface: '#F1F5F4',
  tertiaryContainer: '#CCFBF1',
  onTertiaryContainer: '#0F766E',

  // Gradient içi text/icon
  textOnGradient: '#FFFFFF',
  textOnGradientMuted: 'rgba(255, 255, 255, 0.92)',
  gradientTrackTint: 'rgba(255, 255, 255, 0.25)',
};

export const darkColors = {
  // Ana renkler - Google Stitch Clinical Modernity
  primary: '#14B8A6', // Teal 500
  primaryDark: '#2DD4BF', // Teal 400
  primaryText: '#14B8A6', // metin amaçlı primary (palet türevi ThemeProvider'da hesaplanır)
  primaryLight: '#134E4A', // Teal 900
  primaryContainer: '#134E4A', // Teal 900
  onPrimaryContainer: '#5EEAD4', // Teal 300
  secondary: '#38BDF8', // Sky 400
  secondaryContainer: '#0C4A6E', // Sky 900
  accent: '#FB7185', // Rose 400
  accentLight: '#4C0519', // Rose 950

  // Gradient renkler - Clinical Teal Gradient
  gradientStart: '#14B8A6',
  gradientEnd: '#0D9488',

  // Yüzeyler: "Kutu" nötrlerinin koyu hâli
  background: '#0B1211',
  surface: '#151F1D',
  card: '#151F1D',
  cardElevated: '#22302D',
  surfaceContainerLowest: '#0B1211',
  surfaceContainerLow: '#151F1D',
  surfaceContainer: '#151F1D',
  surfaceContainerHigh: '#22302D',
  surfaceContainerHighest: '#2C3B38',

  // Metin renkleri - High Contrast
  text: '#EDF4F2',
  textSecondary: '#B9C7C3', // AA tüm yüzeylerde
  textMuted: '#9FB0AB', // cardElevated üstünde dahi >= 4,5:1
  textOnPrimary: '#0F172A',

  // MD3 On-surface variants
  onSurface: '#EDF4F2',
  onSurfaceVariant: '#B9C7C3',
  onSurfaceMuted: '#9FB0AB',

  // Durum renkleri - Google Stitch Tokens
  success: '#34D399', // Emerald 400
  warning: '#FBBF24', // Amber 400
  error: '#FCA5A5', // Red 300: koyu yüzeylerde metin >= 5,4:1 (#F87171 #1E293B'de 3,74:1 idi)
  info: '#38BDF8', // Sky 400
  successText: '#34D399', // koyu yüzeylerde dolgu tonu zaten AA
  warningText: '#FBBF24',

  // MD3 Outline
  outline: '#8FA29D',
  outlineVariant: '#2C3B38',

  // Sınır ve ayırıcı
  border: '#2C3B38',
  borderFocused: '#14B8A6', // Teal 500
  divider: '#2C3B38',

  // Tab bar
  tabBar: '#0B1211',
  tabBarBorder: '#2C3B38',
  tabActive: '#14B8A6',
  tabInactive: '#9FB0AB', // metin etiketi: textMuted ile aynı (AA)

  // Header
  header: '#0B1211',
  headerText: '#EDF4F2',

  // Input
  inputBackground: '#22302D',
  inputBorder: '#4A5B57',
  placeholder: '#9FB0AB', // metin: textMuted ile aynı (AA)

  // Özel
  overlay: 'rgba(11, 18, 17, 0.8)',
  shadow: 'rgba(20, 184, 166, 0.15)',

  // Kart arka plan renkleri (status)
  cardTaken: '#064E3B', // Emerald 900
  cardSkipped: '#78350F', // Amber 900
  cardPending: '#151F1D',

  // MD3 Container tokens - Stitch Clinical Clarity
  warningContainer: '#78350F', // Amber 900
  onWarningContainer: '#FBBF24', // Amber 400
  successContainer: '#064E3B', // Emerald 900
  onSuccessContainer: '#34D399', // Emerald 400
  errorContainer: '#7F1D1D', // Red 900
  onErrorContainer: '#FECACA', // Red 200 (#7F1D1D üstünde 6,93:1; #F87171'de 3,62:1 idi)

  // MD3 Inverse + Fixed tokens
  inversePrimary: '#0D9488',
  primaryFixed: '#14B8A6',
  inverseOnSurface: '#0F172A',
  tertiaryContainer: '#134E4A',
  onTertiaryContainer: '#5EEAD4',

  // Gradient içi text/icon
  textOnGradient: '#FFFFFF',
  textOnGradientMuted: 'rgba(255, 255, 255, 0.9)',
  gradientTrackTint: 'rgba(255, 255, 255, 0.2)',
};

export type ThemeColors = typeof lightColors;
export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setTheme: (theme: ThemeMode) => void;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@app_theme';

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemColorScheme = useColorScheme();
  const [theme, setThemeState] = useState<ThemeMode>('system');
  const [isLoaded, setIsLoaded] = useState(false);

  // AsyncStorage'dan tema yükle
  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
        setThemeState(savedTheme as ThemeMode);
      }
    } catch (error) {
      log.error('Tema yuklenemedi', error);
    } finally {
      setIsLoaded(true);
    }
  };

  const setTheme = useCallback(async (newTheme: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme);
      setThemeState(newTheme);
    } catch (error) {
      log.error('Tema kaydedilemedi', error);
    }
  }, []);

  // Gerçek karanlık mod durumunu hesapla
  const isDark = theme === 'system' ? systemColorScheme === 'dark' : theme === 'dark';

  // Sprint 63 & Theme Polish: Accent palette'ten primary ve türev renkleri al
  const { palette } = useAccent();
  const colors = useMemo(() => {
    const baseColors = isDark ? darkColors : lightColors;
    // Türevler derivePrimaryTokens'ta (AA 4,5:1; testler: __tests__/theme/palettes.test.ts).
    const tokens = derivePrimaryTokens(
      palette,
      isDark,
      baseColors.textOnPrimary,
      baseColors.surfaceContainer
    );
    return { ...baseColors, ...tokens, borderFocused: tokens.primary, tabActive: tokens.primary };
  }, [isDark, palette]);

  const contextValue = useMemo(
    () => ({ theme, isDark, colors, setTheme }),
    [theme, isDark, colors, setTheme]
  );

  if (!isLoaded) {
    return null; // veya loading spinner
  }

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export function useThemeSafe(): ThemeContextType | undefined {
  return useContext(ThemeContext);
}
