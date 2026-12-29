/**
 * RecordSymptomModal.tsx — Hızlı Semptom, Tansiyon & Yan Etki Kayıt Modalı (Sprint 104)
 */

import { Fragment, useState } from 'react';
import { AccessibilityInfo, View, Text, StyleSheet, TextInput, ScrollView } from 'react-native';
import { useSymptomStore, type SymptomLog, type SymptomType } from '../../stores/symptomStore';
import type { ThemeColors } from '../../contexts/ThemeContext';

import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { SEVERITY_LABELS, SYMPTOM_LABELS } from '../../utils/symptomLogDisplay';
import { Chip } from './Chip';
import { ClinicalButton } from './ClinicalButton';
import { ModalSheet } from './ModalSheet';
import { SymptomLogsSheet } from './SymptomLogsSheet';

/** Pencerede sunulan türler, gösterim sırasıyla. */
const SELECTABLE_TYPES: readonly SymptomType[] = [
  'blood_pressure',
  'blood_sugar',
  'heart_rate',
  'dizziness',
  'nausea',
  'headache',
  'stomach_pain',
  'fatigue',
];

type MeasurementKey = 'systolic' | 'diastolic' | 'pulse' | 'glucose';

interface MeasurementField {
  key: MeasurementKey;
  required: boolean;
  /** Alanın üstünde yazan kısa ad. */
  label: { tr: string; en: string };
  /** Ekran okuyucunun ve "eksik alan" uyarısının kullandığı tam ad. */
  name: { tr: string; en: string };
}

const GLUCOSE_NAME = { tr: 'Kan şekeri (mg/dL)', en: 'Blood sugar (mg/dL)' };
const HEART_RATE_NAME = { tr: 'Nabız (atım/dk)', en: 'Heart rate (bpm)' };
const OPTIONAL_PULSE_NAME = { tr: 'Nabız (isteğe bağlı)', en: 'Pulse (optional)' };

/** Sayı istenen türler; burada olmayan tür (baş dönmesi gibi) şiddetle kaydedilir. */
const MEASUREMENT_FIELDS: Partial<Record<SymptomType, readonly MeasurementField[]>> = {
  blood_pressure: [
    {
      key: 'systolic',
      required: true,
      label: { tr: 'Büyük (sistolik)', en: 'Systolic' },
      name: { tr: 'Büyük tansiyon (sistolik)', en: 'Systolic pressure' },
    },
    {
      key: 'diastolic',
      required: true,
      label: { tr: 'Küçük (diyastolik)', en: 'Diastolic' },
      name: { tr: 'Küçük tansiyon (diyastolik)', en: 'Diastolic pressure' },
    },
    { key: 'pulse', required: false, label: OPTIONAL_PULSE_NAME, name: OPTIONAL_PULSE_NAME },
  ],
  blood_sugar: [{ key: 'glucose', required: true, label: GLUCOSE_NAME, name: GLUCOSE_NAME }],
  heart_rate: [{ key: 'pulse', required: true, label: HEART_RATE_NAME, name: HEART_RATE_NAME }],
};

const EMPTY_MEASUREMENTS: Record<MeasurementKey, string> = {
  systolic: '',
  diastolic: '',
  pulse: '',
  glucose: '',
};

/** Yazılanı olduğu gibi sayıya çevirir, sayı değilse `null`. Klinik sınır uygulamaz. */
function parseMeasurement(text: string): number | null {
  return /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : null;
}

function checkMeasurement(field: MeasurementField, rawText: string) {
  const text = rawText.trim();
  const value = parseMeasurement(text);
  return {
    field,
    value,
    isMissing: text === '' && field.required,
    isNotNumeric: text !== '' && value === null,
  };
}

interface RecordSymptomModalProps {
  visible: boolean;
  onClose: () => void;
  medicineId?: string;
  medicineName?: string;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

/**
 * Yazılanlar formla birlikte silinir: pencere her açılışta boş gelir, önceki ölçüm yeni kayda
 * karışmaz. Uygulama kilidi `visible`ı değiştirmediği için yarım kalan ölçüm kilitte korunur.
 */
export function RecordSymptomModal({ visible, ...formProps }: RecordSymptomModalProps) {
  return visible ? <RecordSymptomForm {...formProps} /> : null;
}

function RecordSymptomForm({
  onClose,
  medicineId,
  medicineName,
  colors,
  language,
}: Omit<RecordSymptomModalProps, 'visible'>) {
  const addSymptomLog = useSymptomStore(s => s.addSymptomLog);
  const logCount = useSymptomStore(s => s.logs.length);

  const [selectedType, setSelectedType] = useState<SymptomType>('blood_pressure');
  const [measurements, setMeasurements] = useState(EMPTY_MEASUREMENTS);
  const [saveRefused, setSaveRefused] = useState(false);
  const [severity, setSeverity] = useState<SymptomLog['severity']>();
  const [notes, setNotes] = useState('');
  const [showLogs, setShowLogs] = useState(false);

  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const inputColors = {
    backgroundColor: colors.inputBackground,
    color: menu.label,
    borderColor: menu.outline,
  };

  const checks = MEASUREMENT_FIELDS[selectedType]?.map(field =>
    checkMeasurement(field, measurements[field.key])
  );
  const severityName = isTr ? 'Şiddet' : 'Severity';
  const isSeverityMissing = !checks && severity === undefined;
  const missing = isSeverityMissing
    ? [severityName]
    : (checks?.filter(c => c.isMissing).map(c => c.field.name[language]) ?? []);
  const notNumeric = checks?.filter(c => c.isNotNumeric).map(c => c.field.name[language]) ?? [];
  const hasProblem = missing.length > 0 || notNumeric.length > 0;
  const problemText = [
    isTr ? 'Kaydedilmedi.' : 'Not saved.',
    missing.length > 0 && `${isTr ? 'Eksik' : 'Missing'}: ${missing.join(', ')}.`,
    notNumeric.length > 0 && `${isTr ? 'Sayı değil' : 'Not a number'}: ${notNumeric.join(', ')}.`,
  ]
    .filter(Boolean)
    .join(' ');

  const selectType = (type: SymptomType) => {
    if (type === selectedType) return;
    setSelectedType(type);
    // Şiddet belirtiye aittir: baş dönmesi için seçilen, bulantı kaydına geçmez.
    setSeverity(undefined);
    setSaveRefused(false);
  };

  const handleSave = () => {
    if (hasProblem) {
      setSaveRefused(true);
      // Canlı bölge aynı metni ikinci kez okumaz; her denemede söylenmesi için duyuru yapılır.
      AccessibilityInfo.announceForAccessibility(problemText);
      return;
    }

    const values: Partial<Record<MeasurementKey, number>> = {};
    checks?.forEach(({ field, value }) => {
      if (value !== null) values[field.key] = value;
    });

    addSymptomLog({
      type: selectedType,
      medicineId,
      medicineName,
      ...values,
      severity: checks ? undefined : severity,
      notes: notes.trim() || undefined,
    });

    onClose();
  };

  // Liste bu pencerenin yerine açılır; form durumu burada kaldığı için dönünce yazılanlar durur.
  if (showLogs) {
    return (
      <SymptomLogsSheet onClose={() => setShowLogs(false)} colors={colors} language={language} />
    );
  }

  return (
    <ModalSheet
      visible
      title={isTr ? 'Vital ve semptom kaydı' : 'Log vital and symptom'}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      onClose={onClose}
      scrollable
      actions={
        <>
          {saveRefused && hasProblem && (
            <Text style={[styles.problem, { color: menu.danger }]}>{problemText}</Text>
          )}
          <ClinicalButton
            title={isTr ? 'Kaydet ve günlüğe ekle' : 'Save and log'}
            onPress={handleSave}
            fullWidth
          />
        </>
      }
    >
      {medicineName && (
        <Text style={[styles.medicineName, { color: menu.secondaryText }]}>{medicineName}</Text>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.typeScroll}
        contentContainerStyle={styles.typeRow}
        accessibilityRole="radiogroup"
        accessibilityLabel={isTr ? 'Kayıt türü' : 'Record type'}
      >
        {SELECTABLE_TYPES.map(type => (
          <Chip
            key={type}
            role="radio"
            label={SYMPTOM_LABELS[type][language]}
            selected={selectedType === type}
            onPress={() => selectType(type)}
          />
        ))}
      </ScrollView>

      {/* Form Alanları */}
      {checks ? (
        <View style={styles.rowInputs}>
          {checks.map(({ field, isMissing, isNotNumeric }, index) => (
            <Fragment key={field.key}>
              {field.key === 'diastolic' && (
                <Text style={[styles.slash, { color: menu.secondaryText }]}>/</Text>
              )}
              <View
                style={[styles.inputCol, field.key === 'pulse' && index > 0 && styles.pulseCol]}
              >
                <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
                  {field.label[language]}
                </Text>
                <TextInput
                  style={[
                    styles.numericInput,
                    inputColors,
                    saveRefused && (isMissing || isNotNumeric) && { borderColor: menu.danger },
                  ]}
                  keyboardType="numeric"
                  accessibilityLabel={field.name[language]}
                  value={measurements[field.key]}
                  onChangeText={text => setMeasurements(prev => ({ ...prev, [field.key]: text }))}
                />
              </View>
            </Fragment>
          ))}
        </View>
      ) : (
        <>
          <Text
            style={[
              styles.severityLabel,
              { color: saveRefused && isSeverityMissing ? menu.danger : menu.secondaryText },
            ]}
          >
            {severityName}
          </Text>
          <View
            style={styles.severityRow}
            accessibilityRole="radiogroup"
            accessibilityLabel={severityName}
          >
            {(['mild', 'moderate', 'severe'] as const).map(sev => (
              <Chip
                key={sev}
                role="radio"
                label={SEVERITY_LABELS[sev][language]}
                selected={severity === sev}
                onPress={() => setSeverity(sev)}
              />
            ))}
          </View>
        </>
      )}

      <TextInput
        style={[styles.notesInput, inputColors]}
        placeholder={
          isTr ? 'Ek not ya da doktorunuza iletilecek açıklama' : 'Notes for your physician'
        }
        placeholderTextColor={menu.secondaryText}
        accessibilityLabel={isTr ? 'Not' : 'Notes'}
        value={notes}
        onChangeText={setNotes}
      />

      {logCount > 0 && (
        <ClinicalButton
          title={`${isTr ? 'Önceki kayıtlar' : 'Previous records'} (${logCount})`}
          onPress={() => setShowLogs(true)}
          variant="secondary"
          fullWidth
          style={styles.logsButton}
        />
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  medicineName: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  typeScroll: {
    flexGrow: 0,
    marginBottom: spacing.md,
  },
  typeRow: {
    gap: spacing.sm,
  },
  rowInputs: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: spacing.md,
  },
  inputCol: {
    flex: 1,
  },
  pulseCol: {
    marginLeft: spacing.sm,
  },
  inputLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  numericInput: {
    minHeight: MENU.row.touch,
    borderWidth: 1,
    borderRadius: MENU.radius.action,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 16,
  },
  slash: {
    fontSize: 20,
    fontWeight: '700',
    marginHorizontal: 6,
    marginBottom: spacing.md,
  },
  severityLabel: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  severityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  logsButton: {
    marginTop: spacing.md,
  },
  problem: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  notesInput: {
    minHeight: MENU.row.touch,
    borderWidth: 1,
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
  },
});
