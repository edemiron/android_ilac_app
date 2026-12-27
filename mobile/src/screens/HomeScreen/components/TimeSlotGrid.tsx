import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useHaptics } from '../../../hooks/useHaptics';
import { ThemeColors } from '../../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../../theme/menu';
import { TodayReminder } from '../types';

/** Dilim ikonu: menüde emoji yerine çıplak, tek ton ikon. */
const SLOT_ICONS: Record<TimeSlotGroupData['key'], string> = {
  morning: 'sunny-outline',
  noon: 'partly-sunny-outline',
  evening: 'cloudy-night-outline',
  night: 'moon-outline',
};

export interface TimeSlotGroupData {
  key: 'morning' | 'noon' | 'evening' | 'night';
  label: string;
  emoji: string;
  items: TodayReminder[];
}

interface TimeSlotGridProps {
  slots: TimeSlotGroupData[];
  activeSlotKey: string;
  onSelectSlot: (slotKey: 'morning' | 'noon' | 'evening' | 'night') => void;
  colors: ThemeColors;
  language: string;
}

export const TimeSlotGrid: React.FC<TimeSlotGridProps> = ({
  slots,
  activeSlotKey,
  onSelectSlot,
  colors,
  language,
}) => {
  const haptics = useHaptics();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const handlePress = (slotKey: 'morning' | 'noon' | 'evening' | 'night') => {
    haptics.trigger('selection');
    onSelectSlot(slotKey);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: menu.label }]} accessibilityRole="header">
          {isTr ? 'Zaman dilimleri' : 'Time slots'}
        </Text>
        <Text style={[styles.sectionHint, { color: menu.secondaryText }]}>
          {isTr ? 'Detay için dokun' : 'Tap for details'}
        </Text>
      </View>

      <View style={styles.grid}>
        {slots.map(slot => {
          const total = slot.items.length;
          const taken = slot.items.filter(r => r.log?.status === 'taken').length;
          const isComplete = total > 0 && taken === total;
          const isActive = slot.key === activeSlotKey;
          const isEmpty = total === 0;
          const showActive = isActive && !isComplete;

          const countText = isEmpty
            ? isTr
              ? 'İlaç yok'
              : 'No meds'
            : `${total} ${isTr ? 'ilaç' : 'meds'}`;
          const progressText = isEmpty
            ? ''
            : isComplete
              ? isTr
                ? 'Tamamlandı'
                : 'Complete'
              : `${taken}/${total} ${isTr ? 'alındı' : 'taken'}`;
          const activeText = isTr ? 'Aktif' : 'Active';

          return (
            <TouchableOpacity
              key={slot.key}
              style={[
                styles.slotCard,
                { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
              ]}
              onPress={() => handlePress(slot.key)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={[
                slot.label,
                showActive ? activeText : '',
                countText,
                progressText,
              ]
                .filter(Boolean)
                .join(', ')}
            >
              {/* Üst satır: ikon + ad + "Aktif" (şu anki dilim; seçim değil, durum yazısı) */}
              <View style={styles.cardTopRow}>
                <View style={styles.slotTitleGroup}>
                  <Ionicons name={SLOT_ICONS[slot.key]} size={20} color={menu.icon} />
                  <Text style={[styles.slotLabel, { color: menu.label }]}>{slot.label}</Text>
                </View>

                {showActive && (
                  <Text style={[styles.activeText, { color: colors.primaryText }]}>
                    {activeText}
                  </Text>
                )}
              </View>

              {/* Alt satır: sayı + durum + ok */}
              <View style={styles.cardBottomRow}>
                <View style={styles.counts}>
                  <Text style={[styles.slotCount, { color: menu.secondaryText }]}>{countText}</Text>
                  {!isEmpty && (
                    <View style={styles.progressRow}>
                      {isComplete && (
                        <Ionicons name="checkmark-circle" size={16} color={colors.successText} />
                      )}
                      <Text
                        style={[
                          styles.progressText,
                          { color: isComplete ? colors.successText : menu.secondaryText },
                        ]}
                      >
                        {progressText}
                      </Text>
                    </View>
                  )}
                </View>

                <Ionicons name="chevron-forward" size={20} color={menu.icon} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: 8,
    rowGap: 2,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  sectionHint: {
    fontSize: 14,
    fontWeight: '500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  slotCard: {
    width: '48.4%',
    borderRadius: MENU.radius.tile,
    borderWidth: 1,
    padding: 12,
    minHeight: 88,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // Büyük yazıda "Aktif" yazısı kart kenarında kesilmesin: başlığın altına sarsın.
    flexWrap: 'wrap',
    columnGap: 6,
    rowGap: 4,
  },
  slotTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  slotLabel: {
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
  },
  activeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  counts: {
    flexShrink: 1,
  },
  slotCount: {
    fontSize: 14,
    fontWeight: '500',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
});
