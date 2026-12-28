/**
 * useCaregiverRealtimeWatcher — Takip Edilen Hastaların Canlı Doz Dinleyicisi
 *
 * Bakıcının takip ettiği hastaların Firestore `medicineLogs` koleksiyonunu
 * gerçek zamanlı dinler. Hasta ilacını aldığında veya atladığında anında
 * sistem bildirimi + tam ekran canlı uyarı fırlatır.
 *
 * Doz kaydı, ilaç ya da hatırlatma saati değişince bu telefona kurulu "İlaç saati geldi"
 * bildirimlerini de yeniden eşitler; alınan ya da kapatılan dozun bildirimi iptal olur.
 */

import { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { PatientInfo } from '../types';
import { isStaleDoseLog } from '../domain/doseLogFreshness';
import { triggerCaregiverLiveAlert } from '../services/caregiverLiveAlertService';
import { syncCaregiverWatchSchedules } from '../services/caregiverWatchScheduler';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('useCaregiverRealtimeWatcher');

export function useCaregiverRealtimeWatcher(patients: PatientInfo[], enabled = true) {
  const seenLogIdsRef = useRef<Set<string>>(new Set());
  const patientMedicinesCacheRef = useRef<Map<string, Map<string, string>>>(new Map());
  const [isAppActive, setIsAppActive] = useState<boolean>(AppState.currentState === 'active');

  // Arka plana geçildiğinde pil tasarrufu için dinleyicileri duraklat
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const active = nextAppState === 'active';
      setIsAppActive(active);
      log.debug('AppState değişti, realtime dinleyici durumu:', { active });
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!enabled || !isAppActive || !patients || patients.length === 0) {
      return;
    }

    log.info('Canlı hasta dinleyicileri başlatılıyor', { count: patients.length });
    const unsubscribes: Array<() => void> = [];

    patients.forEach(patient => {
      if (!patient.id) return;

      // Eşitleme aynı koleksiyonları okur; Firestore bunu buradaki açık dinleyicilerin verisinden
      // karşılar. Sorguya sınır/sıralama eklemek paylaşımı bozar ve ek okuma doğurur.
      const resyncWatches = () => void syncCaregiverWatchSchedules([patient]);
      const onScheduleError = (err: Error) =>
        log.warn('Hasta programı dinlenemedi', { patientId: patient.id, error: err?.message });

      try {
        unsubscribes.push(
          onSnapshot(
            collection(db, 'users', patient.id, 'medicines'),
            snapshot => {
              // Hastanın ilaç isim kataloğunu önbelleğe al
              const names = new Map<string, string>();
              snapshot.forEach(d => {
                const data = d.data();
                if (data?.name) {
                  names.set(d.id, data.name);
                }
              });
              patientMedicinesCacheRef.current.set(patient.id, names);
              resyncWatches();
            },
            onScheduleError
          ),
          onSnapshot(
            collection(db, 'users', patient.id, 'reminderTimes'),
            resyncWatches,
            onScheduleError
          )
        );

        const logsRef = collection(db, 'users', patient.id, 'medicineLogs');
        let isFirstSnapshot = true;

        const unsub = onSnapshot(
          logsRef,
          snapshot => {
            resyncWatches();

            // İlk yüklemede mevcut tüm geçmiş logları "görüldü" olarak işaretle (eski log uyarısı verme)
            if (isFirstSnapshot) {
              snapshot.docs.forEach(doc => {
                seenLogIdsRef.current.add(doc.id);
              });
              isFirstSnapshot = false;
              log.debug('İlk snapshot logları yüklendi, canlı dinleme aktif', {
                patientId: patient.id,
                existingLogsCount: snapshot.docs.length,
              });
              return;
            }

            // İlk yüklemeden sonra gelen gerçek zamanlı değişiklikler
            snapshot.docChanges().forEach(async change => {
              if (change.type === 'added' || change.type === 'modified') {
                const logData = change.doc.data() as any;
                const logId = change.doc.id;

                const status = logData.status as 'taken' | 'skipped' | 'missed';
                if (status !== 'taken' && status !== 'skipped') {
                  return;
                }
                if (isStaleDoseLog(logData)) return;

                // Aynı logId ve status kombinasyonu için daha önce uyarı verildiyse tekrar tetikleme
                const eventKey = `${logId}_${status}`;
                if (seenLogIdsRef.current.has(eventKey)) {
                  return;
                }
                seenLogIdsRef.current.add(eventKey);
                seenLogIdsRef.current.add(logId);

                // İlaç ismini çözümle (log içindeki medicineName veya ilaç kataloğundan)
                let resolvedMedicineName = logData.medicineName;
                if (!resolvedMedicineName || resolvedMedicineName === 'İlaç') {
                  const medsMap = patientMedicinesCacheRef.current.get(patient.id);
                  if (medsMap && logData.medicineId && medsMap.has(logData.medicineId)) {
                    resolvedMedicineName = medsMap.get(logData.medicineId);
                  }
                }

                if (!resolvedMedicineName) {
                  resolvedMedicineName = 'İlaç';
                }

                log.info('Yeni canlı hasta doz hareketi yakalandı!', {
                  patient: patient.name,
                  medicine: resolvedMedicineName,
                  status,
                });

                await triggerCaregiverLiveAlert({
                  alertId: logId,
                  patientId: patient.id,
                  patientName: patient.name || 'Hastanız',
                  medicineName: resolvedMedicineName,
                  status,
                  scheduledTime: logData.scheduledTime,
                  takenAt: logData.takenAt,
                  timestamp: Date.now(),
                });
              }
            });
          },
          err => {
            log.warn('Hasta log dinleme hatası:', { patientId: patient.id, error: err?.message });
          }
        );

        unsubscribes.push(unsub);
      } catch (err) {
        log.error('Listener oluşturma hatası', { patientId: patient.id, err });
      }
    });

    return () => {
      log.info('Canlı hasta dinleyicileri kapatılıyor');
      unsubscribes.forEach(unsub => unsub());
    };
  }, [patients, enabled, isAppActive]);
}
