/**
 * MedicalIdModal.tsx — Acil Durum Tıbbi Kimlik Kartı Modalı (ICE - In Case of Emergency)
 *
 * 112 Acil hekim ve paramedikler için hastanın kan grubu, alerjileri,
 * kronik rahatsızlıkları, hayati ilaçları ve acil irtibat kişilerini görüntüler (v2.0.0).
 */

import { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Linking,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { format, parse, isValid, differenceInYears } from 'date-fns';
import { tr, enUS } from 'date-fns/locale';
import { AppModal } from '../common/AppModal';
import { useMedicalIdStore, BloodType } from '../../stores/medicalIdStore';
import { useMedicineStore } from '../../stores/medicineStore';
import { useScreenSecurity } from '../../utils/security';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, type ThemeColors } from '../../contexts/ThemeContext';
import { WheelDatePickerModal } from '../common/wheel';
import { getLocalDateKey } from '../../domain/doseLog';
import { isoToParts } from '../../domain/dateParts';
import { MAX_AGE_YEARS } from '../../domain/wheelDateModel';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { pickOnColor } from '../../theme/contrast';
import { getMenuColors, MENU } from '../../theme/menu';
import { layout, spacing } from '../../theme/tokens';
import { ClinicalButton } from '../common/ClinicalButton';
import { Chip } from '../common/Chip';
import { HeaderIconButton } from '../common/HeaderIconButton';
import { useAlert } from '../../contexts/AlertContext';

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
  /** Eski çağrı imzası için korunur; renkler artık bağlamdan (useTheme) gelir. */
  colors?: ThemeColors;
  isDark?: boolean;
  language: 'tr' | 'en';
}

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-'];

export function MedicalIdModal({ visible, onClose, language }: MedicalIdModalProps) {
  const isTr = language === 'tr';
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12) + 12;
  const onDanger = pickOnColor(menu.danger);

  // KVKK Kalkanı: Tıbbi acil kimlik kartı açıkken ekran görüntüsü ve Recents sızıntısını önle
  useScreenSecurity(visible);

  const medicalId = useMedicalIdStore(s => s.data);
  const updateMedicalId = useMedicalIdStore(s => s.updateMedicalId);
  const addEmergencyContact = useMedicalIdStore(s => s.addEmergencyContact);
  const removeEmergencyContact = useMedicalIdStore(s => s.removeEmergencyContact);

  const { showAlert } = useAlert();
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
    });
    setIsEditing(false);
  };

  const handleAddContact = () => {
    if (!newContactName.trim() || !newContactPhone.trim()) {
      showAlert({
        type: 'warning',
        title: isTr ? 'Eksik Bilgi' : 'Missing Info',
        message: isTr
          ? 'Lütfen kişi adı ve telefon numarasını giriniz.'
          : 'Please enter contact name and phone number.',
      });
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
      showAlert({
        type: 'error',
        title: isTr ? 'Hata' : 'Error',
        message: isTr ? 'Arama başlatılamadı.' : 'Could not make call.',
      });
    });
  };

  const handleCall112 = () => {
    Linking.openURL('tel:112').catch(() => {
      showAlert({
        type: 'error',
        title: isTr ? 'Hata' : 'Error',
        message: isTr ? '112 aranamadı.' : 'Could not dial 112.',
      });
    });
  };

  return (
    <>
      {/*
       * Kabuk elle: ModalSheet arka plana dokununca kapanır; düzenleme formunda yazılanlar yanlışlıkla
       * kaybolmasın diye bu pencere yalnız Kapat düğmesi ve geri tuşuyla kapanır. Görünüm ModalSheet
       * ile aynı ölçüde: alttan sheet, üst köşe 24, tutamaç.
       */}
      <AppModal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <View style={styles.overlay}>
          <View
            style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: bottomPadding }]}
          >
            <View style={[styles.handle, { backgroundColor: menu.outline }]} />

            {/* Başlık barı */}
            <View style={styles.header}>
              <View style={styles.titleCol}>
                <Text style={[styles.title, { color: menu.label }]} accessibilityRole="header">
                  {isTr ? 'Acil tıbbi kimlik kartı' : 'Emergency medical ID'}
                </Text>
                <Text style={[styles.subtitle, { color: menu.secondaryText }]}>
                  {isTr ? 'ICE — In case of emergency' : 'ICE — Medical profile'}
                </Text>
              </View>
              <HeaderIconButton
                icon="close"
                onPress={onClose}
                accessibilityLabel={isTr ? 'Kapat' : 'Close'}
              />
            </View>

            <ScrollView
              style={styles.content}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* 112 acil arama: dolgulu danger */}
              <ClinicalButton
                title={isTr ? '112 acil çağrı yap' : 'Call 112 emergency'}
                icon="call"
                variant="danger"
                fullWidth
                onPress={handleCall112}
                style={styles.call112Button}
              />

              {!isEditing ? (
                <>
                  {/* Temel profil */}
                  <View style={[styles.infoBlock, { backgroundColor: menu.tray }]}>
                    <View style={styles.profileRow}>
                      <View style={styles.profileText}>
                        <Text style={[styles.nameText, { color: menu.label }]}>
                          {medicalId.fullName || (isTr ? 'İsim girilmedi' : 'Name not set')}
                        </Text>
                        <Text style={[styles.metaText, { color: menu.secondaryText }]}>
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

                      {/* Kan grubu: acil bilgi, danger dolgusu */}
                      <View style={[styles.bloodBadge, { backgroundColor: menu.danger }]}>
                        <Text style={[styles.bloodBadgeLabel, { color: onDanger }]}>
                          {isTr ? 'Kan grubu' : 'Blood type'}
                        </Text>
                        <Text style={[styles.bloodBadgeValue, { color: onDanger }]}>
                          {medicalId.bloodType !== 'unknown' ? medicalId.bloodType : '?'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Alerjiler */}
                  <View style={styles.sectionBlock}>
                    <SectionTitle icon="warning-outline" label={isTr ? 'Alerjiler' : 'Allergies'} />
                    {medicalId.allergies.length > 0 ? (
                      <View style={styles.tagContainer}>
                        {medicalId.allergies.map((allergy, idx) => (
                          <View key={idx} style={[styles.tag, { borderColor: menu.danger }]}>
                            <Text style={[styles.tagText, { color: menu.danger }]}>{allergy}</Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <Text style={[styles.emptyText, { color: menu.secondaryText }]}>
                        {isTr ? 'Kayıtlı alerji bulunmuyor.' : 'No recorded allergies.'}
                      </Text>
                    )}
                  </View>

                  {/* Kronik rahatsızlıklar */}
                  <View style={styles.sectionBlock}>
                    <SectionTitle
                      icon="fitness-outline"
                      label={isTr ? 'Kronik hastalıklar' : 'Chronic conditions'}
                    />
                    {medicalId.chronicConditions.length > 0 ? (
                      <View style={styles.tagContainer}>
                        {medicalId.chronicConditions.map((cond, idx) => (
                          <View
                            key={idx}
                            style={[
                              styles.tag,
                              { backgroundColor: menu.tray, borderColor: menu.tray },
                            ]}
                          >
                            <Text style={[styles.tagText, { color: menu.label }]}>{cond}</Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <Text style={[styles.emptyText, { color: menu.secondaryText }]}>
                        {isTr ? 'Kayıtlı kronik hastalık bulunmuyor.' : 'No recorded conditions.'}
                      </Text>
                    )}
                  </View>

                  {/* Aktif hayati ilaçlar */}
                  <View style={styles.sectionBlock}>
                    <SectionTitle
                      icon="medkit-outline"
                      label={isTr ? 'Kullanılan hayati ilaçlar' : 'Critical medications'}
                    />
                    {criticalMedicines.length > 0 ? (
                      criticalMedicines.map(med => (
                        <View key={med.id} style={[styles.medRow, { backgroundColor: menu.tray }]}>
                          <Text style={[styles.medName, { color: menu.label }]}>{med.name}</Text>
                          <Text style={[styles.medDose, { color: menu.secondaryText }]}>
                            {med.dosage}
                          </Text>
                        </View>
                      ))
                    ) : (
                      <Text style={[styles.emptyText, { color: menu.secondaryText }]}>
                        {isTr ? 'Hayati işaretli ilaç bulunmuyor.' : 'No critical medications.'}
                      </Text>
                    )}
                  </View>

                  {/* Acil irtibat kişileri */}
                  <View style={styles.sectionBlock}>
                    <SectionTitle
                      icon="people-outline"
                      label={isTr ? 'Acil irtibat kişileri' : 'Emergency contacts'}
                    />
                    {medicalId.emergencyContacts.length > 0 ? (
                      medicalId.emergencyContacts.map(contact => (
                        <View
                          key={contact.id}
                          style={[styles.contactRow, { backgroundColor: menu.tray }]}
                        >
                          <View style={styles.contactText}>
                            <Text style={[styles.contactName, { color: menu.label }]}>
                              {contact.name} ({contact.relationship})
                            </Text>
                            <Text style={[styles.contactPhone, { color: menu.secondaryText }]}>
                              {contact.phone}
                            </Text>
                          </View>
                          <HeaderIconButton
                            icon="call"
                            onPress={() => handleCall(contact.phone)}
                            accessibilityLabel={`${contact.name} Ara`}
                          />
                        </View>
                      ))
                    ) : (
                      <Text style={[styles.emptyText, { color: menu.secondaryText }]}>
                        {isTr ? 'Acil kişi eklenmedi.' : 'No emergency contacts.'}
                      </Text>
                    )}
                  </View>

                  {/* Tıbbi notlar */}
                  {medicalId.notes ? (
                    <View style={styles.sectionBlock}>
                      <SectionTitle
                        icon="document-text-outline"
                        label={isTr ? 'Tıbbi notlar' : 'Medical notes'}
                      />
                      <Text style={[styles.notesText, { color: menu.secondaryText }]}>
                        {medicalId.notes}
                      </Text>
                    </View>
                  ) : null}

                  {/* Düzenle */}
                  <ClinicalButton
                    title={isTr ? 'Kimlik bilgilerini düzenle' : 'Edit medical ID'}
                    icon="create-outline"
                    variant="secondary"
                    fullWidth
                    style={styles.editButton}
                    onPress={() => {
                      setFullName(medicalId.fullName);
                      setBirthDate(medicalId.birthDate);
                      setBloodType(medicalId.bloodType);
                      setAllergiesText(medicalId.allergies.join(', '));
                      setChronicText(medicalId.chronicConditions.join(', '));
                      setNotes(medicalId.notes);
                      setIsEditing(true);
                    }}
                  />
                </>
              ) : (
                /* DÜZENLEME FORMU */
                <View style={styles.formContainer}>
                  <Text style={[styles.formLabel, { color: menu.label }]}>
                    {isTr ? 'Ad soyad' : 'Full name'}
                  </Text>
                  <TextInput
                    style={[styles.input, { color: menu.label, borderColor: menu.outline }]}
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder={isTr ? 'Örn: Ahmet Yılmaz' : 'e.g. John Doe'}
                    placeholderTextColor={menu.secondaryText}
                  />

                  <View style={styles.formLabelRow}>
                    <Text style={[styles.formLabel, styles.formLabelInline, { color: menu.label }]}>
                      {isTr ? 'Doğum tarihi' : 'Birth date'}
                    </Text>
                    {currentAge !== null && (
                      <Text style={[styles.ageText, { color: menu.secondaryText }]}>
                        {currentAge} {isTr ? 'yaşında' : 'years'}
                      </Text>
                    )}
                  </View>

                  {/* Doğum tarihi seçici */}
                  <View style={styles.datePickerContainer}>
                    <TouchableOpacity
                      style={[
                        styles.datePickerButton,
                        { borderColor: menu.outline, backgroundColor: menu.tray },
                      ]}
                      onPress={() => setShowDatePicker(true)}
                      activeOpacity={0.7}
                      accessibilityLabel={
                        isTr ? 'Doğum tarihi seçiciyi aç' : 'Open birth date picker'
                      }
                      accessibilityRole="button"
                    >
                      <View style={styles.datePickerLeft}>
                        <Ionicons name="calendar-outline" size={MENU.icon.row} color={menu.icon} />
                        <View style={styles.datePickerTexts}>
                          <Text
                            style={[
                              styles.datePickerValueText,
                              { color: birthDate ? menu.label : menu.secondaryText },
                            ]}
                          >
                            {birthDate
                              ? formatBirthDateDisplay(birthDate, isTr)
                              : isTr
                                ? 'Tarih seçmek için dokunun'
                                : 'Tap to select date'}
                          </Text>
                          {birthDate ? (
                            <Text style={[styles.datePickerIsoText, { color: menu.secondaryText }]}>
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
                            accessibilityRole="button"
                            accessibilityLabel={
                              isTr ? 'Doğum tarihini temizle' : 'Clear birth date'
                            }
                          >
                            <Ionicons
                              name="close-circle-outline"
                              size={MENU.icon.row}
                              color={menu.icon}
                            />
                          </TouchableOpacity>
                        ) : (
                          <Ionicons name="chevron-forward" size={20} color={menu.icon} />
                        )}
                      </View>
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.formLabel, { color: menu.label }]}>
                    {isTr ? 'Kan grubu' : 'Blood type'}
                  </Text>
                  <View
                    style={styles.bloodGrid}
                    accessibilityRole="radiogroup"
                    accessibilityLabel={isTr ? 'Kan grubu' : 'Blood type'}
                  >
                    {BLOOD_TYPES.map(bt => (
                      <Chip
                        key={bt}
                        label={bt}
                        role="radio"
                        selected={bloodType === bt}
                        onPress={() => setBloodType(bt)}
                        accessibilityLabel={`${bt} ${isTr ? 'kan grubu' : 'blood type'}`}
                      />
                    ))}
                  </View>

                  <Text style={[styles.formLabel, { color: menu.label }]}>
                    {isTr ? 'Alerjiler (virgülle ayırınız)' : 'Allergies (comma separated)'}
                  </Text>
                  <TextInput
                    style={[styles.input, { color: menu.label, borderColor: menu.outline }]}
                    value={allergiesText}
                    onChangeText={setAllergiesText}
                    placeholder={isTr ? 'Penisilin, Arı sokması, vb.' : 'Penicillin, etc.'}
                    placeholderTextColor={menu.secondaryText}
                  />

                  <Text style={[styles.formLabel, { color: menu.label }]}>
                    {isTr ? 'Kronik hastalıklar (virgülle ayırınız)' : 'Chronic conditions'}
                  </Text>
                  <TextInput
                    style={[styles.input, { color: menu.label, borderColor: menu.outline }]}
                    value={chronicText}
                    onChangeText={setChronicText}
                    placeholder={isTr ? 'Tansiyon, Diyabet, Astım vb.' : 'Hypertension, etc.'}
                    placeholderTextColor={menu.secondaryText}
                  />

                  <Text style={[styles.formLabel, { color: menu.label }]}>
                    {isTr ? 'Özel tıbbi notlar, protez, implant' : 'Special notes'}
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      styles.notesInput,
                      { color: menu.label, borderColor: menu.outline },
                    ]}
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    placeholder={isTr ? 'Kalp pili var, sol diz protezi vb.' : 'Pacemaker, etc.'}
                    placeholderTextColor={menu.secondaryText}
                  />

                  {/* Acil kişi ekle */}
                  <View style={[styles.addContactBlock, { borderTopColor: menu.hairline }]}>
                    <Text style={[styles.formLabel, styles.addContactTitle, { color: menu.label }]}>
                      {isTr ? 'Yeni acil irtibat kişisi ekle' : 'Add emergency contact'}
                    </Text>
                    <TextInput
                      style={[styles.input, { color: menu.label, borderColor: menu.outline }]}
                      value={newContactName}
                      onChangeText={setNewContactName}
                      placeholder={isTr ? 'Kişi adı soyadı' : 'Contact name'}
                      placeholderTextColor={menu.secondaryText}
                    />
                    <TextInput
                      style={[styles.input, { color: menu.label, borderColor: menu.outline }]}
                      value={newContactRel}
                      onChangeText={setNewContactRel}
                      placeholder={isTr ? 'Yakınlık (Eşi, Oğlu, Kızı vb.)' : 'Relationship'}
                      placeholderTextColor={menu.secondaryText}
                    />
                    <TextInput
                      style={[styles.input, { color: menu.label, borderColor: menu.outline }]}
                      value={newContactPhone}
                      onChangeText={setNewContactPhone}
                      keyboardType="phone-pad"
                      placeholder="05XXXXXXXXX"
                      placeholderTextColor={menu.secondaryText}
                    />
                    <ClinicalButton
                      title={isTr ? 'Kişiyi ekle' : 'Add contact'}
                      icon="add-circle-outline"
                      variant="secondary"
                      fullWidth
                      style={styles.addContactBtn}
                      onPress={handleAddContact}
                    />

                    {/* Mevcut kişiler listesi */}
                    {medicalId.emergencyContacts.map(c => (
                      <View key={c.id} style={styles.editContactItem}>
                        <Text style={[styles.editContactText, { color: menu.label }]}>
                          {c.name} ({c.relationship}) - {c.phone}
                        </Text>
                        <HeaderIconButton
                          icon="trash-outline"
                          tone="danger"
                          onPress={() => removeEmergencyContact(c.id)}
                          accessibilityLabel={`${c.name} sil`}
                        />
                      </View>
                    ))}
                  </View>

                  {/* Kart kilit ekranına yazılmaz: acil durumda yanlış güvence verme */}
                  <Text style={[styles.lockScreenNote, { color: menu.secondaryText }]}>
                    {isTr
                      ? 'Bu kart telefon kilitliyken görünmez. 112 ekiplerinin görebilmesi için bilgilerinizi telefonunuzun kendi acil durum bilgilerine de ekleyin.'
                      : "This card is not visible while your phone is locked. To let first responders see it, also add your details to your phone's own emergency information."}
                  </Text>

                  {/* İptal ve kaydet */}
                  <View style={styles.buttonRow}>
                    <ClinicalButton
                      title={isTr ? 'İptal' : 'Cancel'}
                      variant="secondary"
                      style={styles.cancelBtn}
                      onPress={() => setIsEditing(false)}
                    />
                    <ClinicalButton
                      title={isTr ? 'Kaydet' : 'Save'}
                      icon="checkmark-circle-outline"
                      variant="primary"
                      style={styles.saveBtn}
                      onPress={handleSave}
                    />
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </AppModal>
      {/* Kartın içinde değil: uygulama kilitlenince kartın içi kaldırılır, seçilen tarih kaybolurdu. */}
      <WheelDatePickerModal
        visible={visible && showDatePicker}
        value={birthDate}
        range={birthDateRange}
        title={isTr ? 'Doğum Tarihi' : 'Birth Date'}
        onConfirm={handleConfirmBirthDate}
        onCancel={handleCancelBirthDate}
      />
    </>
  );
}

/** Bölüm başlığı: tek tonlu ikon + cümle düzeninde başlık (ekran okuyucuda başlık rolü). */
function SectionTitle({ icon, label }: { icon: string; label: string }) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  return (
    <View style={styles.sectionTitleRow}>
      <Ionicons name={icon as never} size={MENU.icon.row} color={menu.icon} />
      <Text style={[styles.sectionTitle, { color: menu.label }]} accessibilityRole="header">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: layout.readableContentMaxWidth,
    maxHeight: '88%',
    alignSelf: 'center',
    borderTopLeftRadius: MENU.radius.sheet,
    borderTopRightRadius: MENU.radius.sheet,
    paddingHorizontal: 20,
    paddingTop: spacing.md,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  content: {
    flexShrink: 1,
  },
  call112Button: {
    marginBottom: spacing.lg,
  },
  infoBlock: {
    borderRadius: MENU.radius.action,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  profileText: {
    flex: 1,
  },
  nameText: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
  },
  metaText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  bloodBadge: {
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    minWidth: 64,
  },
  bloodBadgeLabel: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '700',
  },
  bloodBadgeValue: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
  },
  sectionBlock: {
    marginBottom: spacing.lg,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tag: {
    borderWidth: 1,
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  tagText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  medRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xs,
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  medName: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '700',
  },
  medDose: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: MENU.radius.action,
    paddingLeft: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  contactText: {
    flex: 1,
  },
  contactName: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '700',
  },
  contactPhone: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  emptyText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  notesText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 21,
  },
  editButton: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  formContainer: {
    paddingBottom: spacing.xl,
  },
  formLabel: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: spacing.sm,
  },
  formLabelInline: {
    marginBottom: 0,
    marginTop: 0,
    flexShrink: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: MIN_TOUCH_TARGET,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  notesInput: {
    minHeight: 70,
  },
  bloodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  addContactBlock: {
    borderTopWidth: 1,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  addContactTitle: {
    marginTop: spacing.xs,
  },
  addContactBtn: {
    marginBottom: spacing.md,
  },
  editContactItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  editContactText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  lockScreenNote: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginVertical: spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  cancelBtn: {
    flex: 1,
  },
  saveBtn: {
    flex: 2,
  },
  formLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 6,
    marginTop: spacing.md,
  },
  ageText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  datePickerContainer: {
    marginBottom: spacing.sm,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: MIN_TOUCH_TARGET,
  },
  datePickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
  },
  datePickerTexts: {
    flex: 1,
  },
  datePickerValueText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  datePickerIsoText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  datePickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  // Temizle düğmesi: 48dp dokunma kutusu (hitSlop üst öğenin sınırında kırpılır).
  clearDateBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    margin: -spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
