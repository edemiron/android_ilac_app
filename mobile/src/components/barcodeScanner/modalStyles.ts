import { StyleSheet } from 'react-native';
import { MIN_FONT_SIZE } from '../../theme/a11y';

export const modalStyles = StyleSheet.create({
  sourceBadge: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  sourceBadgeText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    flexShrink: 1,
  },
  confidenceText: {
    fontSize: MIN_FONT_SIZE,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  warningBannerText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoLabel: {
    fontSize: 14,
    flex: 1,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  sourceInfoBox: {
    padding: 12,
    borderRadius: 12,
    marginTop: 16,
  },
  sourceInfoText: {
    fontSize: MIN_FONT_SIZE,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  // Büyük yazıda iki düğme yan yana sığmazsa alt alta sarar.
  button: {
    flexGrow: 1,
    flexBasis: 140,
  },
});
