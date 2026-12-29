import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { PillGlyph } from '../../../components/common/PillGlyph';
import { MIN_TOUCH_TARGET, SENIOR_TOUCH_TARGET } from '../../../theme/a11y';
import { MENU } from '../../../theme/menu';
import { usePillboxColors } from '../../../theme/pillbox';
import type { Medicine } from '../../../types';
import type { HomeCopy } from '../copy';
import { canSnoozeDose, isEarlyTake, type DayDose, type HeroView } from '../dayBox';
import { pillboxType } from '../../../theme/pillboxType';
import { SENIOR_SNOOZE_MINUTES } from '../types';
import { BoxButton } from './BoxButton';

/** Saat ile kalan süre aynı satırda kalsın diye büyük rakam sınırlı büyür. */
const CLOCK_MAX_FONT_SCALE = 1.25;
const PICTURE_SIZE = 46;

export interface DoseHeroProps {
  hero: HeroView;
  date: Date;
  now: Date;
  isToday: boolean;
  isFuture: boolean;
  /** Açık günün bütün dozları: özet cümlesi bunlardan kurulur. */
  doses: DayDose[];
  tomorrow: DayDose[];
  hasMedicines: boolean;
  snoozesLeft: (doses: DayDose[]) => number;
  copy: HomeCopy;
  senior: boolean;
  speaking: boolean;
  onListen: (doses: DayDose[]) => void;
  onTake: (doses: DayDose[]) => void;
  onSnooze: (doses: DayDose[]) => void;
  onSkip: (doses: DayDose[]) => void;
  onLateGuide: (doses: DayDose[]) => void;
  onDosePress: (dose: DayDose) => void;
  onCloseSlot: () => void;
  onBackToToday: () => void;
  onAddMedicine: () => void;
}

/** Kutunun altındaki tek karar: sıradaki doz, dokunulan göz ya da günün özeti. */
export function DoseHero(props: DoseHeroProps) {
  const { hero } = props;
  if (hero.kind === 'doses') return <PendingDoses {...props} hero={hero} />;
  if (hero.kind === 'slot') return <SettledSlot {...props} hero={hero} />;
  return <DaySummary {...props} />;
}

function PendingDoses({
  hero: { doses, detour },
  date,
  now,
  isToday,
  copy,
  senior,
  speaking,
  snoozesLeft,
  onListen,
  onTake,
  onSnooze,
  onSkip,
  onLateGuide,
  onDosePress,
  onCloseSlot,
}: DoseHeroProps & { hero: Extract<HeroView, { kind: 'doses' }> }) {
  const box = usePillboxColors();
  const [first] = doses;
  const missed = doses.some(dose => dose.state === 'missed');
  const early = doses.some(dose => isEarlyTake(dose, now));
  const relativeInk = missed ? box.missedInk : first.state === 'late' ? box.late : box.ink;
  const rang = doses.every(dose => canSnoozeDose(dose, now));
  const canSnooze = rang && snoozesLeft(doses) > 0;
  const listenSize = senior ? SENIOR_TOUCH_TARGET : MIN_TOUCH_TARGET;

  return (
    <View style={styles.area}>
      <View style={styles.when}>
        <View style={styles.whenTexts}>
          <Text
            style={[pillboxType(54, senior), styles.clock, { color: box.ink }]}
            maxFontSizeMultiplier={CLOCK_MAX_FONT_SCALE}
          >
            {copy.clock(first.dueAt)}
          </Text>
          <Text style={[pillboxType(19, senior), styles.relative, { color: relativeInk }]}>
            {copy.relative(first, now)}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.listen,
            { width: listenSize, height: listenSize, backgroundColor: box.tray },
          ]}
          onPress={() => onListen(doses)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={speaking ? copy.stopListening : copy.listen}
        >
          <Ionicons
            name={speaking ? 'stop' : 'volume-high-outline'}
            size={MENU.icon.row}
            color={box.ink}
          />
        </TouchableOpacity>
      </View>

      <DoseRows
        doses={doses}
        note={dose => copy.doseOrigin(dose, date)}
        copy={copy}
        senior={senior}
        onDosePress={onDosePress}
      />

      <BoxButton
        title={copy.take(doses, now)}
        icon={early ? 'time-outline' : 'checkmark'}
        variant={early || missed ? 'takeLate' : 'take'}
        senior={senior}
        onPress={() => onTake(doses)}
      />
      <View style={styles.actions}>
        {canSnooze && (
          <BoxButton
            title={senior ? copy.snoozeMinutes(SENIOR_SNOOZE_MINUTES) : copy.snooze}
            icon="time-outline"
            variant="outline"
            senior={senior}
            onPress={() => onSnooze(doses)}
            style={styles.action}
          />
        )}
        <BoxButton
          title={copy.skip}
          icon="play-skip-forward-outline"
          variant="outline"
          senior={senior}
          onPress={() => onSkip(doses)}
          style={styles.action}
        />
      </View>
      {missed && (
        <BoxButton
          title={copy.lateGuide}
          icon="help-circle-outline"
          variant="text"
          senior={senior}
          onPress={() => onLateGuide(doses)}
        />
      )}
      {detour && (
        <BoxButton
          title={isToday ? copy.backToNext : copy.backToDay}
          icon="arrow-back"
          variant="text"
          senior={senior}
          onPress={onCloseSlot}
        />
      )}
      {rang && !canSnooze && (
        <Text style={[pillboxType(15, senior), { color: box.mutedInk }]}>{copy.noSnoozeLeft}</Text>
      )}
    </View>
  );
}

function SettledSlot({
  hero,
  isToday,
  isFuture,
  copy,
  senior,
  onDosePress,
  onCloseSlot,
}: DoseHeroProps & { hero: Extract<HeroView, { kind: 'slot' }> }) {
  const { slot } = hero;
  const text = slot.doses.length === 0 ? copy.slotEmpty : isFuture ? copy.slotFuture : undefined;
  return (
    <Message
      title={copy.slotSettled(slot)}
      text={text}
      senior={senior}
      action={
        <BoxButton
          title={isToday ? copy.backToNext : copy.backToDay}
          variant="outline"
          senior={senior}
          onPress={onCloseSlot}
        />
      }
    >
      {slot.doses.length > 0 && (
        <DoseRows
          doses={slot.doses}
          note={isFuture ? undefined : copy.doseStatus}
          copy={copy}
          senior={senior}
          onDosePress={onDosePress}
        />
      )}
    </Message>
  );
}

function DaySummary({
  doses,
  tomorrow,
  hasMedicines,
  isToday,
  isFuture,
  copy,
  senior,
  onBackToToday,
  onAddMedicine,
}: DoseHeroProps) {
  if (!hasMedicines) {
    return (
      <Message
        title={copy.noMedicinesTitle}
        text={copy.noMedicinesText}
        senior={senior}
        action={
          <BoxButton
            title={copy.addMedicine}
            icon="add"
            variant="take"
            senior={senior}
            onPress={onAddMedicine}
          />
        }
      />
    );
  }

  if (!isToday) {
    const hasMissed = doses.some(dose => dose.state === 'missed');
    const text =
      isFuture && doses.length > 0 ? copy.slotFuture : hasMissed ? copy.pastDayText : undefined;
    return (
      <Message
        title={copy.otherDayTitle(doses)}
        text={text}
        senior={senior}
        action={
          <BoxButton
            title={copy.backToToday}
            variant="outline"
            senior={senior}
            onPress={onBackToToday}
          />
        }
      />
    );
  }

  const allTaken = doses.every(dose => dose.state === 'taken');
  const title =
    doses.length === 0 ? copy.noDosesTitle : allTaken ? copy.allTakenTitle : copy.finishedTitle;
  return (
    <Message
      title={title}
      text={[allTaken ? '' : copy.counts(doses), copy.tomorrow(tomorrow)].filter(Boolean).join(' ')}
      senior={senior}
    />
  );
}

interface MessageProps {
  title: string;
  text?: string;
  senior: boolean;
  children?: ReactNode;
  action?: ReactNode;
}

function Message({ title, text, senior, children, action }: MessageProps) {
  const box = usePillboxColors();
  return (
    <View style={styles.area}>
      <Text
        style={[pillboxType(22, senior), styles.messageTitle, { color: box.ink }]}
        accessibilityRole="header"
      >
        {title}
      </Text>
      {text && <Text style={[pillboxType(17, senior), { color: box.mutedInk }]}>{text}</Text>}
      {children}
      {action}
    </View>
  );
}

interface DoseRowsProps {
  doses: DayDose[];
  /** Adın altındaki kalın satır; boş dönerse çizilmez. */
  note?: (dose: DayDose) => string;
  copy: HomeCopy;
  senior: boolean;
  onDosePress: (dose: DayDose) => void;
}

function DoseRows({ doses, note, copy, senior, onDosePress }: DoseRowsProps) {
  const box = usePillboxColors();
  return (
    <View>
      {doses.map((dose, index) => {
        const { medicine } = dose.reminder;
        const detail = copy.doseDetail(dose);
        const extra = note?.(dose) ?? '';
        return (
          <TouchableOpacity
            key={dose.id}
            style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: box.hairline }]}
            onPress={() => onDosePress(dose)}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={[medicine.name, detail, extra].filter(Boolean).join(', ')}
            accessibilityHint={copy.options}
          >
            <MedicinePicture medicine={medicine} />
            <View style={styles.rowTexts}>
              <Text style={[pillboxType(22, senior), styles.medicineName, { color: box.ink }]}>
                {medicine.name}
              </Text>
              {detail.length > 0 && (
                <Text style={[pillboxType(15, senior), { color: box.mutedInk }]}>{detail}</Text>
              )}
              {extra.length > 0 && (
                <Text style={[pillboxType(16, senior), styles.note, { color: box.ink }]}>
                  {extra}
                </Text>
              )}
            </View>
            <Ionicons name="ellipsis-vertical" size={20} color={box.mutedInk} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** Kullanıcının çektiği fotoğraf varsa o, yoksa ilacın biçimi. */
function MedicinePicture({ medicine }: { medicine: Medicine }) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const { imageUri } = medicine;
  if (!imageUri || imageUri === failedUri) {
    return <PillGlyph medicine={medicine} size={PICTURE_SIZE} />;
  }
  return (
    <Image
      source={{ uri: imageUri }}
      style={styles.photo}
      onError={() => setFailedUri(imageUri)}
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  area: {
    paddingTop: 16,
    paddingHorizontal: 4,
    gap: 10,
  },
  when: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  whenTexts: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 12,
  },
  clock: {
    fontWeight: '700',
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  relative: {
    fontWeight: '600',
    flexShrink: 1,
  },
  listen: {
    borderRadius: MENU.radius.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minHeight: 60,
    paddingVertical: 8,
  },
  rowTexts: {
    flex: 1,
    minWidth: 0,
  },
  medicineName: {
    fontWeight: '700',
  },
  note: {
    fontWeight: '700',
  },
  photo: {
    width: PICTURE_SIZE,
    height: PICTURE_SIZE,
    borderRadius: MENU.radius.tile,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  action: {
    flexGrow: 1,
    flexBasis: '40%',
  },
  messageTitle: {
    fontWeight: '700',
  },
});
