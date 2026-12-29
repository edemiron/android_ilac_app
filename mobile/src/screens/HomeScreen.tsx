/**
 * Bugün ekranı ("Kutu"): gün, dört gözlü bir ilaç kutusudur.
 *
 * Üstte kutu ve tek karar (sıradaki doz), altta uyarılar, hafta ve günün listesi durur. Veri ve
 * kayıt `useHomeController` içindedir. Kolay Mod ayrı bir ekran değildir: aynı ekran büyür,
 * hafta şeridi kalkar, erteleme tek dokunuş olur.
 */
import { useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClinicalButton } from '../components/common/ClinicalButton';
import { EmergencySosModal } from '../components/common/EmergencySosModal';
import { useTheme } from '../contexts/ThemeContext';
import { useHaptics } from '../hooks/useHaptics';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { MENU } from '../theme/menu';
import { usePillboxColors } from '../theme/pillbox';
import { layout } from '../theme/tokens';
import type { RootStackParamList } from '../types';
import { AlarmHealthBanner } from './HomeScreen/components/AlarmHealthBanner';
import { BoxHeader } from './HomeScreen/components/BoxHeader';
import { DayList } from './HomeScreen/components/DayList';
import { DoseHero } from './HomeScreen/components/DoseHero';
import { DoseSheets, type SheetKind } from './HomeScreen/components/DoseSheets';
import { ExpiryWarning } from './HomeScreen/components/ExpiryWarning';
import { LowStockGroup } from './HomeScreen/components/LowStockGroup';
import { NoticeStrip } from './HomeScreen/components/NoticeStrip';
import { PillBox } from './HomeScreen/components/PillBox';
import { UndoStrip } from './HomeScreen/components/UndoStrip';
import { WeeklyCalendarStrip } from './HomeScreen/components/WeeklyCalendarStrip';
import { isEarlyTake, type DayDose } from './HomeScreen/dayBox';
import { useCaregiverPhone } from './HomeScreen/hooks/useCaregiverPhone';
import { useForegroundSync } from './HomeScreen/hooks/useForegroundSync';
import { useHomeController } from './HomeScreen/hooks/useHomeController';
import { useSpokenDoses } from './HomeScreen/hooks/useSpokenDoses';
import { useUndoWindow } from './HomeScreen/hooks/useUndoWindow';
import { SENIOR_SNOOZE_MINUTES } from './HomeScreen/types';

const TABLET_MAX_WIDTH = 960;

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { isTablet } = useResponsiveLayout();
  const { colors } = useTheme();
  const box = usePillboxColors();
  const haptics = useHaptics();
  const home = useHomeController();
  const { copy, senior, user, now } = home;
  const speech = useSpokenDoses(home.language, isFocused);
  const caregiverPhone = useCaregiverPhone(user?.uid);
  useForegroundSync();
  const undoStrip = useUndoWindow(isFocused, copy);

  const [sosVisible, setSosVisible] = useState(false);
  // Pencere dozun kendisini değil kimliğini tutar: açıkken alarmdan alınan doz güncel görünür.
  const [sheet, setSheet] = useState<{ open: SheetKind | null; ids: string[] }>({
    open: null,
    ids: [],
  });
  const openSheet = (open: SheetKind, doses: DayDose[]) =>
    setSheet({ open, ids: doses.map(dose => dose.id) });
  const sheetDoses = home.listed.filter(dose => sheet.ids.includes(dose.id));

  const requestTake = (doses: DayDose[]) => {
    if (doses.some(dose => isEarlyTake(dose, now))) openSheet('early', doses);
    else home.takeDoses(doses);
  };
  const requestSnooze = (doses: DayDose[]) => {
    if (senior) home.snoozeDoses(doses, SENIOR_SNOOZE_MINUTES);
    else openSheet('snooze', doses);
  };

  const [firstMissed] = home.missed;
  const missedInHero =
    home.hero.kind === 'doses' && home.hero.doses.some(dose => dose.state === 'missed');
  const width = { maxWidth: isTablet ? TABLET_MAX_WIDTH : layout.readableContentMaxWidth };

  const dayList = (
    <DayList
      doses={home.listed}
      countedDoses={home.doses}
      date={home.date}
      copy={copy}
      senior={senior}
      onDosePress={dose => openSheet('options', [dose])}
    />
  );
  const weekStrip = !senior && (
    <View style={[styles.week, { backgroundColor: colors.card, borderColor: colors.tabBarBorder }]}>
      <WeeklyCalendarStrip
        selectedDate={home.date}
        onSelectDate={home.selectDate}
        summaries={home.weekSummary}
      />
    </View>
  );
  const lowStock = (
    <LowStockGroup
      medicines={home.lowStock}
      copy={copy}
      senior={senior}
      onPharmaciesPress={() => navigation.navigate('DutyPharmacy')}
    />
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {isFocused && <StatusBar barStyle="light-content" />}
      {/* Kaydırınca saat ve pil simgeleri kutunun rengi üstünde kalır. */}
      <View style={{ height: insets.top, backgroundColor: box.base }} />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.hero, { backgroundColor: box.base }]}>
          <View style={[styles.column, width]}>
            <BoxHeader
              title={copy.date(home.date)}
              greeting={copy.greeting(now, home.firstName)}
              copy={copy}
              senior={senior}
              onNotificationsPress={() => navigation.navigate('NotificationCenter')}
              onSosPress={() => {
                haptics.trigger('heavy');
                setSosVisible(true);
              }}
            />
            <View style={isTablet && styles.tabletRow}>
              <View style={isTablet && styles.tabletCell}>
                {/* `key`: gün değişince kapaklar oynamadan yeni güne geçer. */}
                <PillBox
                  key={home.date.getTime()}
                  slots={home.slots}
                  focusedSlot={home.focusedSlot}
                  copy={copy}
                  senior={senior}
                  onSlotPress={home.toggleSlot}
                />
              </View>
              <View style={isTablet && styles.tabletCell}>
                <DoseHero
                  hero={home.hero}
                  date={home.date}
                  now={now}
                  isToday={home.isToday}
                  isFuture={home.isFuture}
                  doses={home.doses}
                  tomorrow={home.tomorrow}
                  hasMedicines={home.medicines.length > 0}
                  snoozesLeft={home.getSnoozesLeft}
                  copy={copy}
                  senior={senior}
                  speaking={speech.speaking}
                  onListen={doses => speech.toggle(copy.spoken(doses, home.date, now))}
                  onTake={requestTake}
                  onSnooze={requestSnooze}
                  onSkip={doses => openSheet('skip', doses)}
                  onLateGuide={doses => openSheet('late', doses)}
                  onDosePress={dose => openSheet('options', [dose])}
                  onCloseSlot={home.closeSlot}
                  onBackToToday={() => home.selectDate(now)}
                  onAddMedicine={() => navigation.navigate('AddMedicine', {})}
                />
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.column, styles.body, styles.page, width]}>
          <AlarmHealthBanner language={home.language} senior={senior} />
          {firstMissed && !missedInHero && (
            <NoticeStrip
              tone="danger"
              title={copy.missedStrip(home.missed)}
              actionLabel={copy.showMissed}
              onAction={() => home.toggleSlot(firstMissed.slot)}
              senior={senior}
            />
          )}
          {isTablet ? (
            <View style={styles.tabletRow}>
              <View style={[styles.tabletCell, styles.body]}>{dayList}</View>
              <View style={[styles.tabletCell, styles.body]}>
                {weekStrip}
                {lowStock}
              </View>
            </View>
          ) : (
            <>
              {weekStrip}
              {dayList}
              {lowStock}
            </>
          )}
          {senior && (
            <ClinicalButton
              title={copy.standardMode}
              variant="secondary"
              size="lg"
              onPress={home.leaveSeniorMode}
            />
          )}
        </View>
      </ScrollView>
      {undoStrip && (
        <UndoStrip
          text={undoStrip.text}
          actionLabel={copy.undo}
          onAction={undoStrip.undo}
          senior={senior}
        />
      )}

      <DoseSheets
        open={sheet.open}
        doses={sheetDoses}
        date={home.date}
        now={now}
        readOnly={home.isFuture}
        copy={copy}
        language={home.language}
        snoozesLeft={home.getSnoozesLeft}
        onOpen={open => setSheet(current => ({ ...current, open }))}
        onClose={kind =>
          setSheet(current => (current.open === kind ? { ...current, open: null } : current))
        }
        onRequestTake={requestTake}
        onTake={home.takeDoses}
        onSnooze={home.snoozeDoses}
        onSkip={home.skipDoses}
        onLeafletPress={({ reminder: { medicine } }) =>
          navigation.navigate('MedicineProspectus', {
            medicineId: medicine.id,
            medicineName: medicine.name,
            dosage: medicine.dosage,
          })
        }
        onEditPress={({ reminder }) =>
          navigation.navigate('AddMedicine', { medicineId: reminder.medicine.id })
        }
      />
      <ExpiryWarning medicines={home.medicines} copy={copy} senior={senior} />
      <EmergencySosModal
        visible={sosVisible}
        onClose={() => setSosVisible(false)}
        userId={user?.uid}
        userName={user?.displayName || home.firstName || 'Hasta'}
        caregiverPhone={caregiverPhone}
        onNavigateToPharmacy={() => navigation.navigate('DutyPharmacy')}
        colors={colors}
        language={home.language}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  hero: {
    paddingTop: 10,
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  column: {
    width: '100%',
    alignSelf: 'center',
  },
  body: {
    gap: 12,
  },
  page: {
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  week: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
  },
  tabletRow: {
    flexDirection: 'row',
    gap: 24,
  },
  tabletCell: {
    flex: 1,
  },
});
