/**
 * AlarmTimeHeader — Alarm ekranı büyük saat ve tarih başlığı
 *
 * Yazı rengi alarm zemininden (ilaç rengi) türetilir; bkz. theme/alarmInk.ts.
 * Tarih/saat tam opak mürekkep kullanır: yarı saydam beyaz açık zeminde AA geçmiyordu.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface AlarmTimeHeaderProps {
  currentTime: string;
  currentDate: string;
  /** Zemine göre seçilmiş yazı rengi (getAlarmInk(...).text). Varsayılan beyaz. */
  textColor?: string;
}

export function AlarmTimeHeader({
  currentTime,
  currentDate,
  textColor = '#FFFFFF',
}: AlarmTimeHeaderProps) {
  return (
    <View style={styles.timeSection}>
      <Text style={[styles.currentTime, { color: textColor }]}>{currentTime}</Text>
      <Text style={[styles.currentDate, { color: textColor }]}>{currentDate}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  timeSection: {
    alignItems: 'center',
    paddingTop: 20,
  },
  currentTime: {
    fontSize: 64,
    fontWeight: '200',
    letterSpacing: 2,
  },
  currentDate: {
    fontSize: 16,
    marginTop: 8,
  },
});
