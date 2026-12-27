/**
 * CitySelectorBar — Popüler şehirler ve En Yakınlar yatay filtreleme çipleri
 *
 * "Dolu Göz" dili: tek seçimli şehir filtresi ortak `Chip` ile çizilir (radio).
 */

import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Chip } from '../../../components/common/Chip';

interface CitySelectorBarProps {
  selectedCity: string;
  onSelectCity: (city: string) => void;
  cities: readonly string[];
}

export function CitySelectorBar({ selectedCity, onSelectCity, cities }: CitySelectorBarProps) {
  return (
    <View style={styles.cityChipsContainer} accessibilityRole="radiogroup">
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={cities}
        keyExtractor={item => item}
        contentContainerStyle={styles.cityChipsList}
        renderItem={({ item }) => (
          <Chip
            // Şehir adı servis anahtarıdır; yalnız görünen metin cümle düzenindedir.
            label={item === 'En Yakınlar' ? 'En yakınlar' : item}
            selected={selectedCity === item}
            onPress={() => onSelectCity(item)}
            role="radio"
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cityChipsContainer: {
    marginBottom: 12,
  },
  cityChipsList: {
    paddingHorizontal: 16,
    gap: 8,
  },
});
