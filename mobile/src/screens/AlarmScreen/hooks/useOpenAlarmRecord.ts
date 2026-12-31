/**
 * Bu alarm ekranını "ekrandaki alarm" olarak kaydeder (bkz. notifications/alarmDedup.ts).
 *
 * `beforeRemove` yalnız ekran gezinmeyle kapanınca gelir (al, atla, ertele, geri tuşu, başka yerden
 * çözülen doz). Activity yeniden kurulurken ağaç sökülür ama olay gelmez; kayıt kalır ve yeni ağaç
 * alarmı geri açar (`useAlarmNavigation`).
 */
import { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';

import type { RootStackParamList } from '../../../types';
import { forgetOpenAlarm, rememberOpenAlarm } from '../../../utils/notifications/alarmDedup';

export function useOpenAlarmRecord(): void {
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'Alarm'>>();

  // Ekran açıkken çalan başka doz aynı ekranın parametrelerini değiştirir.
  useEffect(() => {
    if (params) rememberOpenAlarm(params);
  }, [params]);

  useEffect(() => navigation.addListener('beforeRemove', () => forgetOpenAlarm()), [navigation]);

  // Bağlantının açtığı alarmın altında ekran yoktur: geri tuşu Activity'yi bitirir, `beforeRemove`
  // gelmez. Bu da kapatmaktır; uygulama yeniden açılınca alarm geri gelmemeli.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!navigation.canGoBack()) forgetOpenAlarm();
      return false;
    });
    return () => subscription.remove();
  }, [navigation]);
}
