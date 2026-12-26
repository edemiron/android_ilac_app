/**
 * RecordSymptomModal.tsx — Hızlı Semptom, Tansiyon & Yan Etki Kayıt Modalı (Sprint 104)
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView } from 'react-native';
import { useSymptomStore, SymptomType } from '../../stores/symptomStore';
import type { ThemeColors } from '../../contexts/ThemeContext';

import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { Chip } from './Chip';
import { ClinicalButton } from './ClinicalButton';
import { ModalSheet } from './ModalSheet';

const SEVERITY_LABELS = {
  mild: { tr: 'Hafif', en: 'Mild' },
  moderate: { tr: 'Orta', en: 'Moderate' },
  severe: { tr: 'Şiddetli', en: 'Severe' },
} as const;

interface RecordSymptomModalProps {
  visible: boolean;
  onClose: () => void;
  medicineId?: string;
  medicineName?: string;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export function RecordSymptomModal({
  visible,
  onClose,
  medicineId,
  medicineName,
  colors,
  language,
}: RecordSymptomModalProps) {
  const addSymptomLog = useSymptomStore(s => s.addSymptomLog);

  const [selectedType, setSelectedType] = useState<SymptomType>('blood_pressure');
  const [systolic, setSystolic] = useState('120');
  const [diastolic, setDiastolic] = useState('80');
  const [pulse, setPulse] = useState('72');
  const [glucose, setGlucose] = useState('95');
  const [severity, setSeverity] = useState<'mild' | 'moderate' | 'severe'>('mild');
  const [notes, setNotes] = useState('');

  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const SYMPTOM_OPTIONS: Array<{
    type: SymptomType;
    titleTr: string;
    titleEn: string;
  }> = [
    { type: 'blood_pressure', titleTr: 'Tansiyon', titleEn: 'Blood pressure' },
    { type: 'blood_sugar', titleTr: 'Şeker', titleEn: 'Blood sugar' },
    { type: 'heart_rate', titleTr: 'Nabız', titleEn: 'Heart rate' },
    { type: 'dizziness', titleTr: 'Baş dönmesi', titleEn: 'Dizziness' },
    { type: 'nausea', titleTr: 'Bulantı', titleEn: 'Nausea' },
    { type: 'headache', titleTr: 'Baş ağrısı', titleEn: 'Headache' },
    { type: 'stomach_pain', titleTr: 'Mide ağrısı', titleEn: 'Stomach pain' },
    { type: 'fatigue', titleTr: 'Halsizlik', titleEn: 'Fatigue' },
  ];

  const inputColors = {
    backgroundColor: colors.inputBackground,
    color: menu.label,
    borderColor: menu.outline,
  };

  const handleSave = () => {
    addSymptomLog({
      type: selectedType,
      medicineId,
      medicineName,
      systolic: selectedType === 'blood_pressure' ? parseInt(systolic, 10) || undefined : undefined,
      diastolic:
        selectedType === 'blood_pressure' ? parseInt(diastolic, 10) || undefined : undefined,
      pulse:
        selectedType === 'blood_pressure' || selectedType === 'heart_rate'
          ? parseInt(pulse, 10) || undefined
          : undefined,
      glucose: selectedType === 'blood_sugar' ? parseInt(glucose, 10) || undefined : undefined,
      severity:
        selectedType !== 'blood_pressure' &&
        selectedType !== 'blood_sugar' &&
        selectedType !== 'heart_rate'
          ? severity
          : undefined,
      notes: notes.trim() || undefined,
    });

    onClose();
    setNotes('');
  };

  return (
    <ModalSheet
      visible={visible}
      title={isTr ? 'Vital ve semptom kaydı' : 'Log vital and symptom'}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      onClose={onClose}
      scrollable
      actions={
        <ClinicalButton
          title={isTr ? 'Kaydet ve günlüğe ekle' : 'Save and log'}
          onPress={handleSave}
          fullWidth
        />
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
        {SYMPTOM_OPTIONS.map(opt => (
          <Chip
            key={opt.type}
            role="radio"
            label={isTr ? opt.titleTr : opt.titleEn}
            selected={selectedType === opt.type}
            onPress={() => setSelectedType(opt.type)}
          />
        ))}
      </ScrollView>

      {/* Form Alanları */}
      {selectedType === 'blood_pressure' && (
        <View style={styles.rowInputs}>
          <View style={styles.inputCol}>
            <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
              {isTr ? 'Büyük (sistolik)' : 'Systolic'}
            </Text>
            <TextInput
              style={[styles.numericInput, inputColors]}
              keyboardType="numeric"
              accessibilityLabel={isTr ? 'Büyük tansiyon (sistolik)' : 'Systolic pressure'}
              value={systolic}
              onChangeText={setSystolic}
            />
          </View>
          <Text style={[styles.slash, { color: menu.secondaryText }]}>/</Text>
          <View style={styles.inputCol}>
            <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
              {isTr ? 'Küçük (diyastolik)' : 'Diastolic'}
            </Text>
            <TextInput
              style={[styles.numericInput, inputColors]}
              keyboardType="numeric"
              accessibilityLabel={isTr ? 'Küçük tansiyon (diyastolik)' : 'Diastolic pressure'}
              value={diastolic}
              onChangeText={setDiastolic}
            />
          </View>
          <View style={[styles.inputCol, styles.pulseCol]}>
            <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
              {isTr ? 'Nabız' : 'Pulse'}
            </Text>
            <TextInput
              style={[styles.numericInput, inputColors]}
              keyboardType="numeric"
              accessibilityLabel={isTr ? 'Nabız' : 'Pulse'}
              value={pulse}
              onChangeText={setPulse}
            />
          </View>
        </View>
      )}

      {selectedType === 'blood_sugar' && (
        <View style={styles.singleCol}>
          <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
            {isTr ? 'Kan şekeri (mg/dL)' : 'Blood sugar (mg/dL)'}
          </Text>
          <TextInput
            style={[styles.numericInput, inputColors]}
            keyboardType="numeric"
            accessibilityLabel={isTr ? 'Kan şekeri (mg/dL)' : 'Blood sugar (mg/dL)'}
            value={glucose}
            onChangeText={setGlucose}
          />
        </View>
      )}

      {selectedType !== 'blood_pressure' &&
        selectedType !== 'blood_sugar' &&
        selectedType !== 'heart_rate' && (
          <View
            style={styles.severityRow}
            accessibilityRole="radiogroup"
            accessibilityLabel={isTr ? 'Şiddet' : 'Severity'}
          >
            {(['mild', 'moderate', 'severe'] as const).map(sev => (
              <Chip
                key={sev}
                role="radio"
                label={isTr ? SEVERITY_LABELS[sev].tr : SEVERITY_LABELS[sev].en}
                selected={severity === sev}
                onPress={() => setSeverity(sev)}
              />
            ))}
          </View>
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
  singleCol: {
    marginBottom: spacing.md,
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
  severityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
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
