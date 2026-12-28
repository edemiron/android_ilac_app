/**
 * CaregiverPatientDetailModal — Hasta Detay & Canlı İlaç Takip Paneli
 *
 * Bakıcı takip ettiği hastanın üzerine tıkladığında açılır:
 * - Günlük ilaç programı ve saatleri (Sabah, Öğle, Akşam, Gece)
 * - Canlı alınma / atlanma / bekleme durumu
 * - Uyum ilerleme çubuğu
 * - İlaç geçmişi ve tüm reçeteli ilaçlar listesi
 * - Hastaya canlı "📢 Hatırlat" (Remote Nudge) tam ekran mesaj gönderme
 * - Hastayı doğrudan arama köprüsü
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Linking, TextInput } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { PatientInfo } from '../../../types';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import {
  getPatientFullSchedule,
  getPatientPhoneNumber,
  subscribeToPatientLiveLogs,
  logMedicineTakenByCaregiver,
  sendRemoteReminderToPatient,
  type PatientFullSchedule,
} from '../../../services/caregiverService';
import { getTelUri, formatPhoneNumber } from '../../../utils/phoneHelpers';
import { useAuth } from '../../../contexts/AuthContext';
import { useHaptics } from '../../../hooks/useHaptics';
import { findDoseLogOnLocalDate, getDateKeyInFrame } from '../../../domain/doseLog';
import { getDeviceTimeZone } from '../../../domain/timeZone';
import { AVATAR_INITIALS_TEXT_PROPS, MIN_FONT_SIZE } from '../../../theme/a11y';
import { primaryTintInk } from '../../../theme/primaryTint';
import { getMenuColors, MENU } from '../../../theme/menu';
import { ModalSheet } from '../../../components/common/ModalSheet';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { HeaderIconButton } from '../../../components/common/HeaderIconButton';
import { OptionRow } from '../../../components/common/OptionRow';
import { SegmentTabs, type SegmentTabItem } from '../../../components/common/SegmentTabs';
import { useAlert } from '../../../contexts/AlertContext';

type DetailTab = 'today' | 'history' | 'medicines';

interface CaregiverPatientDetailModalProps {
  visible: boolean;
  patient: PatientInfo | null;
  onClose: () => void;
  colors: ThemeColors;
  language: string;
}

export function CaregiverPatientDetailModal({
  visible,
  patient,
  onClose,
  colors,
  language,
}: CaregiverPatientDetailModalProps) {
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';
  const haptics = useHaptics();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<DetailTab>('today');
  const { showAlert } = useAlert();
  const [isLoading, setIsLoading] = useState(true);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [scheduleData, setScheduleData] = useState<Omit<PatientFullSchedule, 'todayKey'>>({
    medicines: [],
    todayReminderTimes: [],
    logs: [],
    todayCompletedCount: 0,
    todayTotalCount: 0,
    todayPercent: null,
    scheduleReadable: false,
    historyReadable: false,
    patientTimeZone: null,
  });

  // Hatırlatma (Nudge) Gönderme Modalı State'leri
  const [nudgeModalVisible, setNudgeModalVisible] = useState(false);
  const [selectedDoseForNudge, setSelectedDoseForNudge] = useState<any | null>(null);
  const [customNudgeMessage, setCustomNudgeMessage] = useState('');
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(0);
  const [isSendingNudge, setIsSendingNudge] = useState(false);

  // Veri yükleme & Canlı Firestore dinleyicisi
  useEffect(() => {
    if (!visible || !patient) return;

    setIsLoading(true);

    // Telefon ve programı getir
    Promise.all([getPatientFullSchedule(patient.id), getPatientPhoneNumber(patient.id)]).then(
      ([sched, phone]) => {
        setScheduleData(sched);
        setPhoneNumber(phone);
        setIsLoading(false);
      }
    );

    // Canlı log dinleyicisi
    const unsub = subscribeToPatientLiveLogs(patient.id, () => {
      getPatientFullSchedule(patient.id).then(sched => {
        setScheduleData(sched);
      });
    });

    return () => unsub();
  }, [visible, patient]);

  if (!patient) return null;

  const patientName = patient.name || (isTr ? 'Kayıtlı Hasta' : 'Patient');
  const caregiverName =
    user?.displayName || user?.email?.split('@')[0] || (isTr ? 'Bakıcınız' : 'Caregiver');

  const getInitials = (name: string) => {
    if (!name) return 'H';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const handleCallPatient = () => {
    haptics.trigger('selection');
    if (phoneNumber) {
      const uri = getTelUri(phoneNumber);
      Linking.openURL(uri).catch(() => {
        showAlert({
          type: 'error',
          title: isTr ? 'Arama Başlatılamadı' : 'Could Not Start Call',
          message: isTr
            ? 'Cihazınızda arama uygulaması açılamadı.'
            : 'Could not open the dialer app.',
        });
      });
    } else {
      showAlert({
        type: 'warning',
        title: isTr ? 'Telefon Numarası Yok' : 'No Phone Number',
        message: isTr
          ? `${patientName} henüz profiline bir telefon numarası eklememiş. Acil durumlarda hastanıza doğrudan ulaşabilmek için hastanızın Ayarlar > Hesap Bilgileri ekranından telefon numarasını eklemesini isteyebilirsiniz.`
          : `${patientName} has not added a phone number yet. Please ask the patient to add their number in Settings > Account Details.`,
      });
    }
  };

  const handleMarkAsTaken = async (dose: {
    medicineName: string;
    time: string;
    medicineId?: string;
    reminderTimeId?: string;
  }) => {
    haptics.trigger('medium');
    // İlaç ve hatırlatma kimliği de yazılır: yalnız ad + saat taşıyan kayıt hastanın
    // cihazında hiçbir doza eşlenemiyordu (bkz. domain/caregiverLog.ts).
    await logMedicineTakenByCaregiver(
      patient.id,
      dose.medicineName,
      dose.time,
      dose.medicineId,
      dose.reminderTimeId
    );
    const updated = await getPatientFullSchedule(patient.id);
    setScheduleData(updated);
  };

  // Hatırlatma Modalını Aç
  const handleOpenNudgeModal = (dose: any) => {
    haptics.trigger('selection');
    setSelectedDoseForNudge(dose);
    setCustomNudgeMessage('');
    setSelectedPresetIndex(0);
    setNudgeModalVisible(true);
  };

  // Hatırlatma Gönder
  const handleSendNudge = async () => {
    if (!selectedDoseForNudge || !user?.uid) return;

    haptics.trigger('medium');
    setIsSendingNudge(true);

    const presetMessages = [
      isTr
        ? `Lütfen ${selectedDoseForNudge.medicineName} (${selectedDoseForNudge.time}) ilacınızı almayı unutmayın!`
        : `Please remember to take your ${selectedDoseForNudge.medicineName} (${selectedDoseForNudge.time}) dose!`,
      isTr
        ? `İlacınızı aldınız mı? Lütfen uygulamanızdan işaretleyin.`
        : `Have you taken your medication? Please mark it in your app.`,
      isTr
        ? `Sağlığınız bizim için çok önemli, lütfen ilacınızı ihmal etmeyin.`
        : `Your health is very important, please do not skip your medicine.`,
    ];

    const finalMessage =
      customNudgeMessage.trim() || presetMessages[selectedPresetIndex] || presetMessages[0];

    const result = await sendRemoteReminderToPatient({
      patientId: patient.id,
      caregiverId: user.uid,
      caregiverName,
      medicineId: selectedDoseForNudge.medicineId,
      medicineName: selectedDoseForNudge.medicineName,
      scheduledTime: selectedDoseForNudge.time,
      reminderTimeId: selectedDoseForNudge.reminderTimeId,
      doseStatus: selectedDoseForNudge.status,
      customMessage: finalMessage,
    });

    setIsSendingNudge(false);
    setNudgeModalVisible(false);

    if (result.success) {
      haptics.trigger('success');
      showAlert({
        type: 'success',
        title: isTr ? '📢 Hatırlatma İletildi!' : '📢 Reminder Sent!',
        message: isTr
          ? `${patientName} kullanıcısının telefonuna tam ekran canlı hatırlatma mesajı gönderildi.`
          : `A live full-screen reminder has been sent to ${patientName}'s phone.`,
      });
    } else {
      haptics.trigger('error');
      showAlert({
        type: 'error',
        title: isTr ? 'Hata' : 'Error',
        message: result.error || 'Hatırlatma iletilemedi.',
      });
    }
  };

  // ⚠️ v1.7.10 — YEREL gun (bkz. domain/doseLog.ts). "Bugün" HASTANIN saat diliminde
  // hesaplanır; saat dilimi bilinmiyorsa bakıcının cihaz saat dilimine düşer.
  const patientTimeZone = scheduleData.patientTimeZone;
  const todayStr = getDateKeyInFrame(new Date(), patientTimeZone);
  // Saatler hastanın duvar saatidir; bakıcı başka saat dilimindeyse bunu söyle.
  const deviceTimeZone = getDeviceTimeZone();
  const showPatientZoneNote =
    !!patientTimeZone && !!deviceTimeZone && patientTimeZone !== deviceTimeZone;

  const todayDoses = scheduleData.todayReminderTimes
    .map(rt => {
      const med = scheduleData.medicines.find(m => m.id === rt.medicineId) || {
        name: (rt as any).medicineName || 'İlaç',
        color: '#0D9488',
        dosage: '',
      };

      // Aynı ilaç + aynı YEREL gün + aynı hatırlatma/saat (eski eşleme günü
      // kontrol etmiyordu; dünkü kayıt bugünkü dozu "alındı" gösteriyordu).
      const matchingLog = findDoseLogOnLocalDate(
        scheduleData.logs,
        { medicineId: rt.medicineId, reminderTimeId: rt.id, time: rt.time, medicineName: med.name },
        todayStr,
        patientTimeZone
      );

      return {
        reminderTimeId: rt.id,
        medicineId: rt.medicineId,
        medicineName: med.name,
        dosage: med.dosage,
        instructions: med.instructions,
        color: med.color || '#0D9488',
        time: rt.time,
        status: matchingLog ? matchingLog.status : 'pending',
        takenAt: matchingLog ? matchingLog.takenAt : null,
      };
    })
    .sort((a, b) => a.time.localeCompare(b.time));

  const scheduleUnreadableTitle = isTr
    ? 'İlaç programı görüntülenemiyor'
    : 'Medicine schedule unavailable';
  const historyUnreadableTitle = isTr
    ? 'Doz kayıtları görüntülenemiyor'
    : 'Dose records unavailable';
  const unreadableHint = isTr
    ? 'Hasta izni kapatmış ya da internet bağlantınız kopmuş olabilir.'
    : 'The patient may have turned off this permission, or you may be offline.';
  // Okunamayan veri "0 doz" / "%100" gibi gösterilmez; bakıcı bilinmediğini görmeli.
  const adherenceNote = !scheduleData.scheduleReadable
    ? `${scheduleUnreadableTitle}. ${unreadableHint}`
    : !scheduleData.historyReadable
      ? `${historyUnreadableTitle}, ${
          isTr
            ? 'dozların alınıp alınmadığı bilinmiyor'
            : 'so it is unknown whether doses were taken'
        }. ${unreadableHint}`
      : `${scheduleData.todayCompletedCount} / ${scheduleData.todayTotalCount} ${
          isTr ? 'doz tamamlandı.' : 'doses completed.'
        }`;

  const renderUnreadable = (title: string) => (
    <View style={styles.emptyDoseBox}>
      <Ionicons name="cloud-offline-outline" size={40} color={menu.icon} />
      <Text style={[styles.emptyDoseTitle, { color: menu.secondaryText }]}>{title}</Text>
    </View>
  );

  const tabItems: SegmentTabItem<DetailTab>[] = [
    { key: 'today', label: isTr ? 'Bugünkü dozlar' : "Today's doses" },
    { key: 'history', label: isTr ? 'İlaç geçmişi' : 'History' },
    { key: 'medicines', label: isTr ? 'Tüm ilaçlar' : 'Medicines' },
  ];

  const nudgePresets = selectedDoseForNudge
    ? [
        isTr
          ? `Lütfen ${selectedDoseForNudge.medicineName} (${selectedDoseForNudge.time}) ilacınızı almayı unutmayın!`
          : `Please remember to take your ${selectedDoseForNudge.medicineName} (${selectedDoseForNudge.time}) dose!`,
        isTr
          ? `İlacınızı aldınız mı? Lütfen uygulamanızdan işaretleyin.`
          : `Have you taken your medication? Please mark it in your app.`,
        isTr
          ? `Sağlığınız bizim için çok önemli, lütfen ilacınızı ihmal etmeyin.`
          : `Your health is very important, please do not skip your medicine.`,
      ]
    : [];

  return (
    <>
      <ModalSheet
        visible={visible}
        title={patientName}
        closeLabel={isTr ? 'Kapat' : 'Close'}
        onClose={onClose}
        scrollable
      >
        {/* Kişi satırı: avatar, e-posta/telefon, canlı etiketi ve arama */}
        <View style={styles.contactBlock}>
          <View style={[styles.avatar, { backgroundColor: `${colors.primary}20` }]}>
            <Text
              {...AVATAR_INITIALS_TEXT_PROPS}
              style={[styles.avatarText, { color: primaryTintInk(colors) }]}
            >
              {getInitials(patientName)}
            </Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={[styles.patientEmail, { color: menu.secondaryText }]}>
              {patient.email || (isTr ? 'Takipte' : 'Monitoring')}
            </Text>
            <View style={styles.contactRow}>
              <View style={[styles.tag, { backgroundColor: menu.tray }]}>
                <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.tagText, { color: menu.label }]}>
                  {isTr ? 'Canlı' : 'Live'}
                </Text>
              </View>
              {phoneNumber ? (
                <View style={[styles.tag, { backgroundColor: menu.tray }]}>
                  <Ionicons name="call-outline" size={14} color={menu.icon} />
                  <Text style={[styles.tagText, { color: menu.label }]}>
                    {formatPhoneNumber(phoneNumber)}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
          <HeaderIconButton
            icon="call-outline"
            onPress={handleCallPatient}
            accessibilityLabel="Hastayı ara"
          />
        </View>

        {/* Görünümler */}
        <SegmentTabs
          items={tabItems}
          value={activeTab}
          onChange={tab => {
            haptics.trigger('selection');
            setActiveTab(tab);
          }}
          style={styles.tabs}
        />

        {/* İçerik Alanı */}
        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: menu.secondaryText }]}>
              {isTr ? 'Hasta ilaç programı getiriliyor...' : 'Loading patient schedule...'}
            </Text>
          </View>
        ) : (
          <View style={styles.tabBody}>
            {/* GÖRÜNÜM 1: BUGÜNKÜ DOZLAR */}
            {activeTab === 'today' && (
              <View>
                {/* Uyum İlerleme Kartı */}
                <View
                  style={[
                    styles.adherenceCard,
                    { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
                  ]}
                >
                  <View style={styles.adherenceHeader}>
                    <Text style={[styles.adherenceTitle, { color: menu.label }]}>
                      {isTr ? 'Bugünkü ilaç uyumu' : "Today's adherence"}
                    </Text>
                    <Text style={[styles.adherencePercent, { color: colors.primaryText }]}>
                      {scheduleData.todayPercent === null ? '—' : `%${scheduleData.todayPercent}`}
                    </Text>
                  </View>

                  {/* İlerleme Çubuğu */}
                  <View style={[styles.progressBarTrack, { backgroundColor: menu.tray }]}>
                    <View
                      style={[
                        styles.progressBarFill,
                        {
                          width: `${scheduleData.todayPercent ?? 0}%`,
                          backgroundColor: colors.primary,
                        },
                      ]}
                    />
                  </View>

                  <Text style={[styles.adherenceSubtitle, { color: menu.secondaryText }]}>
                    {adherenceNote}
                  </Text>
                </View>

                {/* Doz Listesi */}
                <Text
                  style={[styles.sectionHeading, { color: menu.label }]}
                  accessibilityRole="header"
                >
                  {isTr ? 'Günün ilaç saatleri' : 'Scheduled doses today'}
                </Text>
                {showPatientZoneNote && (
                  <Text style={[styles.zoneNote, { color: menu.secondaryText }]}>
                    {isTr
                      ? `Gün ve saatler hastanın saat dilimine göredir (${patientTimeZone}).`
                      : `Day and times follow the patient's time zone (${patientTimeZone}).`}
                  </Text>
                )}

                {!scheduleData.scheduleReadable ? (
                  renderUnreadable(scheduleUnreadableTitle)
                ) : todayDoses.length === 0 ? (
                  <View style={styles.emptyDoseBox}>
                    <Ionicons name="checkmark-done-circle" size={48} color={colors.successText} />
                    <Text style={[styles.emptyDoseTitle, { color: menu.label }]}>
                      {isTr ? 'Bugün için planlanmış ilaç yok' : 'No scheduled doses today'}
                    </Text>
                  </View>
                ) : (
                  todayDoses.map((dose, idx) => {
                    const isTaken = dose.status === 'taken';
                    const isSkipped = dose.status === 'skipped';
                    const statusInk = isTaken
                      ? colors.successText
                      : isSkipped
                        ? colors.error
                        : colors.warningText;

                    return (
                      <View
                        key={`${dose.reminderTimeId}-${idx}`}
                        style={[
                          styles.doseCard,
                          { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
                        ]}
                      >
                        <View style={[styles.medAvatar, { backgroundColor: `${dose.color}20` }]}>
                          <Ionicons name="medical" size={20} color={dose.color} />
                        </View>

                        <View style={styles.doseInfo}>
                          <View style={styles.doseNameRow}>
                            <Text
                              style={[styles.doseMedName, { color: menu.label }]}
                              numberOfLines={1}
                            >
                              {dose.medicineName}
                            </Text>
                            <Text style={[styles.doseTimeText, { color: menu.label }]}>
                              {dose.time}
                            </Text>
                          </View>

                          {dose.dosage ? (
                            <Text style={[styles.doseDosageText, { color: menu.secondaryText }]}>
                              {dose.dosage} {dose.instructions ? `• ${dose.instructions}` : ''}
                            </Text>
                          ) : null}

                          {/* Durum Rozeti ve Aksiyon Butonları */}
                          <View style={styles.statusRow}>
                            <View style={[styles.tag, { backgroundColor: menu.tray }]}>
                              <Ionicons
                                name={
                                  isTaken
                                    ? 'checkmark-circle'
                                    : isSkipped
                                      ? 'close-circle'
                                      : scheduleData.historyReadable
                                        ? 'time-outline'
                                        : 'help-circle-outline'
                                }
                                size={16}
                                color={statusInk}
                              />
                              <Text style={[styles.tagText, { color: menu.label }]}>
                                {isTaken
                                  ? isTr
                                    ? 'Alındı'
                                    : 'Taken'
                                  : isSkipped
                                    ? isTr
                                      ? 'Atlandı'
                                      : 'Skipped'
                                    : scheduleData.historyReadable
                                      ? isTr
                                        ? 'Bekliyor'
                                        : 'Pending'
                                      : isTr
                                        ? 'Bilinmiyor'
                                        : 'Unknown'}
                              </Text>
                            </View>

                            {/* Alınmadıysa (Bekliyor / Atlandı) Bakıcı Aksiyonları */}
                            {!isTaken && (
                              <View style={styles.actionsRightRow}>
                                <ClinicalButton
                                  title={isTr ? 'Hatırlat' : 'Remind'}
                                  accessibilityLabel={`${dose.medicineName} ${dose.time}, ${isTr ? 'hatırlat' : 'remind'}`}
                                  variant="secondary"
                                  size="sm"
                                  icon="notifications-outline"
                                  onPress={() => handleOpenNudgeModal(dose)}
                                />
                                <ClinicalButton
                                  title={isTr ? 'Aldı' : 'Taken'}
                                  accessibilityLabel={`${dose.medicineName} ${dose.time}, ${isTr ? 'aldı olarak işaretle' : 'mark as taken'}`}
                                  variant="secondary"
                                  size="sm"
                                  icon="checkmark"
                                  onPress={() => handleMarkAsTaken(dose)}
                                />
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {/* GÖRÜNÜM 2: İLAÇ GEÇMİŞİ */}
            {activeTab === 'history' && (
              <View>
                <Text
                  style={[styles.sectionHeading, { color: menu.label }]}
                  accessibilityRole="header"
                >
                  {isTr ? 'Son ilaç hareketleri' : 'Recent medicine logs'}
                </Text>

                {!scheduleData.historyReadable ? (
                  renderUnreadable(historyUnreadableTitle)
                ) : scheduleData.logs.length === 0 ? (
                  <View style={styles.emptyDoseBox}>
                    <Ionicons name="document-text-outline" size={40} color={menu.icon} />
                    <Text style={[styles.emptyDoseTitle, { color: menu.secondaryText }]}>
                      {isTr ? 'Henüz ilaç kaydı bulunmuyor' : 'No logs recorded yet'}
                    </Text>
                  </View>
                ) : (
                  scheduleData.logs.map((logItem, idx) => {
                    const isTaken = logItem.status === 'taken';
                    const dateDisplay = logItem.takenAt || logItem.scheduledTime || '';
                    const dateObj = dateDisplay ? new Date(dateDisplay) : new Date();
                    // Banner "saatler hastanın saat dilimine göre" dediği için geçmiş satırları da
                    // hastanın dilimiyle biçimlenir (alan yoksa cihaz dilimi; eski davranış).
                    const tzOption = patientTimeZone ? { timeZone: patientTimeZone } : {};
                    const timeStr = dateObj.toLocaleTimeString('tr-TR', {
                      hour: '2-digit',
                      minute: '2-digit',
                      ...tzOption,
                    });
                    const dateStr = dateObj.toLocaleDateString('tr-TR', {
                      day: 'numeric',
                      month: 'short',
                      ...tzOption,
                    });

                    return (
                      <View
                        key={logItem.id || idx}
                        style={[
                          styles.historyRow,
                          { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
                        ]}
                      >
                        <View style={styles.historyIcon}>
                          <Ionicons
                            name={isTaken ? 'checkmark-circle' : 'close-circle'}
                            size={MENU.icon.row}
                            color={isTaken ? colors.successText : colors.error}
                          />
                        </View>

                        <View style={styles.historyInfo}>
                          <Text style={[styles.historyMedName, { color: menu.label }]}>
                            {logItem.medicineName || 'İlaç'}
                          </Text>
                          <Text style={[styles.historySubText, { color: menu.secondaryText }]}>
                            {dateStr} • Saat {timeStr}
                          </Text>
                        </View>

                        <Text
                          style={[
                            styles.historyBadgeText,
                            { color: isTaken ? colors.successText : colors.error },
                          ]}
                        >
                          {isTaken ? (isTr ? 'Alındı' : 'Taken') : isTr ? 'Atlandı' : 'Skipped'}
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {/* GÖRÜNÜM 3: TÜM REÇETELİ İLAÇLAR */}
            {activeTab === 'medicines' && (
              <View>
                <Text
                  style={[styles.sectionHeading, { color: menu.label }]}
                  accessibilityRole="header"
                >
                  {isTr ? 'Kayıtlı ilaç listesi' : 'Active prescriptions'}
                </Text>

                {!scheduleData.scheduleReadable ? (
                  renderUnreadable(scheduleUnreadableTitle)
                ) : scheduleData.medicines.length === 0 ? (
                  <View style={styles.emptyDoseBox}>
                    <Ionicons name="medkit-outline" size={40} color={menu.icon} />
                    <Text style={[styles.emptyDoseTitle, { color: menu.secondaryText }]}>
                      {isTr ? 'Kayıtlı ilaç bulunamadı' : 'No medicines found'}
                    </Text>
                  </View>
                ) : (
                  scheduleData.medicines.map((med, idx) => (
                    <View
                      key={med.id || idx}
                      style={[
                        styles.medListCard,
                        { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
                      ]}
                    >
                      <View
                        style={[
                          styles.medAvatar,
                          { backgroundColor: `${med.color || '#0D9488'}20` },
                        ]}
                      >
                        <Ionicons name="medical" size={20} color={med.color || '#0D9488'} />
                      </View>

                      <View style={styles.doseInfo}>
                        <Text style={[styles.doseMedName, { color: menu.label }]}>{med.name}</Text>
                        <Text style={[styles.doseDosageText, { color: menu.secondaryText }]}>
                          {med.dosage || ''} {med.instructions ? `• ${med.instructions}` : ''}
                        </Text>
                        {med.stock !== undefined && (
                          <Text style={[styles.stockText, { color: menu.label }]}>
                            {isTr ? `Kalan stok: ${med.stock} adet` : `Stock: ${med.stock}`}
                          </Text>
                        )}
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}
          </View>
        )}
      </ModalSheet>

      {/* Canlı hatırlatma (nudge) gönderme penceresi. Dış sayfanın kardeşi: üstte açılır. */}
      {selectedDoseForNudge && (
        <ModalSheet
          visible={nudgeModalVisible}
          title={isTr ? 'Canlı hatırlatma gönder' : 'Send live reminder'}
          closeLabel={isTr ? 'Kapat' : 'Close'}
          onClose={() => setNudgeModalVisible(false)}
          scrollable
          actions={
            <ClinicalButton
              title={isTr ? 'Hastanın ekranına gönder' : 'Send to patient'}
              icon="paper-plane"
              onPress={handleSendNudge}
              loading={isSendingNudge}
              fullWidth
            />
          }
        >
          <Text style={[styles.nudgeSubTitle, { color: menu.secondaryText }]}>
            {patientName} ({selectedDoseForNudge.medicineName} • {selectedDoseForNudge.time})
          </Text>

          {/* Hazır Mesaj Şablonları */}
          <Text
            style={[styles.nudgeSectionLabel, { color: menu.label }]}
            accessibilityRole="header"
          >
            {isTr ? 'Mesaj şablonu seçin' : 'Choose message template'}
          </Text>

          <View accessibilityRole="radiogroup">
            {nudgePresets.map((msg, pIdx) => (
              <OptionRow
                key={pIdx}
                label={msg}
                selected={selectedPresetIndex === pIdx && !customNudgeMessage}
                onPress={() => {
                  haptics.trigger('selection');
                  setSelectedPresetIndex(pIdx);
                  setCustomNudgeMessage('');
                }}
              />
            ))}
          </View>

          {/* Özel Mesaj Girişi */}
          <Text
            style={[styles.nudgeSectionLabel, styles.nudgeCustomLabel, { color: menu.label }]}
            accessibilityRole="header"
          >
            {isTr ? 'Veya özel mesaj yazın' : 'Or write a custom message'}
          </Text>
          <TextInput
            style={[
              styles.customInput,
              {
                backgroundColor: colors.inputBackground,
                borderColor: menu.outline,
                color: colors.text,
              },
            ]}
            placeholder={isTr ? 'Örn: Canım ilacını içtin mi?' : 'e.g. Did you take your pills?'}
            placeholderTextColor={colors.textSecondary}
            value={customNudgeMessage}
            onChangeText={setCustomNudgeMessage}
            maxLength={120}
            accessibilityLabel={isTr ? 'Özel mesaj' : 'Custom message'}
          />
        </ModalSheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  contactBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 17,
    fontWeight: '700',
  },
  headerInfo: {
    flex: 1,
  },
  patientEmail: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  // Salt bilgi etiketi (canlı, telefon, doz durumu): tek ton, yuvarlak = durum.
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: MENU.radius.round,
  },
  tagText: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tabs: {
    marginBottom: 16,
  },
  tabBody: {
    paddingBottom: 8,
  },
  loadingBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '500',
  },
  adherenceCard: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    padding: 16,
    marginBottom: 18,
  },
  adherenceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  adherenceTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  adherencePercent: {
    fontSize: 18,
    fontWeight: '800',
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  adherenceSubtitle: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '500',
  },
  sectionHeading: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginBottom: 12,
  },
  zoneNote: {
    fontSize: MIN_FONT_SIZE,
    marginTop: -6,
    marginBottom: 12,
  },
  emptyDoseBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyDoseTitle: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  doseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    overflow: 'hidden',
  },
  medAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  doseInfo: {
    flex: 1,
  },
  doseNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  doseMedName: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  doseTimeText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    marginLeft: 8,
  },
  doseDosageText: {
    fontSize: MIN_FONT_SIZE,
    marginBottom: 6,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  actionsRightRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    marginBottom: 8,
  },
  historyIcon: {
    marginRight: 12,
  },
  historyInfo: {
    flex: 1,
  },
  historyMedName: {
    fontSize: 16,
    fontWeight: '700',
  },
  historySubText: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  historyBadgeText: {
    marginLeft: 8,
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  medListCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    marginBottom: 8,
  },
  stockText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    marginTop: 3,
  },

  // Hatırlatma (nudge) sayfası
  nudgeSubTitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: 12,
  },
  nudgeSectionLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    marginBottom: 8,
  },
  nudgeCustomLabel: {
    marginTop: 12,
  },
  customInput: {
    borderWidth: 1,
    borderRadius: MENU.radius.action,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
    fontSize: 16,
  },
});
