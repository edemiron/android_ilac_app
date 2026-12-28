/**
 * AddPrescriptionModal — Yeni Reçete Ekleme ve Düzenleme Modalı
 */

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppModal } from '../../../components/common/AppModal';
import type { Prescription, PrescriptionInput } from '../../../types/prescription';
import type { Medicine } from '../../../types';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { getLocalDateKey } from '../../../domain/doseLog';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { Chip } from '../../../components/common/Chip';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { OptionRow } from '../../../components/common/OptionRow';
import { useAlert } from '../../../contexts/AlertContext';

interface AddPrescriptionModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (prescriptionData: PrescriptionInput, editingId?: string) => Promise<void>;
  editingPrescription?: Prescription | null;
  allMedicines: Medicine[];
  colors: ThemeColors;
  isTr: boolean;
}

export function AddPrescriptionModal({
  visible,
  onClose,
  onSave,
  editingPrescription,
  allMedicines,
  colors,
  isTr,
}: AddPrescriptionModalProps) {
  const menu = getMenuColors(colors);
  // Alan çerçevesi her iki temada aynı kaynaktan gelir (sabit hex yok).
  const inputStyle = {
    backgroundColor: colors.inputBackground,
    borderColor: menu.outline,
    color: colors.text,
  };
  const { showAlert } = useAlert();
  const [title, setTitle] = useState('');
  const [prescriptionCode, setPrescriptionCode] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [prescribedDate, setPrescribedDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [selectedMedicineIds, setSelectedMedicineIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal açıldığında veya düzenleme durumunda form alanlarını doldur
  useEffect(() => {
    if (editingPrescription) {
      setTitle(editingPrescription.title);
      setPrescriptionCode(editingPrescription.prescriptionCode || '');
      setDoctorName(editingPrescription.doctorName || '');
      setHospitalName(editingPrescription.hospitalName || '');
      setPrescribedDate(editingPrescription.prescribedDate);
      setExpiryDate(editingPrescription.expiryDate);
      setSelectedMedicineIds(editingPrescription.medicineIds || []);
      setNotes(editingPrescription.notes || '');
    } else {
      // ⚠️ v1.7.10 — YEREL gun. UTC gunu, TR'de gece yarisina yakin
      // saatlerde recete tarihini BIR GUN GERI kaydiriyordu.
      const today = getLocalDateKey(new Date());
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const nextMonthStr = getLocalDateKey(nextMonth);

      setTitle('');
      setPrescriptionCode('');
      setDoctorName('');
      setHospitalName('');
      setPrescribedDate(today);
      setExpiryDate(nextMonthStr);
      setSelectedMedicineIds([]);
      setNotes('');
    }
  }, [editingPrescription, visible]);

  const toggleMedicineSelection = (id: string) => {
    setSelectedMedicineIds(prev =>
      prev.includes(id) ? prev.filter(mId => mId !== id) : [...prev, id]
    );
  };

  const quickExpiryDate = (months: number) => {
    const base = prescribedDate ? new Date(prescribedDate) : new Date();
    base.setMonth(base.getMonth() + months);
    return getLocalDateKey(base);
  };

  const setQuickExpiry = (months: number) => setExpiryDate(quickExpiryDate(months));

  // Hızlı süre çipi, bitiş tarihi tam o süreye denk geliyorsa dolu görünür.
  const QUICK_EXPIRY_OPTIONS = [
    { months: 1, label: isTr ? '+1 ay' : '+1 month' },
    { months: 3, label: isTr ? '+3 ay (rapor)' : '+3 months (report)' },
    { months: 6, label: isTr ? '+6 ay' : '+6 months' },
  ];

  const handleSave = async () => {
    if (!title.trim()) {
      showAlert({
        type: 'error',
        title: isTr ? 'Hata' : 'Error',
        message: isTr ? 'Lütfen reçete başlığı girin.' : 'Please enter a prescription title.',
      });
      return;
    }
    if (!expiryDate.trim()) {
      showAlert({
        type: 'error',
        title: isTr ? 'Hata' : 'Error',
        message: isTr ? 'Lütfen reçete bitiş tarihi girin.' : 'Please enter an expiry date.',
      });
      return;
    }

    try {
      setSaving(true);
      const payload: PrescriptionInput = {
        title: title.trim(),
        prescriptionCode: prescriptionCode.trim() || undefined,
        doctorName: doctorName.trim() || undefined,
        hospitalName: hospitalName.trim() || undefined,
        prescribedDate: prescribedDate.trim() || getLocalDateKey(new Date()),
        expiryDate: expiryDate.trim(),
        medicineIds: selectedMedicineIds,
        notes: notes.trim() || undefined,
        reminderDaysBefore: [3, 1],
        isActive: true,
      };

      await onSave(payload, editingPrescription?.id);
      onClose();
    } catch {
      showAlert({
        type: 'error',
        title: isTr ? 'Hata' : 'Error',
        message: isTr ? 'Reçete kaydedilemedi.' : 'Could not save prescription.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppModal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View
          style={[
            styles.modalContent,
            { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
          ]}
        >
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: menu.label }]} accessibilityRole="header">
              {editingPrescription
                ? isTr
                  ? 'Reçeteyi düzenle'
                  : 'Edit prescription'
                : isTr
                  ? 'Yeni reçete ekle'
                  : 'Add prescription'}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Kapat"
            >
              <Ionicons name="close" size={MENU.icon.row} color={menu.icon} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false}>
            {/* Reçete Başlığı */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                {isTr ? 'Reçete tanımı *' : 'Prescription title *'}
              </Text>
              <TextInput
                style={[styles.textInput, inputStyle]}
                placeholder={isTr ? 'Örn: Kardiyoloji tedavi reçetesi' : 'e.g. Cardiology Routine'}
                placeholderTextColor={colors.textMuted}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            {/* E-Reçete No */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                {isTr ? 'E-reçete kodu (isteğe bağlı)' : 'Prescription code (optional)'}
              </Text>
              <TextInput
                style={[styles.textInput, inputStyle]}
                placeholder={isTr ? 'Örn: E-REC-739201' : 'e.g. E-REC-739201'}
                placeholderTextColor={colors.textMuted}
                value={prescriptionCode}
                onChangeText={setPrescriptionCode}
                autoCapitalize="characters"
              />
            </View>

            {/* Doktor & Hastane */}
            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {isTr ? 'Doktor adı' : 'Doctor name'}
                </Text>
                <TextInput
                  style={[styles.textInput, inputStyle]}
                  placeholder={isTr ? 'Dr. adı soyadı' : 'Dr. Name'}
                  placeholderTextColor={colors.textMuted}
                  value={doctorName}
                  onChangeText={setDoctorName}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {isTr ? 'Hastane veya klinik' : 'Hospital or clinic'}
                </Text>
                <TextInput
                  style={[styles.textInput, inputStyle]}
                  placeholder={isTr ? 'Sağlık merkezi' : 'Clinic'}
                  placeholderTextColor={colors.textMuted}
                  value={hospitalName}
                  onChangeText={setHospitalName}
                />
              </View>
            </View>

            {/* Tarihler */}
            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {isTr ? 'Veriliş tarihi' : 'Prescribed date'}
                </Text>
                <TextInput
                  style={[styles.textInput, inputStyle]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  value={prescribedDate}
                  onChangeText={setPrescribedDate}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {isTr ? 'Bitiş tarihi *' : 'Expiry date *'}
                </Text>
                <TextInput
                  style={[styles.textInput, inputStyle]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  value={expiryDate}
                  onChangeText={setExpiryDate}
                />
              </View>
            </View>

            {/* Hızlı bitiş tarihi: tek seçimli değer çipleri */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                {isTr ? 'Hızlı süre' : 'Quick expiry'}
              </Text>
              <View style={styles.quickDateRow} accessibilityRole="radiogroup">
                {QUICK_EXPIRY_OPTIONS.map(option => (
                  <Chip
                    key={option.months}
                    label={option.label}
                    selected={expiryDate === quickExpiryDate(option.months)}
                    onPress={() => setQuickExpiry(option.months)}
                    role="radio"
                  />
                ))}
              </View>
            </View>

            {/* İlaç seçimi: çoklu seçim satırları */}
            {allMedicines.length > 0 && (
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {isTr ? 'Reçeteye dahil ilaçlar' : 'Medicines in this prescription'}
                </Text>
                <View style={styles.medicineList}>
                  {allMedicines.map(med => (
                    <OptionRow
                      key={med.id}
                      multiple
                      label={med.dosage ? `${med.name} (${med.dosage})` : med.name}
                      selected={selectedMedicineIds.includes(med.id)}
                      onPress={() => toggleMedicineSelection(med.id)}
                    />
                  ))}
                </View>
              </View>
            )}

            {/* Notlar */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                {isTr ? 'Notlar veya doktor tavsiyesi' : 'Notes or instructions'}
              </Text>
              <TextInput
                style={[styles.textInput, styles.textArea, inputStyle]}
                placeholder={
                  isTr ? 'Örn: Yemeklerden sonra tok karnına alınacak.' : 'Special notes...'
                }
                placeholderTextColor={colors.textMuted}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Kaydet */}
            <ClinicalButton
              title={
                saving
                  ? isTr
                    ? 'Kaydediliyor...'
                    : 'Saving...'
                  : isTr
                    ? 'Reçeteyi kaydet'
                    : 'Save prescription'
              }
              onPress={handleSave}
              disabled={saving}
              icon="checkmark-circle"
              fullWidth
              style={styles.saveBtn}
            />

            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: MENU.radius.sheet,
    borderTopRightRadius: MENU.radius.sheet,
    maxHeight: '90%',
    paddingHorizontal: 20,
    paddingTop: 18,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    flex: 1,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  // Görsel ikon 24dp; dokunma kutusu 48dp (negatif boşluk başlık hizasını korur).
  closeBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    margin: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    marginBottom: 10,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    marginBottom: 6,
  },
  textInput: {
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: MIN_FONT_SIZE,
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  quickDateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  medicineList: {
    gap: 6,
  },
  saveBtn: {
    marginTop: 10,
  },
});
