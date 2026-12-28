/**
 * Acil durum ekranından elle başlatılan siren.
 *
 * Durumu ekranın dışında tutulur: siren çalarken uygulama kilitlenirse o ekran gizlenir, siren
 * çalmaya devam eder ve kilit ekranı onu PIN'siz susturabilmelidir.
 */
import { Vibration } from 'react-native';
import { create } from 'zustand';

import { playAlarmSound, stopAlarmSound } from '../utils/alarmSoundManager';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('Siren');

export const useSirenStore = create<{ isPlaying: boolean }>(() => ({ isPlaying: false }));

export function startSiren(): void {
  useSirenStore.setState({ isPlaying: true });
  playAlarmSound(100, 'urgent_alert', true).catch(err => log.error('Siren sesi çalınamadı', err));
  Vibration.vibrate([0, 800, 300, 800, 300, 800, 300, 1000], true);
}

/** Siren çalmıyorsa dokunmaz: aynı ses kanalında o an bir doz alarmı çalıyor olabilir. */
export function stopSiren(): void {
  if (!useSirenStore.getState().isPlaying) return;
  useSirenStore.setState({ isPlaying: false });
  stopAlarmSound().catch(err => log.error('Siren sesi durdurulamadı', err));
  Vibration.cancel();
}
