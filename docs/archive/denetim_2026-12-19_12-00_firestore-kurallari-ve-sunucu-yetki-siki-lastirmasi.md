# Firestore kuralları ve Cloud Functions yetki sıkılaştırması (dal: `fix/firestore-kurallari-ve-sunucu`)

**Durum:** commit'lendi, **yayınlanmadı** (kurallar `firebase deploy --only firestore:rules`, fonksiyonlar `--only functions` ile ayrıca yayınlanmalı).

## Yapılanlar

| # | Bulgu | Karar |
| :-: | :-- | :-- |
| Y3 | `caregiverRelationships` create'inde hasta `patientId == auth.uid` ile seçtiği HERHANGİ bir `caregiverId`'ye ilişki yazabiliyordu → kurbanın `caregiverAlerts` kutusuna sahte SOS zinciri | Kural dalı kaldırıldı. İlişki yalnızca bakıcının davet kanıtıyla (eski istemciler) veya sunucuda (Admin SDK) kurulur. Tek istemci yazıcısı olan eski-kimlik taşıması `migrateCaregiverRelationshipIds` callable'ına taşındı. |
| Y2 | `onCaregiverAlertCreated` ilişkiyi doğrulamadan sirenli push gönderiyordu | `notify.isActiveAlertRecipient`: `{patientId}__{caregiverId}` var + `active` + bildirim izni açık değilse push YOK (fail-closed). |
| Y4 | İzin şeması: sunucu iç içe `permissions`, istemci üst düzey `canX`; sunucu `canReceiveAlerts`'i davetteki seçime bakmadan `true` yazıyordu; kurallar izinleri hiç uygulamıyordu | Sunucu artık üst düzey + iç içe yazıyor (`canReceiveAlerts` davetten). İstemci okuyucuları `withResolvedPermissions` ile iki şemayı çözüyor. Kurallar `canViewSchedule` (medicines/reminderTimes) ve `canViewHistory` (medicineLogs) okumasını uyguluyor (bayraksız ilişki = izin var, geriye dönük uyum). |
| Y5 | Gemini callable'larında kota/uzunluk sınırı yok, anahtar URL sorgusunda | `aiUsage/{uid}` günlük kota (transaction, limit 100, fail-closed), prompt sınırı (8000 / search 2000+64), anahtar `x-goog-api-key` başlığında. `enforceAppCheck` AÇILMADI. |

## Yapılmayanlar / karar gerekli

- **`caregiverInvites` `allow get` daraltması** — `docs/DAVET_KODU_ALLOW_GET_DARALTMA_YAYILIM_PLANI.md` kademeli yayın şartına bağlı (Play Console'da eski sürüm payı ölçülmeli). Güncel istemci doğrudan `getDoc` yapmıyor ama sahadaki eski sürümler yapıyor.
- **Günlük AI kota sayısı (100)** ürün kararıdır.
- **App Check** kurulmadan `enforceAppCheck` açılmamalı.

## Doğrulama

- Emülatör (Java 21): `firestoreRules.behavioral.test.ts` 43/43 (11 yeni; 5'i kural değişikliğinden önce kırmızıydı).
- `firestoreRules.contract`, `src/__tests__/server/*` (sunucu mantığı sahte Firestore ile), `caregiverService`/`caregiverHelpers` testleri.

## Dağıtım sırası

1. Functions deploy (`migrateCaregiverRelationshipIds` + güncellenmiş `redeemCaregiverInvite`/tetikleyici). 2. Kurallar deploy. Sıra ters olursa eski-kimlik taşıması yeni istemcide callable bulunamayıp sessizce 0/0 döner (veri kaybı yok).
