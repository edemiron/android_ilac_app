import type { ThemeColors } from '../../contexts/ThemeContext';
import type { DoseState } from './dayBox';

interface StateLook {
  icon: string;
  /** Dolu göz yalnız alınmış dozda; diğerleri halkadır. */
  filled?: boolean;
  ink: string;
  tagSurface: string;
  tagInk: string;
}

/** Doz durumunun işareti ve renkleri; günün listesi ile hafta şeridi aynısını çizer. */
export function getStateLook(state: DoseState, colors: ThemeColors): StateLook {
  const warning = {
    ink: colors.warningText,
    tagSurface: colors.warningContainer,
    tagInk: colors.onWarningContainer,
  };
  const current = {
    ink: colors.primaryText,
    tagSurface: colors.primaryContainer,
    tagInk: colors.onPrimaryContainer,
  };
  switch (state) {
    case 'taken':
      return {
        icon: 'checkmark',
        filled: true,
        ink: colors.successText,
        tagSurface: colors.successContainer,
        tagInk: colors.onSuccessContainer,
      };
    case 'missed':
      return {
        icon: 'close',
        ink: colors.error,
        tagSurface: colors.errorContainer,
        tagInk: colors.onErrorContainer,
      };
    case 'late':
      return { icon: 'alert', ...warning };
    case 'skipped':
      return { icon: 'play-skip-forward', ...warning };
    case 'now':
      return { icon: 'notifications', ...current };
    case 'snoozed':
      return { icon: 'time', ...current };
    default:
      return {
        icon: state === 'unmarked' ? 'help' : '',
        ink: colors.textMuted,
        tagSurface: colors.surfaceContainerHigh,
        tagInk: colors.text,
      };
  }
}
