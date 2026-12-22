import { StyleSheet } from 'react-native';
import { ThemeColors } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../theme/a11y';

/** SettingIcon genisligi (38) + sag boslugu (14): alttaki deger bu kadar iceri girer. */
const SETTING_ICON_INSET = 52;

export const createSettingsStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollView: {
      flex: 1,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
      minHeight: 60,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: isDark ? '#334155' : '#F1F5F9',
    },
    settingInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      // Sagdaki deger/secici genisligi tuketse bile baslik hece hece kirilmaz.
      minWidth: 120,
    },
    // Buyuk sistem yazisinda: etiket ustte, deger/secici altta (tam genislik).
    settingRowStacked: {
      flexDirection: 'column',
      alignItems: 'stretch',
      justifyContent: 'flex-start',
    },
    settingInfoStacked: {
      flex: 0,
      minWidth: 0,
    },
    settingRightStacked: {
      marginTop: 10,
      marginLeft: SETTING_ICON_INSET,
      alignSelf: 'flex-start',
      maxWidth: '100%',
    },
    settingTextContainer: {
      flex: 1,
    },
    settingLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.text,
      letterSpacing: -0.2,
    },
    settingDescription: {
      fontSize: MIN_FONT_SIZE,
      color: colors.textMuted,
      marginTop: 2,
      lineHeight: 20,
    },
    settingValueContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flexShrink: 1,
    },
    settingValue: {
      flexShrink: 1,
      fontSize: 14,
      fontWeight: '500',
      color: isDark ? '#94A3B8' : '#64748B',
    },
    premiumCard: {
      marginTop: 16,
      marginHorizontal: 16,
    },
  });
