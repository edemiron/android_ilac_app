/**
 * "Hastanın programı değişti" sessiz push'u.
 *
 * Bakıcının telefonunda günün dozları için yerel "İlaç saati geldi" bildirimleri kuruludur.
 * Hasta hatırlatmayı ya da ilacı kapatınca, uygulaması kapalı olan bakıcı bunu ancak bu
 * mesajla öğrenir; telefon programı yeniden okuyup kurulu bildirimleri eşitler
 * (mobile/src/services/caregiverWatchScheduler.ts → `resyncWatchesFromPush`).
 * İlişki bitince ya da program izni kapanınca da aynı mesaj gider: telefon o hastanın
 * bildirimlerini siler.
 *
 * ⚠️ AZ GÖNDER. Mesaj uygulamayı uyandırabilmek için yüksek önceliklidir ama ekranda
 * görünmez; FCM böyle mesajları çok gören uygulamanın önceliğini düşürebilir ve bu SOS'u
 * da geciktirir. `collapseKey` de konmaz: birleştirilebilir mesajların cihaz başına kotası
 * (20) doz uyarılarıyla ortaktır. Bkz. FCM "Deprioritization" ve "Message throttling".
 */

const admin = require('firebase-admin');
const {
  getScheduleSyncTokens,
  resolveCanViewSchedule,
  resolveScheduleSyncToken,
  sendToTokens,
} = require('./notify');

const SCHEDULE_CHANGED_TYPE = 'caregiver_schedule_changed';

/** Bir düzenleme birden çok belge yazar; bu süre içindeki değişiklikler tek mesajda toplanır. */
const PUSH_DELAY_MS = 5_000;

/** Kurulu bildirimler yalnız o günün dozlarıdır; daha eski mesajın teslimi işe yaramaz. */
const PUSH_TTL_MS = 24 * 60 * 60 * 1000;

/** Bir dozun bugün, hangi saatte alınacağını belirleyen alanlar. */
const SCHEDULE_FIELDS = {
  medicines: [
    'isActive',
    'startDate',
    'endDate',
    'scheduleType',
    'specificDays',
    'intervalDays',
    'cycleDaysOn',
    'cycleDaysOff',
  ],
  reminderTimes: ['medicineId', 'time', 'isEnabled'],
};

/** Yeni kayıt bildirilmez: iptal edilecek kurulu bildirimi yoktur (buluttan ilk yükleme de budur). */
function isScheduleChange(collection, before, after) {
  if (!before) return false;
  if (!after) return true;
  return SCHEDULE_FIELDS[collection].some(
    (field) => JSON.stringify(before[field]) !== JSON.stringify(after[field])
  );
}

const buildMessage = (patientId) => ({
  data: { type: SCHEDULE_CHANGED_TYPE, patientId },
  android: { priority: 'high', ttl: PUSH_TTL_MS },
});

/** Tetikleyici olayındaki belgenin verisi; belge yoksa `undefined`. */
const read = (snapshot) => (snapshot && snapshot.exists ? snapshot.data() : undefined);

/** Hasta kimliği → gönderilmeyi bekleyen mesaj. */
const pendingPushes = new Map();

function pushScheduleChange(patientId, { db = admin.firestore(), send = sendToTokens, delayMs = PUSH_DELAY_MS }) {
  const waiting = pendingPushes.get(patientId);
  if (waiting) return waiting;

  const push = new Promise((resolve) => setTimeout(resolve, delayMs)).then(async () => {
    // Göndermeden ÖNCE silinir: bundan sonraki değişiklik kendi mesajını başlatmalı.
    pendingPushes.delete(patientId);
    const { tokens, relationshipRefs } = await getScheduleSyncTokens(db, patientId);
    if (!tokens.length) return;

    await send(db, tokens, buildMessage(patientId), { label: 'scheduleChange', relationshipRefs });
  });
  pendingPushes.set(patientId, push);
  return push;
}

/** `users/{userId}/medicines|reminderTimes` yazma tetikleyicilerinin ortak gövdesi. */
async function handleScheduleWrite(collection, event, options = {}) {
  const change = event.data;
  if (!change || !isScheduleChange(collection, read(change.before), read(change.after))) return;

  try {
    await pushScheduleChange(event.params.userId, options);
  } catch (error) {
    console.error(`[scheduleChange] ${collection} push'u gonderilemedi:`, error);
  }
}

const canWatchSchedule = (relationship) =>
  !!relationship && relationship.status === 'active' && resolveCanViewSchedule(relationship);

/**
 * `caregiverRelationships/{id}` yazma tetikleyicisi: bakıcı programı görme yetkisini yitirdiyse
 * (ilişki silindi ya da bitti, hasta hesabını sildi, izin kapandı) cihazına haber verir.
 * Alıcı ESKİ kayıttan bulunur; yenisi silinmiş olabilir.
 */
async function handleRelationshipWrite(event, { db = admin.firestore(), send = sendToTokens } = {}) {
  const before = read(event.data && event.data.before);
  if (!canWatchSchedule(before) || canWatchSchedule(read(event.data.after))) return;

  try {
    const token = await resolveScheduleSyncToken(db, before);
    if (token) await send(db, [token], buildMessage(before.patientId), { label: 'relationshipEnded' });
  } catch (error) {
    console.error('[scheduleChange] iliski sonu push\'u gonderilemedi:', error);
  }
}

module.exports = { isScheduleChange, handleScheduleWrite, handleRelationshipWrite };
