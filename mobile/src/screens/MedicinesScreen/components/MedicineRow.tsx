import { Image, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BlisterStrip } from '../../../components/common/BlisterStrip';
import { PillGlyph } from '../../../components/common/PillGlyph';
import { SelectionEye } from '../../../components/common/SelectionEye';
import { useTheme } from '../../../contexts/ThemeContext';
import { resolveMedicineForm } from '../../../domain/medicineForm';
import { getMedicineStock } from '../../../domain/medicineStock';
import { isLargeFontScale, MIN_TOUCH_TARGET, SENIOR_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';
import type { Medicine } from '../../../types';
import { hasTreatmentEnded } from '../../../utils/timeCalculator';
import type { MedicinesCopy } from '../copy';
import { decodeDosage, getExpiryStatus, matchedIngredient } from '../helpers';

/** "47,5 mg" satır sonunda bölünmez: sayı biriminden ayrı okunmasın. */
const keepUnitWithNumber = (dosage: string) => dosage.replace(/(\d) (?=\S)/g, '$1\u00A0');

interface Detail {
  icon: string;
  text: string;
  /** Simgenin anlattığını ekran okuyucuya söyler. */
  spoken?: string;
}

interface Badge {
  icon: string;
  text: string;
  warning?: boolean;
}

export interface MedicineRowProps {
  medicine: Medicine;
  times: string[];
  searchQuery: string;
  copy: MedicinesCopy;
  senior: boolean;
  /** Seçim modunda satır onay kutusudur; dışında `undefined`. */
  selected?: boolean;
  onPress: (medicine: Medicine) => void;
  onLongPress: (medicine: Medicine) => void;
  onOptions: (medicine: Medicine) => void;
}

/** Bir ilaç: hapın kendisi, adı ve dozu, saatleri, uyarıları ve kalan stoku. */
export function MedicineRow({
  medicine,
  times,
  searchQuery,
  copy,
  senior,
  selected,
  onPress,
  onLongPress,
  onOptions,
}: MedicineRowProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const { fontScale } = useWindowDimensions();
  const isLargeText = senior || isLargeFontScale(fontScale);
  const isSelecting = selected !== undefined;
  const { name, isActive, imageUri, color } = medicine;

  const dosage = decodeDosage(medicine.dosage);
  const ingredient = matchedIngredient(medicine, searchQuery);
  const details = [
    {
      icon: 'time-outline',
      text: copy.times(times),
      spoken: times.length > 0 ? copy.spokenTimes(times) : undefined,
    },
    { icon: 'calendar-outline', text: copy.schedule(medicine) },
    { icon: 'flag-outline', text: copy.endDate(medicine) },
    { icon: 'information-circle-outline', text: copy.instruction(medicine) },
  ].filter((line): line is Detail => !!line.text);

  const stock = getMedicineStock(medicine);
  const isOut = !!stock?.low && stock.count === 0;
  const expiry = getExpiryStatus(medicine.expiryDate, medicine.expiryReminderDays);
  const badges = [
    !isActive && { icon: 'pause', text: copy.paused },
    hasTreatmentEnded(medicine) && { icon: 'flag-outline', text: copy.ended },
    medicine.isCritical && { icon: 'heart-outline', text: copy.critical },
    stock?.low && {
      icon: 'warning-outline',
      text: isOut ? copy.outOfStock : copy.lowStock,
      warning: true,
    },
    expiry === 'expired' && { icon: 'warning-outline', text: copy.expired, warning: true },
    expiry === 'expiring' && { icon: 'calendar-outline', text: copy.expiring, warning: true },
  ].filter((badge): badge is Badge => !!badge);

  const stockLeft = stock && !isOut ? copy.stockLeft(stock) : null;
  const form = resolveMedicineForm(medicine);
  const isCountable = form === 'tablet' || form === 'capsule';

  const label = [
    name,
    dosage,
    ingredient && copy.ingredient(ingredient),
    ...details.map(({ text, spoken }) => spoken ?? text),
    ...badges.map(badge => badge.text),
    stockLeft,
  ]
    .filter(Boolean)
    .join(', ');

  const boxSize = isLargeText ? BOX_SIZE.compact : BOX_SIZE.regular;
  const box = { width: boxSize, height: boxSize, borderRadius: Math.round(boxSize * 0.28) };
  const detailType = pillboxType(15, senior);
  const secondary = [detailType, styles.wrap, { color: menu.secondaryText }];
  // Satır sarınca simge ilk satırın hizasında kalır.
  const detailIcon = {
    marginTop: Math.max(0, ((detailType.lineHeight ?? 0) * fontScale - MENU.icon.glyph) / 2),
  };
  const optionsSize = senior ? SENIOR_TOUCH_TARGET : MIN_TOUCH_TARGET;

  return (
    <View
      style={[
        styles.row,
        isLargeText && styles.alignTop,
        selected && { backgroundColor: menu.selectedSurface },
      ]}
    >
      <TouchableOpacity
        style={[styles.main, isLargeText && styles.alignTop]}
        onPress={() => onPress(medicine)}
        // Seçimde de tanımlı kalmalı: yoksa seçimi açan uzun basış, parmak kalkınca dokunuş da sayılır.
        onLongPress={() => (isSelecting ? onPress : onLongPress)(medicine)}
        activeOpacity={0.7}
        accessibilityRole={isSelecting ? 'checkbox' : 'button'}
        accessibilityState={isSelecting ? { checked: selected } : undefined}
        accessibilityLabel={label}
        accessibilityHint={isSelecting ? undefined : `${copy.openHint}. ${copy.longPressHint}`}
      >
        {isSelecting && <SelectionEye selected={selected} />}
        <View
          style={[styles.box, box, { backgroundColor: menu.tray }, !isActive && styles.pausedBox]}
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={box} />
          ) : (
            <PillGlyph medicine={medicine} size={Math.round(boxSize * 0.78)} />
          )}
        </View>

        <View style={styles.texts}>
          <Text
            style={[
              pillboxType(19, senior),
              styles.name,
              { color: isActive ? menu.label : menu.secondaryText },
            ]}
          >
            {name}
            {dosage !== '' && (
              <Text style={[pillboxType(17, senior), styles.dosage, { color: menu.secondaryText }]}>
                {`  ${keepUnitWithNumber(dosage)}`}
              </Text>
            )}
          </Text>
          {ingredient && <Text style={secondary}>{copy.ingredient(ingredient)}</Text>}
          {details.map(({ icon, text }) => (
            <View key={icon} style={styles.line}>
              <Ionicons name={icon} size={MENU.icon.glyph} color={menu.icon} style={detailIcon} />
              <Text style={secondary}>{text}</Text>
            </View>
          ))}
          {badges.length > 0 && (
            <View style={styles.badges}>
              {badges.map(({ icon, text, warning }) => {
                const ink = warning ? colors.onWarningContainer : menu.label;
                return (
                  <View
                    key={text}
                    style={[
                      styles.badge,
                      { backgroundColor: warning ? colors.warningContainer : menu.tray },
                    ]}
                  >
                    <Ionicons name={icon} size={14} color={ink} />
                    <Text style={[pillboxType(14, senior), styles.badgeText, { color: ink }]}>
                      {text}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
          {stock && isCountable && <BlisterStrip count={stock.count} color={color} />}
          {stockLeft && (
            <Text
              style={[secondary, stock?.low && [styles.lowStock, { color: colors.warningText }]]}
            >
              {stockLeft}
            </Text>
          )}
        </View>
      </TouchableOpacity>

      {!isSelecting && (
        <TouchableOpacity
          style={[
            styles.options,
            isLargeText && styles.optionsTop,
            { width: optionsSize, height: optionsSize },
          ]}
          onPress={() => onOptions(medicine)}
          activeOpacity={0.6}
          accessibilityRole="button"
          accessibilityLabel={copy.options(name)}
        >
          <Ionicons name="ellipsis-vertical" size={MENU.icon.row} color={menu.icon} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const BOX_SIZE = { regular: 76, compact: 56 };

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  // Büyük yazıda satır uzar; hap ve düğme ilacın adıyla aynı hizada kalır.
  alignTop: {
    alignItems: 'flex-start',
  },
  optionsTop: {
    marginTop: 10,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 4,
  },
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pausedBox: {
    opacity: 0.5,
  },
  texts: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 5,
  },
  name: {
    fontWeight: '700',
  },
  dosage: {
    fontWeight: '500',
  },
  line: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  wrap: {
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  // Sütunu doldurur: içeriğe göre daralınca Yoga uzun rozeti iki satır sayıp boşluk bırakıyor.
  badges: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: MENU.radius.round,
  },
  badgeText: {
    flexShrink: 1,
    fontWeight: '700',
  },
  lowStock: {
    fontWeight: '700',
  },
  options: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
