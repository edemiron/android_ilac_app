import React from 'react';
import { Switch } from 'react-native';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import { AccentColorRow } from './AccentColorRow';
import { OptionSheet } from '../common/OptionSheet';
import { useTheme, ThemeMode } from '../../contexts/ThemeContext';
import { useLanguage, Language } from '../../contexts/LanguageContext';

interface AppearanceSectionProps {
  seniorModeEnabled: boolean;
  onSeniorModeChange: (enabled: boolean) => void;
  showThemePicker: boolean;
  showLanguagePicker: boolean;
  onThemePress: () => void;
  onLanguagePress: () => void;
  onThemeSelect: (theme: ThemeMode) => void;
  onLanguageSelect: (lang: Language) => void;
  onThemeClose: () => void;
  onLanguageClose: () => void;
  getLanguageLabel: (lang: Language) => string;
}

const THEME_OPTIONS: { value: ThemeMode; labelTr: string; labelEn: string }[] = [
  { value: 'light', labelTr: 'Açık', labelEn: 'Light' },
  { value: 'dark', labelTr: 'Koyu', labelEn: 'Dark' },
  { value: 'system', labelTr: 'Telefonun ayarına uy', labelEn: 'Follow the phone setting' },
];

const LANGUAGES: Language[] = ['tr', 'en'];

/** "Görünüm ve erişilebilirlik": Kolay Mod, tema, vurgu rengi ve uygulama dili. */
export const AppearanceSection: React.FC<AppearanceSectionProps> = ({
  seniorModeEnabled,
  onSeniorModeChange,
  showThemePicker,
  showLanguagePicker,
  onThemePress,
  onLanguagePress,
  onThemeSelect,
  onLanguageSelect,
  onThemeClose,
  onLanguageClose,
  getLanguageLabel,
}) => {
  const { theme } = useTheme();
  const { language } = useLanguage();
  const isTr = language === 'tr';

  const themeLabel = (option: (typeof THEME_OPTIONS)[number]) =>
    isTr ? option.labelTr : option.labelEn;
  const currentTheme = THEME_OPTIONS.find(option => option.value === theme);

  return (
    <>
      <SettingsSection title={isTr ? 'Görünüm ve erişilebilirlik' : 'Appearance and accessibility'}>
        <SettingRow
          icon="glasses"
          label={isTr ? 'Kolay Mod' : 'Easy Mode'}
          description={
            seniorModeEnabled
              ? isTr
                ? 'Büyük yazı ve büyük düğmeler'
                : 'Large text and large buttons'
              : isTr
                ? 'Standart yazı ve düğmeler'
                : 'Standard text and buttons'
          }
          rightElement={<Switch value={seniorModeEnabled} onValueChange={onSeniorModeChange} />}
        />

        <SettingRow
          icon="moon"
          label={isTr ? 'Tema' : 'Theme'}
          description={currentTheme ? themeLabel(currentTheme) : undefined}
          onPress={onThemePress}
          showChevron
        />

        <AccentColorRow />

        <SettingRow
          icon="globe"
          label={isTr ? 'Uygulama dili' : 'App language'}
          description={getLanguageLabel(language)}
          onPress={onLanguagePress}
          showChevron
        />
      </SettingsSection>

      <OptionSheet
        visible={showThemePicker}
        title={isTr ? 'Tema' : 'Theme'}
        options={THEME_OPTIONS.map(option => ({ key: option.value, label: themeLabel(option) }))}
        value={theme}
        onSelect={onThemeSelect}
        onClose={onThemeClose}
        closeLabel={isTr ? 'Kapat' : 'Close'}
      />

      <OptionSheet
        visible={showLanguagePicker}
        title={isTr ? 'Uygulama dili' : 'App language'}
        options={LANGUAGES.map(lang => ({ key: lang, label: getLanguageLabel(lang) }))}
        value={language}
        onSelect={onLanguageSelect}
        onClose={onLanguageClose}
        closeLabel={isTr ? 'Kapat' : 'Close'}
      />
    </>
  );
};
