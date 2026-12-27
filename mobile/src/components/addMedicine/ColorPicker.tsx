import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  MEDICINE_COLORS,
  MEDICINE_CATEGORIES,
  MedicineCategoryInfo,
} from '../../stores/medicineStore';
import { ThemeColors } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { MedicineCategory } from '../../types';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { pickOnColor } from '../../theme/contrast';
import { getMenuColors } from '../../theme/menu';
import { Chip } from '../common/Chip';

interface Props {
  value: string;
  onSelect: (color: string) => void;
  category?: MedicineCategory;
  onCategorySelect?: (category: MedicineCategory) => void;
  label: string;
  colors: ThemeColors;
}

/** Renk örneklerinin adları: ekran okuyucu ve seçili rengin görünen etiketi için. */
const COLOR_NAMES: Record<string, { tr: string; en: string }> = {
  '#FF6B6B': { tr: 'Kırmızı', en: 'Red' },
  '#4ECDC4': { tr: 'Turkuaz', en: 'Turquoise' },
  '#45B7D1': { tr: 'Mavi', en: 'Blue' },
  '#96CEB4': { tr: 'Yeşil', en: 'Green' },
  '#FFD93D': { tr: 'Sarı', en: 'Yellow' },
  '#C9A0DC': { tr: 'Mor', en: 'Purple' },
  '#FF8C69': { tr: 'Turuncu', en: 'Orange' },
  '#98D8C8': { tr: 'Nane', en: 'Mint' },
};

export function ColorPicker({ value, onSelect, category, onCategorySelect, label, colors }: Props) {
  const { language } = useLanguage();
  const isTr = language === 'tr';
  const styles = createStyles(colors);
  const menu = getMenuColors(colors);

  const colorName = (color: string, index: number) => {
    const names = COLOR_NAMES[color.toUpperCase()];
    return names ? (isTr ? names.tr : names.en) : `${label} ${index + 1}`;
  };
  const selectedIndex = MEDICINE_COLORS.findIndex(c => c === value);

  // Kategori seçmek ilaç rengini de kategori rengine çeker (davranış aynı).
  const handleCategoryPress = (cat: MedicineCategoryInfo) => {
    onCategorySelect?.(cat.key);
    onSelect(cat.color);
  };

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{isTr ? 'Kategori' : 'Category'}</Text>
      <View style={styles.categoryGrid} accessibilityRole="radiogroup">
        {MEDICINE_CATEGORIES.map(cat => (
          <Chip
            key={cat.key}
            label={cat.label}
            selected={category === cat.key}
            role="radio"
            onPress={() => handleCategoryPress(cat)}
          />
        ))}
      </View>

      <Text style={[styles.label, { marginTop: 16 }]}>{label}</Text>
      <View style={styles.colorContainer} accessibilityRole="radiogroup">
        {MEDICINE_COLORS.map((color, index) => {
          const isSelected = value === color;
          return (
            // Dokunma hedefi 48x48dp şeffaf kap; görsel daire (34dp) içinde küçük kalır.
            <TouchableOpacity
              key={color}
              style={styles.colorTarget}
              onPress={() => onSelect(color)}
              accessibilityRole="radio"
              accessibilityLabel={colorName(color, index)}
              accessibilityState={{ checked: isSelected }}
            >
              <View style={[styles.colorButton, { backgroundColor: color }]}>
                {isSelected && <Ionicons name="checkmark" size={22} color={pickOnColor(color)} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
      {selectedIndex >= 0 && (
        <Text style={[styles.colorName, { color: menu.secondaryText }]}>
          {colorName(MEDICINE_COLORS[selectedIndex], selectedIndex)}
        </Text>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    inputGroup: {
      marginTop: 20,
      zIndex: 1,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 8,
    },
    categoryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 8,
    },
    colorContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    // 48dp'lik kap hücreleri arasında boşluk yok: görsel daireler arası 14dp (eskiden 12).
    colorTarget: {
      width: MIN_TOUCH_TARGET,
      height: MIN_TOUCH_TARGET,
      alignItems: 'center',
      justifyContent: 'center',
    },
    colorButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },
    colorName: {
      fontSize: MIN_FONT_SIZE,
      marginTop: 4,
    },
  });
