/**
 * MedicalIdModal.tsx — Acil Durum Tıbbi Kimlik Kartı Modalı (ICE - In Case of Emergency)
 *
 * 112 Acil hekim ve paramedikler için hastanın kan grubu, alerjileri,
 * kronik rahatsızlıkları, hayati ilaçları ve acil irtibat kişilerini görüntüler (v2.0.0).
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { format, parse, isValid, differenceInYears } from 'date-fns';
import { tr, enUS } from 'date-fns/locale';
import { useMedicalIdStore, BloodType } from '../../stores/medicalIdStore';
import { useMedicineStore } from '../../stores/medicineStore';
import { useScreenSecurity } from '../../utils/security';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { WheelDatePickerModal } from '../common/wheel';
import { getLocalDateKey } from '../../domain/doseLog';
import { isoToParts } from '../../domain/dateParts';
import { MAX_AGE_YEARS } from '../../domain/wheelDateModel';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { ToggleRow } from '../common/ToggleRow';
import {
  ADD_CONTACT_FILL,
  ADD_CONTACT_ON_COLOR,
  CONTACT_CALL_FILL,
  CONTACT_CALL_ON_COLOR,
  EMERGENCY_FILL,
  EMERGENCY_ON_COLOR,
  SAVE_FILL,
  SAVE_ON_COLOR,
} from './medicalIdColors';

// Kan grubu rozeti / yaş rozeti gibi kısa etiketler için en küçük yazı boyutu.
const BADGE_FONT_SIZE = 12;

function calculateAge(birthDateStr?: string): number | null {
  if (!birthDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(birthDateStr)) return null;
  try {
    const parsed = parse(birthDateStr, 'yyyy-MM-dd', new Date());
    if (!isValid(parsed)) return null;
    const age = differenceInYears(new Date(), parsed);
    return age >= 0 && age <= 125 ? age : null;
  } catch {
    return null;
  }
}

function formatBirthDateDisplay(birthDateStr: string | undefined, isTr: boolean): string {
  if (!birthDateStr) return isTr ? 'Tarih seçilmedi' : 'No date set';
  try {
    const parsed = parse(birthDateStr, 'yyyy-MM-dd', new Date());
    if (!isValid(parsed)) return birthDateStr;
    return format(parsed, 'd MMMM yyyy', { locale: isTr ? tr : enUS });
  } catch {
    return birthDateStr;
  }
}

interface MedicalIdModalProps {
  visible: boolean;
  onClose: () => void;
  colors: ThemeColors;
  isDark: boolean;
  language: 'tr' | 'en';
}

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-'];

export function MedicalIdModal({
  visible,
  onClose,
  colors,
  isDark,
  language,
}: MedicalIdModalProps) {
  const isTr = language === 'tr';

  // KVKK Kalkanı: Tıbbi acil kimlik kartı açıkken ekran görüntüsü ve Recents sızıntısını önle
  useScreenSecurity(visible);

  const medicalId = useMedicalIdStore(s => s.data);
  const updateMedicalId = useMedicalIdStore(s => s.updateMedicalId);
  const addEmergencyContact = useMedicalIdStore(s => s.addEmergencyContact);
  const removeEmergencyContact = useMedicalIdStore(s => s.removeEmergencyContact);

  const medicines = useMedicineStore(s => s.medicines);
  const criticalMedicines = medicines.filter(
    m => m.isActive && (m.isCritical || m.category === 'heart' || m.category === 'diabetes')
  );

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(medicalId.fullName);
  const [birthDate, setBirthDate] = useState(medicalId.birthDate);
  const [bloodType, setBloodType] = useState<BloodType>(medicalId.bloodType);
  const [allergiesText, setAllergiesText] = useState(medicalId.allergies.join(', '));
  const [chronicText, setChronicText] = useState(medicalId.chronicConditions.join(', '));
  const [notes, setNotes] = useState(medicalId.notes);
  const [showOnLockScreen, setShowOnLockScreen] = useState(medicalId.showOnLockScreen);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const birthDateRange = useMemo(() => {
    const todayParts = isoToParts(getLocalDateKey(new Date()));
    if (!todayParts) return undefined;
    const minYear = Math.max(todayParts.year - MAX_AGE_YEARS, 1900);
    return {
      min: `${minYear}-01-01`,
      max: getLocalDateKey(new Date()),
    };
  }, []);

  const handleConfirmBirthDate = useCallback((iso: string) => {
    setBirthDate(iso);
    setShowDatePicker(false);
  }, []);

  const handleCancelBirthDate = useCallback(() => {
    setShowDatePicker(false);
  }, []);

  const currentAge = calculateAge(birthDate);

  // Yeni acil durum kişisi ekleme formu
  const [newContactName, setNewContactName] = useState('');
  const [newContactRel, setNewContactRel] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');

  const handleSave = () => {
    updateMedicalId({
      fullName: fullName.trim(),
      birthDate: birthDate.trim(),
      bloodType,
      allergies: allergiesText
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
      chronicConditions: chronicText
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
      notes: notes.trim(),
      showOnLockScreen,
    });
    setIsEditing(false);
  };

  const handleAddContact = () => {
    if (!newContactName.trim() || !newContactPhone.trim()) {
      Alert.alert(
        isTr ? 'Eksik Bilgi' : 'Missing Info',
        isTr
          ? 'Lütfen kişi adı ve telefon numarasını giriniz.'
          : 'Please enter contact name and phone number.'
      );
      return;
    }

    addEmergencyContact({
      name: newContactName.trim(),
      relationship: newContactRel.trim() || (isTr ? 'Yakını' : 'Relative'),
      phone: newContactPhone.trim(),
    });

    setNewContactName('');
    setNewContactRel('');
    setNewContactPhone('');
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => {
      Alert.alert(isTr ? 'Hata' : 'Error', isTr ? 'Arama başlatılamadı.' : 'Could not make call.');
    });
  };

  const handleCall112 = () => {
    Linking.openURL('tel:112').catch(() => {
      Alert.alert(isTr ? 'Hata' : 'Error', isTr ? '112 aranamadı.' : 'Could not dial 112.');
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {/* Başlık Barı */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.emergencyIconBadge}>
                <Ionicons name="medical" size={20} color={EMERGENCY_ON_COLOR} />
              </View>
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={[styles.title, { color: colors.text }]}>
                  {isTr ? 'Acil Tıbbi Kimlik Kartı' : 'Emergency Medical ID'}
                </Text>
                <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                  {isTr ? 'ICE — In Case of Emergency' : 'ICE — Medical Profile'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel={isTr ? 'Kapat' : 'Close'}
            >
              <View
                style={[
                  styles.closeButtonCircle,
                  { backgroundColor: isDark ? '#334155' : '#E2E8F0' },
                ]}
              >
                <Ionicons name="close" size={20} color={colors.text} />
              </View>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* 112 Acil Arama Hızlı Butonu */}
            <TouchableOpacity
              style={styles.call112Button}
              onPress={handleCall112}
              activeOpacity={0.8}
              accessibilityLabel={isTr ? '112 Acil Yardım Çağır' : 'Call 112 Emergency'}
            >
              <Ionicons name="call" size={22} color={EMERGENCY_ON_COLOR} />
              <Text style={styles.call112Text}>
                {isTr ? '112 Acil Çağrı Yap' : 'Call 112 Emergency'}
              </Text>
            </TouchableOpacity>

            {!isEditing ? (
              <>
                {/* Temel Profil Kartı */}
                <View
                  style={[
                    styles.infoBlock,
                    { backgroundColor: isDark ? 'rgba(30, 41, 59, 0.6)' : '#F8FAFC' },
                  ]}
                >
                  <View style={styles.profileRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.nameText, { color: colors.text }]}>
                        {medicalId.fullName || (isTr ? 'İsim Girilmedi' : 'Name Not Set')}
                      </Text>
                      <Text style={[styles.metaText, { color: colors.textMuted }]}>
                        {medicalId.birthDate
                          ? isTr
                            ? `Doğum: ${formatBirthDateDisplay(medicalId.birthDate, true)}${
                                calculateAge(medicalId.birthDate) !== null
                                  ? ` (${calculateAge(medicalId.birthDate)} yaş)`
                                  : ''
                              }`
                            : `Birth: ${formatBirthDateDisplay(medicalId.birthDate, false)}${
                                calculateAge(medicalId.birthDate) !== null
                                  ? ` (${calculateAge(medicalId.birthDate)} yrs)`
                                  : ''
                              }`
                          : isTr
                            ? 'Doğum tarihi belirtilmedi'
                            : 'Birth date not set'}
                      </Text>
                    </View>

                    {/* Kan Grubu Rozeti */}
                    <View style={styles.bloodBadge}>
                      <Text style={styles.bloodBadgeLabel}>{isTr ? 'KAN' : 'BLOOD'}</Text>
                      <Text style={styles.bloodBadgeValue}>
                        {medicalId.bloodType !== 'unknown' ? medicalId.bloodType : '?'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Alerjiler */}
                <View style={styles.sectionBlock}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    <Ionicons name="warning-outline" size={16} color={colors.error} />{' '}
                    {isTr ? 'Alerjiler' : 'Allergies'}
                  </Text>
                  {medicalId.allergies.length > 0 ? (
                    <View style={styles.tagContainer}>
                      {medicalId.allergies.map((allergy, idx) => (
                        <View key={idx} style={styles.allergyTag}>
                          <Text style={[styles.allergyTagText, { color: colors.error }]}>
                            {allergy}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                      {isTr ? 'Kayıtlı alerji bulunmuyor.' : 'No recorded allergies.'}
                    </Text>
                  )}
                </View>

                {/* Kronik Rahatsızlıklar */}
                <View style={styles.sectionBlock}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    <Ionicons name="fitness-outline" size={16} color="#3B82F6" />{' '}
                    {isTr ? 'Kronik Hastalıklar' : 'Chronic Conditions'}
                  </Text>
                  {medicalId.chronicConditions.length > 0 ? (
                    <View style={styles.tagContainer}>
                      {medicalId.chronicConditions.map((cond, idx) => (
                        <View key={idx} style={styles.chronicTag}>
                          <Text style={styles.chronicTagText}>{cond}</Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                      {isTr ? 'Kayıtlı kronik hastalık bulunmuyor.' : 'No recorded conditions.'}
                    </Text>
                  )}
                </View>

                {/* Aktif Hayati İlaçlar */}
                <View style={styles.sectionBlock}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    <Ionicons name="medkit-outline" size={16} color="#10B981" />{' '}
                    {isTr ? 'Kullanılan Hayati İlaçlar' : 'Critical Medications'}
                  </Text>
                  {criticalMedicines.length > 0 ? (
                    criticalMedicines.map(med => (
                      <View
                        key={med.id}
                        style={[
                          styles.medRow,
                          { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.1)' : '#ECFDF5' },
                        ]}
                      >
                        <Text style={[styles.medName, { color: colors.text }]}>{med.name}</Text>
                        <Text style={[styles.medDose, { color: colors.textMuted }]}>
                          {med.dosage}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                      {isTr ? 'Hayati işaretli ilaç bulunmuyor.' : 'No critical medications.'}
                    </Text>
                  )}
                </View>

                {/* Acil İrtibat Kişileri */}
                <View style={styles.sectionBlock}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    <Ionicons name="people-outline" size={16} color="#F59E0B" />{' '}
                    {isTr ? 'Acil İrtibat Kişileri' : 'Emergency Contacts'}
                  </Text>
                  {medicalId.emergencyContacts.length > 0 ? (
                    medicalId.emergencyContacts.map(contact => (
                      <View
                        key={contact.id}
                        style={[
                          styles.contactRow,
                          { backgroundColor: isDark ? 'rgba(30, 41, 59, 0.5)' : '#F1F5F9' },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.contactName, { color: colors.text }]}>
                            {contact.name} ({contact.relationship})
                          </Text>
                          <Text style={[styles.contactPhone, { color: colors.textMuted }]}>
                            {contact.phone}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.contactCallBtn}
                          onPress={() => handleCall(contact.phone)}
                          accessibilityLabel={`${contact.name} Ara`}
                        >
                          <Ionicons name="call" size={18} color={CONTACT_CALL_ON_COLOR} />
                        </TouchableOpacity>
                      </View>
                    ))
                  ) : (
                    <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                      {isTr ? 'Acil kişi eklenmedi.' : 'No emergency contacts.'}
                    </Text>
                  )}
                </View>

                {/* Tıbbi Notlar */}
                {medicalId.notes ? (
                  <View style={styles.sectionBlock}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      {isTr ? 'Tıbbi Notlar' : 'Medical Notes'}
                    </Text>
                    <Text style={[styles.notesText, { color: colors.textMuted }]}>
                      {medicalId.notes}
                    </Text>
                  </View>
                ) : null}

                {/* Düzenle Butonu */}
                <TouchableOpacity
                  style={[styles.editButton, { borderColor: colors.primary }]}
                  onPress={() => {
                    setFullName(medicalId.fullName);
                    setBirthDate(medicalId.birthDate);
                    setBloodType(medicalId.bloodType);
                    setAllergiesText(medicalId.allergies.join(', '));
                    setChronicText(medicalId.chronicConditions.join(', '));
                    setNotes(medicalId.notes);
                    setShowOnLockScreen(medicalId.showOnLockScreen);
                    setIsEditing(true);
                  }}
                >
                  <Ionicons name="create-outline" size={18} color={colors.primary} />
                  <Text style={[styles.editButtonText, { color: colors.primary }]}>
                    {isTr ? 'Kimlik Bilgilerini Düzenle' : 'Edit Medical ID'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              /* DÜZENLEME FORMU */
              <View style={styles.formContainer}>
                <Text style={[styles.formLabel, { color: colors.text }]}>
                  {isTr ? 'Ad Soyad' : 'Full Name'}
                </Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder={isTr ? 'Örn: Ahmet Yılmaz' : 'e.g. John Doe'}
                  placeholderTextColor={colors.textMuted}
                />

                <View style={styles.formLabelRow}>
                  <Text style={[styles.formLabel, { color: colors.text, marginBottom: 0 }]}>
                    {isTr ? 'Doğum Tarihi' : 'Birth Date'}
                  </Text>
                  {currentAge !== null && (
                    <View
                      style={[
                        styles.ageBadge,
                        { backgroundColor: isDark ? 'rgba(13, 148, 136, 0.2)' : '#CCFBF1' },
                      ]}
                    >
                      <Text style={[styles.ageBadgeText, { color: colors.primary }]}>
                        {currentAge} {isTr ? 'Yaşında' : 'years'}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Doğum Tarihi Seçici Kartı */}
                <View style={styles.datePickerContainer}>
                  <TouchableOpacity
                    style={[
                      styles.datePickerButton,
                      {
                        borderColor: birthDate ? colors.primary : colors.border,
                        backgroundColor: isDark ? 'rgba(30, 41, 59, 0.7)' : '#F8FAFC',
                      },
                    ]}
                    onPress={() => setShowDatePicker(true)}
                    activeOpacity={0.7}
                    accessibilityLabel={
                      isTr ? 'Doğum tarihi seçiciyi aç' : 'Open birth date picker'
                    }
                    accessibilityRole="button"
                  >
                    <View style={styles.datePickerLeft}>
                      <Ionicons
                        name="calendar"
                        size={22}
                        color={birthDate ? colors.primary : colors.textMuted}
                      />
                      <View style={{ marginLeft: 10 }}>
                        <Text
                          style={[
                            styles.datePickerValueText,
                            { color: birthDate ? colors.text : colors.textMuted },
                          ]}
                        >
                          {birthDate
                            ? formatBirthDateDisplay(birthDate, isTr)
                            : isTr
                              ? 'Tarih seçmek için dokunun'
                              : 'Tap to select date'}
                        </Text>
                        {birthDate ? (
                          <Text style={[styles.datePickerIsoText, { color: colors.textMuted }]}>
                            {birthDate}
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.datePickerRight}>
                      {birthDate ? (
                        <TouchableOpacity
                          style={styles.clearDateBtn}
                          onPress={() => setBirthDate('')}
                          accessibilityLabel={isTr ? 'Doğum tarihini temizle' : 'Clear birth date'}
                          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        >
                          <Ionicons name="close-circle" size={20} color={colors.textMuted} />
                        </TouchableOpacity>
                      ) : (
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                      )}
                    </View>
                  </TouchableOpacity>
                </View>

                <WheelDatePickerModal
                  visible={showDatePicker}
                  value={birthDate}
                  range={birthDateRange}
                  title={isTr ? 'Doğum Tarihi' : 'Birth Date'}
                  onConfirm={handleConfirmBirthDate}
                  onCancel={handleCancelBirthDate}
                />

                <Text style={[styles.formLabel, { color: colors.text }]}>
                  {isTr ? 'Kan Grubu' : 'Blood Type'}
                </Text>
                <View style={styles.bloodGrid}>
                  {BLOOD_TYPES.map(bt => {
                    const isSelected = bloodType === bt;
                    return (
                      <TouchableOpacity
                        key={bt}
                        style={[
                          styles.bloodOption,
                          {
                            backgroundColor: isSelected
                              ? '#DC2626'
                              : isDark
                                ? '#334155'
                                : '#F1F5F9',
                            borderColor: isSelected ? '#B91C1C' : isDark ? '#475569' : '#CBD5E1',
                          },
                        ]}
                        onPress={() => setBloodType(bt)}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`${bt} ${isTr ? 'kan grubu' : 'blood type'}`}
                      >
                        <Text
                          style={[
                            styles.bloodOptionText,
                            {
                              color: isSelected
                                ? EMERGENCY_ON_COLOR
                                : isDark
                                  ? '#F8FAFC'
                                  : '#1E293B',
                              fontWeight: isSelected ? '700' : '600',
                            },
                          ]}
                        >
                          {bt}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.formLabel, { color: colors.text }]}>
                  {isTr ? 'Alerjiler (Virgülle ayırınız)' : 'Allergies (comma separated)'}
                </Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  value={allergiesText}
                  onChangeText={setAllergiesText}
                  placeholder={isTr ? 'Penisilin, Arı sokması, vb.' : 'Penicillin, etc.'}
                  placeholderTextColor={colors.textMuted}
                />

                <Text style={[styles.formLabel, { color: colors.text }]}>
                  {isTr ? 'Kronik Hastalıklar (Virgülle ayırınız)' : 'Chronic Conditions'}
                </Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  value={chronicText}
                  onChangeText={setChronicText}
                  placeholder={isTr ? 'Tansiyon, Diyabet, Astım vb.' : 'Hypertension, etc.'}
                  placeholderTextColor={colors.textMuted}
                />

                <Text style={[styles.formLabel, { color: colors.text }]}>
                  {isTr ? 'Özel Tıbbi Notlar / Protez / İmplant' : 'Special Notes'}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { color: colors.text, borderColor: colors.border, minHeight: 70 },
                  ]}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  placeholder={isTr ? 'Kalp pili var, sol diz protezi vb.' : 'Pacemaker, etc.'}
                  placeholderTextColor={colors.textMuted}
                />

                {/* Acil Kişi Ekle */}
                <View
                  style={[
                    styles.addContactBlock,
                    { borderTopColor: isDark ? '#334155' : '#CBD5E1' },
                  ]}
                >
                  <Text style={[styles.formLabel, { color: colors.text, marginTop: 10 }]}>
                    {isTr ? 'Yeni Acil İrtibat Kişisi Ekle' : 'Add Emergency Contact'}
                  </Text>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                    value={newContactName}
                    onChangeText={setNewContactName}
                    placeholder={isTr ? 'Kişi Adı Soyadı' : 'Contact Name'}
                    placeholderTextColor={colors.textMuted}
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                    value={newContactRel}
                    onChangeText={setNewContactRel}
                    placeholder={isTr ? 'Yakınlık (Eşi, Oğlu, Kızı vb.)' : 'Relationship'}
                    placeholderTextColor={colors.textMuted}
                  />
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                    value={newContactPhone}
                    onChangeText={setNewContactPhone}
                    keyboardType="phone-pad"
                    placeholder="05XXXXXXXXX"
                    placeholderTextColor={colors.textMuted}
                  />
                  <TouchableOpacity style={styles.addContactBtn} onPress={handleAddContact}>
                    <Ionicons name="add-circle-outline" size={18} color={ADD_CONTACT_ON_COLOR} />
                    <Text style={[styles.addContactBtnText, { color: ADD_CONTACT_ON_COLOR }]}>
                      {isTr ? 'Kişiyi Ekle' : 'Add Contact'}
                    </Text>
                  </TouchableOpacity>

                  {/* Mevcut Kişiler Listesi */}
                  {medicalId.emergencyContacts.map(c => (
                    <View key={c.id} style={styles.editContactItem}>
                      <Text style={[styles.editContactText, { color: colors.text }]}>
                        {c.name} ({c.relationship}) - {c.phone}
                      </Text>
                      <TouchableOpacity
                        onPress={() => removeEmergencyContact(c.id)}
                        accessibilityLabel={`${c.name} sil`}
                        accessibilityRole="button"
                      >
                        <Ionicons name="trash-outline" size={18} color={colors.error} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>

                {/* Kilit Ekranı Açık Rıza Switch */}
                <ToggleRow
                  style={styles.switchRow}
                  value={showOnLockScreen}
                  onValueChange={setShowOnLockScreen}
                  label={isTr ? 'Kilit Ekranında Göster' : 'Show on Lock Screen'}
                  hint={
                    isTr
                      ? '112 ekiplerinin cihaz kilitliyken tıbbi kimliğinizi görmesine izin verir.'
                      : 'Allows first responders to see your ID while device is locked.'
                  }
                  trackColor={{ false: '#CBD5E1', true: '#10B981' }}
                >
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={[styles.switchLabel, { color: colors.text }]}>
                      {isTr ? 'Kilit Ekranında Göster' : 'Show on Lock Screen'}
                    </Text>
                    <Text style={[styles.switchSub, { color: colors.textMuted }]}>
                      {isTr
                        ? '112 ekiplerinin cihaz kilitliyken tıbbi kimliğinizi görmesine izin verir.'
                        : 'Allows first responders to see your ID while device is locked.'}
                    </Text>
                  </View>
                </ToggleRow>

                {/* Kaydet & İptal Butonları */}
                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[styles.cancelBtn, { borderColor: colors.border }]}
                    onPress={() => setIsEditing(false)}
                  >
                    <Text style={[styles.cancelBtnText, { color: colors.textMuted }]}>
                      {isTr ? 'İptal' : 'Cancel'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={SAVE_ON_COLOR} />
                    <Text style={[styles.saveBtnText, { color: SAVE_ON_COLOR }]}>
                      {isTr ? 'Kaydet' : 'Save'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxHeight: '88%',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)',
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  emergencyIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: EMERGENCY_FILL,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
  },
  // Dokunma alanı 48x48 (şeffaf); görünen daire 32x32 kalır.
  closeButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
  },
  call112Button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: EMERGENCY_FILL,
    borderRadius: 14,
    paddingVertical: 14,
    marginBottom: 16,
    shadowColor: EMERGENCY_FILL,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  call112Text: {
    color: EMERGENCY_ON_COLOR,
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '800',
    marginLeft: 8,
    letterSpacing: 0.5,
  },
  infoBlock: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameText: {
    fontSize: 18,
    fontWeight: '800',
  },
  metaText: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 4,
  },
  bloodBadge: {
    backgroundColor: EMERGENCY_FILL,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
    minWidth: 64,
  },
  bloodBadgeLabel: {
    color: EMERGENCY_ON_COLOR,
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  bloodBadgeValue: {
    color: EMERGENCY_ON_COLOR,
    fontSize: 20,
    fontWeight: '900',
  },
  sectionBlock: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  allergyTag: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#EF4444',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  allergyTagText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  chronicTag: {
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderColor: '#3B82F6',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chronicTagText: {
    color: '#2563EB',
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  medRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 6,
  },
  medName: {
    fontSize: 14,
    fontWeight: '700',
  },
  medDose: {
    fontSize: MIN_FONT_SIZE,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '700',
  },
  contactPhone: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  contactCallBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginLeft: 8,
    backgroundColor: CONTACT_CALL_FILL,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: MIN_FONT_SIZE,
    fontStyle: 'italic',
  },
  notesText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 21,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 12,
    marginTop: 10,
    marginBottom: 20,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 6,
  },
  formContainer: {
    paddingBottom: 20,
  },
  formLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 48,
    fontSize: MIN_FONT_SIZE,
    marginBottom: 8,
  },
  bloodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  bloodOption: {
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodOptionText: {
    fontSize: 14,
    letterSpacing: 0.3,
  },
  addContactBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#CBD5E1',
    marginTop: 10,
    paddingTop: 10,
  },
  addContactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ADD_CONTACT_FILL,
    borderRadius: 8,
    minHeight: 48,
    paddingVertical: 8,
    marginBottom: 10,
  },
  addContactBtnText: {
    flexShrink: 1,
    fontWeight: '600',
    marginLeft: 4,
    fontSize: MIN_FONT_SIZE,
  },
  editContactItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  editContactText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 14,
    // Tüm satır dokunulabilir (ToggleRow): 48dp tabanı.
    minHeight: MIN_TOUCH_TARGET,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 2,
    backgroundColor: SAVE_FILL,
    borderRadius: 10,
    minHeight: 48,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 6,
  },
  formLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    marginTop: 12,
  },
  ageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ageBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  datePickerContainer: {
    marginBottom: 8,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
  },
  datePickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  datePickerValueText: {
    fontSize: 15,
    fontWeight: '600',
  },
  datePickerIsoText: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  datePickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  clearDateBtn: {
    padding: 4,
  },
});
