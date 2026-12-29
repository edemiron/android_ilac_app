import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { format } from 'date-fns';
import { tr, enUS } from 'date-fns/locale';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { ClinicalBadge } from '../../../components/common/ClinicalBadge';
import { speakMedicineReminder, stopSpeaking } from '../../../utils/speech';
import { formatStockCount } from '../../../domain/doseStock';
import type { TodayReminder } from '../types';
import { spacing, radius, layout } from '../../../theme/tokens';
import { SENIOR_MIN_FONT_SIZE, SENIOR_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';
import { getInstructionText } from '../../../utils/timeCalculator';

interface SeniorHomeViewProps {
  displayName?: string;
  todayReminders: TodayReminder[];
  lowStockMedicines?: import('../../../types').Medicine[];
  onTakeMedicine: (reminderTimeId: string, medicineId: string) => Promise<void>;
  onSnoozeMedicine: (reminderTimeId: string, medicineId: string) => Promise<void>;
  onSkipMedicine: (reminderTimeId: string, medicineId: string, medicineName: string) => void;
  onToggleSeniorMode: () => void;
  onNavigateToPharmacy?: () => void;
  onSosPress?: () => void;
}

export function SeniorHomeView({
  displayName,
  todayReminders,
  lowStockMedicines,
  onTakeMedicine,
  onSnoozeMedicine,
  onSkipMedicine,
  onToggleSeniorMode,
  onNavigateToPharmacy,
  onSosPress,
}: SeniorHomeViewProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  // İkincil düğmeler (Sesli dinle / Ertele / Atla / Standart mod) çerçevelidir.
  const outlined = { borderColor: menu.outline };
  const { language } = useLanguage();
  const isTr = language === 'tr';
  // Büyük yazıda (>=1.3x) başlık metni ile düğmeler yan yana sığmaz: düğmeler metnin altına iner.
  const largeFont = useLargeFontScale();
  const [isSpeakingDose, setIsSpeakingDose] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const dateLocale = language === 'tr' ? tr : enUS;
  const todayFormatted = format(new Date(), 'd MMMM EEEE', { locale: dateLocale });

  // Bekleyen veya ilk alınacak ilacı bul
  const pendingReminders = todayReminders.filter(
    r => !r.log || r.log.status === 'pending' || r.log.status === 'missed'
  );
  const activeReminder = pendingReminders[0] || null;
  // "Planlı ilaç yok" ile "hepsi alındı" ayrı durumlar (P1-7).
  const noneScheduledToday = todayReminders.length === 0;
  const takenToday = todayReminders.filter(r => r.log?.status === 'taken').length;
  // Kutlama yalnız TÜM dozlar alındıysa; kısmen/hiç alınmadıysa tarafsız metin.
  const notAllTakenToday = !noneScheduledToday && takenToday < todayReminders.length;
  const noneTakenToday = notAllTakenToday && takenToday === 0;
  const otherReminders = todayReminders.filter(r =>
    activeReminder ? r.reminderTime.id !== activeReminder.reminderTime.id : true
  );

  // Sesli Oku Butonu
  const handleSpeakActiveDose = async () => {
    if (!activeReminder) return;
    try {
      if (isSpeakingDose) {
        await stopSpeaking();
        setIsSpeakingDose(false);
      } else {
        setIsSpeakingDose(true);
        await speakMedicineReminder(
          activeReminder.medicine.name,
          activeReminder.medicine.dosage,
          activeReminder.medicine.instructions,
          language as 'tr' | 'en'
        );
        setIsSpeakingDose(false);
      }
    } catch {
      setIsSpeakingDose(false);
    }
  };

  const handleTake = async (reminder: TodayReminder) => {
    ReactNativeHapticFeedback.trigger('notificationSuccess');
    setProcessingId(reminder.reminderTime.id);
    try {
      await onTakeMedicine(reminder.reminderTime.id, reminder.medicine.id);
    } finally {
      setProcessingId(null);
    }
  };

  const handleSnooze = async (reminder: TodayReminder) => {
    ReactNativeHapticFeedback.trigger('impactMedium');
    setProcessingId(reminder.reminderTime.id);
    try {
      await onSnoozeMedicine(reminder.reminderTime.id, reminder.medicine.id);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Üst Bar: Büyük Tarih, SOS ve Kolay Mod Rozeti */}
      <View style={[styles.topBar, largeFont && styles.topBarStacked]}>
        <View style={[styles.greetingContainer, largeFont && styles.greetingContainerStacked]}>
          <Text style={[styles.dateText, { color: colors.textSecondary }]}>{todayFormatted}</Text>
          <Text style={[styles.greetingText, { color: colors.text }]}>
            {language === 'tr' ? 'Merhaba' : 'Hello'}
            {displayName ? `, ${displayName}` : ''}
          </Text>
        </View>

        <View style={[styles.topBarActions, largeFont && styles.topBarActionsStacked]}>
          {onSosPress && (
            <TouchableOpacity
              onPress={onSosPress}
              style={[styles.topBarButton, outlined]}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={isTr ? 'Acil yardım, SOS' : 'Emergency help, SOS'}
              accessibilityHint={
                isTr
                  ? '112, yakınlara bildirim ve siren seçeneklerini açar'
                  : 'Opens 112, caregiver alert and siren options'
              }
            >
              <Ionicons name="alert-circle" size={22} color={menu.danger} />
              <Text style={[styles.topBarButtonText, styles.sosText, { color: menu.danger }]}>
                SOS
              </Text>
            </TouchableOpacity>
          )}

          {/* Standart moda geçiş */}
          <TouchableOpacity
            onPress={onToggleSeniorMode}
            style={[styles.topBarButton, outlined]}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={isTr ? 'Standart moda geç' : 'Switch to standard mode'}
          >
            <Text style={[styles.topBarButtonText, { color: menu.label }]}>
              {isTr ? 'Standart mod' : 'Standard mode'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Ana Odak İlaç Kartı (Aktif İlaç Varsa) */}
      {activeReminder ? (
        <View
          style={[
            styles.heroDoseCard,
            { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
          ]}
        >
          {/* Üst Kısım: Saat ve Sesli Dinle Butonu */}
          <View style={styles.cardHeaderRow}>
            <View style={[styles.timeBadge, { backgroundColor: colors.primary }]}>
              <Ionicons name="time-outline" size={20} color={colors.textOnPrimary} />
              <Text style={[styles.timeBadgeText, { color: colors.textOnPrimary }]}>
                {activeReminder.reminderTime.time}
              </Text>
            </View>

            {/* Konuşurken düğme "seçili" görünmez; yazısı ve ikonu "durdur"a döner. */}
            <TouchableOpacity
              onPress={handleSpeakActiveDose}
              style={[styles.voiceButton, outlined]}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={
                isSpeakingDose
                  ? isTr
                    ? 'Dinlemeyi durdur'
                    : 'Stop listening'
                  : isTr
                    ? 'İlaç bilgisini sesli dinle'
                    : 'Listen to medicine details'
              }
            >
              <Ionicons
                name={isSpeakingDose ? 'stop-circle-outline' : 'volume-medium-outline'}
                size={MENU.icon.row}
                color={menu.label}
              />
              <Text style={[styles.voiceButtonText, { color: menu.label }]}>
                {isSpeakingDose ? (isTr ? 'Durdur' : 'Stop') : isTr ? 'Sesli dinle' : 'Listen'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* İlaç Adı ve Dozajı (Ultra Büyük Yazı) */}
          <View style={styles.medicineInfoContainer}>
            <Text style={[styles.medicineNameText, { color: colors.text }]}>
              {activeReminder.medicine.name}
            </Text>
            <Text style={[styles.medicineDosageText, { color: colors.textSecondary }]}>
              {activeReminder.medicine.dosage}
              {/* Ham enum (`before_meal`) degil, cevrilmis metin gosterilir. */}
              {activeReminder.medicine.instructions
                ? ` • ${getInstructionText(activeReminder.medicine.instructions, language)}`
                : ''}
            </Text>
          </View>

          {/* Devasa Aksiyon Butonları (64px Yükseklik) */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              onPress={() => handleTake(activeReminder)}
              disabled={processingId === activeReminder.reminderTime.id}
              style={[styles.giantTakeButton, { backgroundColor: colors.primary }]}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={language === 'tr' ? 'İlacı aldım' : 'I took it'}
              accessibilityState={{
                busy: processingId === activeReminder.reminderTime.id,
                disabled: processingId === activeReminder.reminderTime.id,
              }}
            >
              {processingId === activeReminder.reminderTime.id ? (
                <ActivityIndicator color={colors.textOnPrimary} size="small" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={28} color={colors.textOnPrimary} />
                  <Text style={[styles.giantTakeButtonText, { color: colors.textOnPrimary }]}>
                    {isTr ? 'İlacı aldım' : 'I took it'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.secondaryActionsRow}>
              <TouchableOpacity
                onPress={() => handleSnooze(activeReminder)}
                style={[styles.secondaryActionButton, outlined]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={isTr ? '15 dakika ertele' : 'Snooze 15 minutes'}
              >
                <Ionicons name="alarm-outline" size={MENU.icon.row} color={menu.label} />
                <Text style={[styles.secondaryActionText, { color: menu.label }]}>
                  {isTr ? '15 dk ertele' : 'Snooze 15 min'}
                </Text>
              </TouchableOpacity>

              {/* Kırmızı yazı: atlama nedeni penceresini açar; dolgu yalnız oradaki son onayda. */}
              <TouchableOpacity
                onPress={() =>
                  onSkipMedicine(
                    activeReminder.reminderTime.id,
                    activeReminder.medicine.id,
                    activeReminder.medicine.name
                  )
                }
                style={[styles.secondaryActionButton, outlined]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={isTr ? 'Bu dozu atla' : 'Skip this dose'}
              >
                <Ionicons
                  name="play-skip-forward-outline"
                  size={MENU.icon.row}
                  color={menu.danger}
                />
                <Text style={[styles.secondaryActionText, { color: menu.danger }]}>
                  {isTr ? 'Atla' : 'Skip'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        /* 3. Tüm İlaçlar Alındıysa: Büyük Tebrik Kartı */
        <View style={[styles.allDoneCard, { backgroundColor: colors.successContainer }]}>
          <Ionicons
            name={noneScheduledToday ? 'calendar-outline' : 'checkmark-done-circle'}
            size={56}
            color={colors.onSuccessContainer}
          />
          <Text style={[styles.allDoneTitle, { color: colors.onSuccessContainer }]}>
            {noneScheduledToday
              ? language === 'tr'
                ? 'Bugün planlı ilacınız yok'
                : 'No medicines scheduled today'
              : notAllTakenToday
                ? language === 'tr'
                  ? 'Bekleyen ilaç kalmadı'
                  : 'No pending medicines left'
                : language === 'tr'
                  ? 'Tebrikler! Bekleyen ilacınız yok'
                  : 'All done for now!'}
          </Text>
          <Text style={[styles.allDoneSubtitle, { color: colors.onSuccessContainer }]}>
            {noneScheduledToday
              ? language === 'tr'
                ? 'İlaç eklediğinizde hatırlatmalarınız burada görünür.'
                : 'Your reminders will appear here once you add a medicine.'
              : notAllTakenToday
                ? noneTakenToday
                  ? language === 'tr'
                    ? 'Bugünkü ilaçlardan hiçbiri alınmış olarak işaretlenmedi.'
                    : 'None of today’s medicines were marked as taken.'
                  : language === 'tr'
                    ? `${todayReminders.length} ilaçtan ${takenToday} tanesi alındı; kalanlar atlandı.`
                    : `${takenToday} of ${todayReminders.length} medicines taken; the rest were skipped.`
                : language === 'tr'
                  ? 'Bugünün tüm planlı ilaçlarını başarıyla aldınız.'
                  : "You've taken all your scheduled medications."}
          </Text>
        </View>
      )}

      {/* 3.5. Stok Uyarısı ve Nöbetçi Eczane Kartı */}
      {lowStockMedicines && lowStockMedicines.length > 0 && (
        <View style={[styles.stockAlertCard, { backgroundColor: colors.warningContainer }]}>
          <View style={styles.stockAlertHeader}>
            <Ionicons name="warning-outline" size={24} color={colors.onWarningContainer} />
            <Text style={[styles.stockAlertTitle, { color: colors.onWarningContainer }]}>
              {isTr ? 'İlaç stoğunuz azaldı' : 'Medication running low'}
            </Text>
          </View>

          <Text style={[styles.stockAlertSubtitle, { color: colors.onWarningContainer }]}>
            {lowStockMedicines
              .map(
                m =>
                  `${m.name} (${formatStockCount(m.stockCount ?? 0, isTr ? 'tr' : 'en')} ${m.stockUnit || 'adet'})`
              )
              .join(', ')}
          </Text>

          {onNavigateToPharmacy && (
            <TouchableOpacity
              onPress={onNavigateToPharmacy}
              style={[styles.pharmacyButton, { borderColor: colors.onWarningContainer }]}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Ionicons
                name="medkit-outline"
                size={MENU.icon.row}
                color={colors.onWarningContainer}
              />
              <Text style={[styles.pharmacyButtonText, { color: colors.onWarningContainer }]}>
                {isTr ? 'Nöbetçi eczaneleri bul' : 'Find on-duty pharmacies'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* 4. Günün Diğer İlaçları Listesi */}
      {otherReminders.length > 0 && (
        <View style={styles.otherSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]} accessibilityRole="header">
            {isTr ? 'Günün diğer ilaçları' : "Today's other medicines"}
          </Text>

          {otherReminders.map(item => {
            const status = item.log?.status ?? 'pending';
            return (
              <View
                key={item.reminderTime.id}
                style={[
                  styles.otherMedicineCard,
                  { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
                ]}
              >
                <View style={styles.otherCardLeft}>
                  <Text style={[styles.otherTimeText, { color: colors.primaryText }]}>
                    {item.reminderTime.time}
                  </Text>
                  <View style={styles.otherInfo}>
                    <Text style={[styles.otherNameText, { color: colors.text }]}>
                      {item.medicine.name}
                    </Text>
                    <Text style={[styles.otherDosageText, { color: colors.textSecondary }]}>
                      {item.medicine.dosage}
                    </Text>
                  </View>
                </View>

                <ClinicalBadge
                  label={
                    status === 'taken'
                      ? language === 'tr'
                        ? 'Alındı'
                        : 'Taken'
                      : status === 'skipped'
                        ? language === 'tr'
                          ? 'Atlandı'
                          : 'Skipped'
                        : language === 'tr'
                          ? 'Bekliyor'
                          : 'Pending'
                  }
                  variant={
                    status === 'taken' ? 'taken' : status === 'skipped' ? 'skipped' : 'neutral'
                  }
                />
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl * 2,
    // Kolay Mod'un dev düğmeleri tablette/geniş pencerede yayılmasın: okunur genişlikte ortalı.
    width: '100%',
    maxWidth: layout.readableContentMaxWidth,
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.xl,
    paddingTop: spacing.sm,
  },
  // Büyük yazıda: metin tam genişlikte, düğmeler altında (sığmazsa kendi içinde sarar).
  topBarStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    gap: spacing.md,
  },
  greetingContainer: {
    flex: 1,
    // Düğmelerin yatay alanı yemesi metni 1-3 harflik satırlara bölmesin.
    minWidth: 0,
  },
  greetingContainerStacked: {
    flex: 0,
    alignSelf: 'stretch',
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 8,
  },
  topBarActionsStacked: {
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '500',
    textTransform: 'capitalize',
    marginBottom: 4,
  },
  greetingText: {
    fontSize: 24,
    fontWeight: '700',
  },
  // Köşeli = eylem. Kolay Mod'da üst bar düğmeleri en az 56dp (SENIOR_TOUCH_TARGET).
  topBarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    gap: 6,
    minHeight: SENIOR_TOUCH_TARGET,
  },
  topBarButtonText: {
    fontSize: SENIOR_MIN_FONT_SIZE,
    fontWeight: '600',
  },
  sosText: {
    fontWeight: '800',
  },
  heroDoseCard: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    gap: 6,
  },
  timeBadgeText: {
    fontSize: 20,
    fontWeight: '700',
  },
  voiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: SENIOR_TOUCH_TARGET,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    gap: 6,
  },
  voiceButtonText: {
    fontSize: SENIOR_MIN_FONT_SIZE,
    fontWeight: '600',
  },
  medicineInfoContainer: {
    marginBottom: spacing.xl,
  },
  medicineNameText: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 6,
  },
  medicineDosageText: {
    fontSize: 18,
    fontWeight: '500',
  },
  actionsContainer: {
    gap: spacing.md,
  },
  giantTakeButton: {
    // Sabit height yerine minHeight: büyük yazıda metin sarılınca düğme büyür, kırpılmaz.
    minHeight: 64,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: MENU.radius.action,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  giantTakeButtonText: {
    fontSize: 20,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  secondaryActionButton: {
    flex: 1,
    minHeight: SENIOR_TOUCH_TARGET,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryActionText: {
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'center',
  },
  allDoneCard: {
    borderRadius: MENU.radius.group,
    padding: spacing.xxl,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  allDoneTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: spacing.md,
    textAlign: 'center',
  },
  allDoneSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 6,
    textAlign: 'center',
  },
  otherSection: {
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  otherMedicineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: MENU.radius.tile,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  otherCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  otherTimeText: {
    fontSize: 18,
    fontWeight: '700',
  },
  otherInfo: {
    flex: 1,
  },
  otherNameText: {
    fontSize: 17,
    fontWeight: '600',
  },
  otherDosageText: {
    fontSize: 14,
    marginTop: 2,
  },
  stockAlertCard: {
    borderRadius: MENU.radius.group,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  stockAlertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 6,
  },
  stockAlertTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  stockAlertSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  pharmacyButton: {
    minHeight: SENIOR_TOUCH_TARGET,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pharmacyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },
});
