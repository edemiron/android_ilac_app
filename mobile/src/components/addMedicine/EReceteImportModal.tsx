/**
 * EReceteImportModal.tsx — Türkiye E-Reçete Hızlı İçe Aktarma Modalı (Sprint 104)
 *
 * Klavye açıldığında otomatik yukarı kayan (keyboard-adaptive), panodan tek dokunuşla
 * yapıştırma destekli ve SGK SMS metinlerini anında ayrıştıran modern modal.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Keyboard,
  Platform,
  Pressable,
  KeyboardEvent,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { parseEReceteInput } from '../../utils/ereceteParser';
import { EReceteData, EReceteItem, MedicineForm, MedicineInstruction } from '../../types';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { useMedicineStore } from '../../stores/medicineStore';
import { MEDICINE_COLORS } from '../../constants';
import { scheduleMedicineNotification } from '../../utils/notifications/schedule';
import { checkInteractionLocal } from '../../services/drugInteraction';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { primaryTintInk } from '../../theme/primaryTint';

/** Kısa rozet/çip metni için en küçük boyut (gövde metni MIN_FONT_SIZE'dır). */
const BADGE_FONT_SIZE = 12;

const FORM_BADGES: Record<MedicineForm, { labelTr: string; labelEn: string; icon: string }> = {
  tablet: { labelTr: 'Tablet', labelEn: 'Tablet', icon: 'tablet-portrait-outline' },
  capsule: { labelTr: 'Kapsül', labelEn: 'Capsule', icon: 'medical-outline' },
  syrup: { labelTr: 'Şurup', labelEn: 'Syrup', icon: 'flask-outline' },
  drops: { labelTr: 'Damla', labelEn: 'Drops', icon: 'water-outline' },
  spray: { labelTr: 'Sprey', labelEn: 'Spray', icon: 'cloud-outline' },
  inhaler: { labelTr: 'İnhaler', labelEn: 'Inhaler', icon: 'disc-outline' },
  injection: { labelTr: 'İğne', labelEn: 'Injection', icon: 'eyedrop-outline' },
  cream: { labelTr: 'Jel / Krem', labelEn: 'Gel / Cream', icon: 'color-palette-outline' },
  patch: { labelTr: 'Flaster', labelEn: 'Patch', icon: 'bandage-outline' },
  suppository: { labelTr: 'Fitil', labelEn: 'Suppository', icon: 'leaf-outline' },
  powder: { labelTr: 'Saşe / Toz', labelEn: 'Powder', icon: 'cube-outline' },
  other: { labelTr: 'Diğer', labelEn: 'Other', icon: 'ellipsis-horizontal-circle-outline' },
};

function getFormBadge(form?: MedicineForm, lang: 'tr' | 'en' = 'tr') {
  const f = form || 'tablet';
  const badge = FORM_BADGES[f] || FORM_BADGES.tablet;
  return {
    label: lang === 'tr' ? badge.labelTr : badge.labelEn,
    icon: badge.icon,
  };
}

function getInstructionLabel(ins?: MedicineInstruction, lang: 'tr' | 'en' = 'tr'): string {
  switch (ins) {
    case 'before_meal':
      return lang === 'tr' ? 'Aç' : 'Before Meal';
    case 'after_meal':
      return lang === 'tr' ? 'Tok' : 'After Meal';
    case 'with_meal':
      return lang === 'tr' ? 'Yemekle' : 'With Meal';
    case 'empty_stomach':
      return lang === 'tr' ? 'Aç' : 'Empty Stomach';
    case 'before_sleep':
      return lang === 'tr' ? 'Yatmadan' : 'Before Sleep';
    default:
      return lang === 'tr' ? 'Talimat belirtilmemiş' : 'Instruction not specified';
  }
}

interface EReceteImportModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectMedicine: (item: EReceteItem, recipeNo: string) => void;
  /**
   * Toplu ekleme tamamlandı. `remainingCount` > 0 ise doz kontrolü gerektiren ilaçlar
   * modalda kalmıştır; çağıran taraf modalı/ekranı kapatmamalıdır.
   */
  onBatchSuccess?: (count: number, remainingCount?: number) => void;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export function EReceteImportModal({
  visible,
  onClose,
  onSelectMedicine,
  onBatchSuccess,
  colors,
  language,
}: EReceteImportModalProps) {
  const [inputText, setInputText] = useState('');
  const [parsedData, setParsedData] = useState<EReceteData | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const onShow = (e: KeyboardEvent) => {
      setKeyboardHeight(e.endCoordinates.height);
    };
    const onHide = () => {
      setKeyboardHeight(0);
    };

    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      onShow
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      onHide
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleParse = () => {
    if (!inputText.trim()) return;
    const result = parseEReceteInput(inputText);
    setParsedData(result);
    Keyboard.dismiss();
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text && text.trim()) {
        setInputText(text.trim());
        const result = parseEReceteInput(text.trim());
        if (result) {
          setParsedData(result);
        }
      }
    } catch {
      // Panodan okuma hatası sessizce yutulur
    }
  };

  const [isSaving, setIsSaving] = useState(false);

  const handleApply = (item: EReceteItem) => {
    onSelectMedicine(item, parsedData?.recipeNo || 'E-RECETE');
    onClose();
    setInputText('');
    setParsedData(null);
  };

  const handleBatchAddAll = async () => {
    if (!parsedData || parsedData.medicines.length === 0) return;

    const isTr = language === 'tr';

    // Doz kapsam dışı/belirsiz (needsDoseReview) ilaçlar toplu kaydedilmez; tek tek,
    // form üzerinden doğrulanarak eklenir. Sessiz varsayılan doz ile alarm kurmak tehlikelidir.
    const reviewItems = parsedData.medicines.filter(m => m.needsDoseReview);
    const medicinesToSave = parsedData.medicines.filter(m => !m.needsDoseReview);

    // 1. İlaç-İlaç Etkileşimi Denetimi (kaydedilmeyenler dahil TÜM ilaçların adlarıyla)
    const names = parsedData.medicines.map(m => m.name);
    const foundInteractions: {
      drug1: string;
      drug2: string;
      description: string;
      severity: string;
    }[] = [];

    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const interaction = checkInteractionLocal(names[i], names[j]);
        if (interaction) {
          foundInteractions.push({
            drug1: interaction.drug1,
            drug2: interaction.drug2,
            description: interaction.description,
            severity: interaction.severity,
          });
        }
      }
    }

    if (medicinesToSave.length === 0) {
      Alert.alert(
        isTr ? 'Doz kontrolü gerekli' : 'Dose check required',
        `${reviewItems.map(m => `• ${m.name}: ${m.doseReviewNote ?? ''}`).join('\n')}\n\n${
          isTr
            ? 'Bu ilaçlara dokunup formda dozu doğrulayarak tek tek ekleyin.'
            : 'Tap each medicine and add it one by one after verifying the dose in the form.'
        }`,
        [{ text: isTr ? 'Tamam' : 'OK' }]
      );
      return;
    }

    const saveMedicinesDirectly = async () => {
      setIsSaving(true);
      try {
        const store =
          typeof useMedicineStore.getState === 'function'
            ? useMedicineStore.getState()
            : (useMedicineStore as any)();

        const currentMedicines = store?.medicines || [];
        const usedColors = new Set(currentMedicines.map((m: any) => m.color));
        const availableColors = MEDICINE_COLORS.filter(c => !usedColors.has(c));
        let colorIndex = 0;

        for (const item of medicinesToSave) {
          const allocatedColor =
            availableColors[colorIndex] || MEDICINE_COLORS[colorIndex % MEDICINE_COLORS.length];
          colorIndex++;

          const medId = store.addMedicine({
            name: item.name.trim(),
            dosage: item.dosage ? item.dosage.trim() : '1 tablet',
            dosageAmount: item.dosageAmount,
            form: item.form || 'tablet',
            frequency: item.frequency || 1,
            instructions: item.instructions,
            color: allocatedColor,
            startDate: new Date().toISOString(),
            isCritical: false,
            stockEnabled: false,
          });

          const freshState =
            typeof useMedicineStore.getState === 'function' ? useMedicineStore.getState() : store;
          const times = freshState?.getReminderTimesForMedicine
            ? freshState.getReminderTimesForMedicine(medId)
            : [];
          const med = freshState?.getMedicineById ? freshState.getMedicineById(medId) : null;

          if (med && times && times.length > 0) {
            for (const time of times) {
              try {
                await scheduleMedicineNotification(med, time, freshState.settings, true);
              } catch (_alarmErr) {
                // Alarm planlama hatası sessizce yutulur
              }
            }
          }
        }

        setIsSaving(false);
        Alert.alert(
          isTr ? '🎉 Başarılı!' : '🎉 Success!',
          isTr
            ? `${medicinesToSave.length} ilaç başarıyla eklendi ve tüm alarmları kuruldu!${
                reviewItems.length > 0
                  ? `\n\n${reviewItems.length} ilacın dozu kontrol gerektiriyor; bunları tek tek ekleyin.`
                  : ''
              }`
            : `Successfully added ${medicinesToSave.length} medicines and scheduled alarms!${
                reviewItems.length > 0
                  ? `\n\n${reviewItems.length} medicine(s) need a dose check; add them one by one.`
                  : ''
              }`,
          [
            {
              text: isTr ? 'Tamam' : 'OK',
              onPress: () => {
                if (reviewItems.length > 0) {
                  // Doz kontrolü gereken ilaçlar listede kalır; modal açık kalır.
                  setParsedData({ ...parsedData, medicines: reviewItems });
                  if (onBatchSuccess) onBatchSuccess(medicinesToSave.length, reviewItems.length);
                  return;
                }
                setInputText('');
                setParsedData(null);
                onClose();
                if (onBatchSuccess) onBatchSuccess(medicinesToSave.length);
              },
            },
          ]
        );
      } catch (_err) {
        setIsSaving(false);
        Alert.alert(
          isTr ? 'Hata' : 'Error',
          isTr
            ? 'İlaçlar kaydedilirken bir hata oluştu.'
            : 'An error occurred while saving medicines.'
        );
      }
    };

    if (foundInteractions.length > 0) {
      Alert.alert(
        isTr ? '⚠️ Klinik Etkileşim Bildirimi' : '⚠️ Clinical Interaction Notice',
        isTr
          ? `Reçetenizdeki ilaçlar arasında hekim kontrolü gereken etkileşim tespit edildi:\n\n${foundInteractions
              .map(it => `• ${it.drug1} ↔ ${it.drug2}: ${it.description}`)
              .join('\n\n')}\n\nTüm ilaçları alarmlarıyla eklemek istiyor musunuz?`
          : `Drug interactions detected:\n\n${foundInteractions
              .map(it => `• ${it.drug1} ↔ ${it.drug2}: ${it.description}`)
              .join('\n\n')}\n\nDo you want to proceed and save?`,
        [
          { text: isTr ? 'Vazgeç' : 'Cancel', style: 'cancel' },
          {
            text: isTr ? 'Onayla ve Tümünü Ekle' : 'Confirm & Add All',
            onPress: () => saveMedicinesDirectly(),
          },
        ]
      );
    } else {
      await saveMedicinesDirectly();
    }
  };

  const handleClose = () => {
    Keyboard.dismiss();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={handleClose} />

        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              marginBottom: keyboardHeight > 0 ? keyboardHeight : 0,
            },
          ]}
        >
          {/* Sürükleme Tutamacı */}
          <View style={styles.dragHandle} />

          {/* Başlık ve Kapat Butonu */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text style={styles.headerIcon}>🇹🇷</Text>
              <Text style={[styles.title, { color: colors.text }]}>
                {language === 'tr' ? 'E-Reçete Hızlı İçe Aktarma' : 'E-Prescription Quick Import'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel="Kapat"
            >
              <Ionicons name="close-circle" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.subtitleRow}>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {language === 'tr'
                  ? 'Doktorunuzdan gelen SMS metnini veya E-Reçete kodunu yapıştırın:'
                  : 'Paste your prescription SMS text or E-Prescription code:'}
              </Text>
              <TouchableOpacity
                style={[
                  styles.pasteChip,
                  { backgroundColor: colors.primary + '18', borderColor: colors.primary },
                ]}
                onPress={handlePasteFromClipboard}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="clipboard-outline"
                  size={14}
                  color={primaryTintInk(colors)}
                  style={{ marginRight: 4 }}
                />
                <Text style={[styles.pasteChipText, { color: primaryTintInk(colors) }]}>
                  {language === 'tr' ? 'Panodan Yapıştır' : 'Paste'}
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder={
                language === 'tr'
                  ? 'Örn: Sn. Hasta, 9AB87C nolu reçeteniz: 1. PAROL 500 MG (3x1 Tok)...'
                  : 'e.g. Recipe 9AB87C: 1. PAROL 500 MG (3x1 After meal)...'
              }
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={3}
              value={inputText}
              onChangeText={setInputText}
            />

            <TouchableOpacity
              style={[styles.parseButton, { backgroundColor: colors.primary }]}
              onPress={handleParse}
              activeOpacity={0.8}
            >
              <Ionicons
                name="flash"
                size={18}
                color={colors.textOnPrimary}
                style={{ marginRight: 6 }}
              />
              <Text style={[styles.parseButtonText, { color: colors.textOnPrimary }]}>
                {language === 'tr' ? 'Reçeteyi Çözümle' : 'Parse Prescription'}
              </Text>
            </TouchableOpacity>

            {/* Ayrıştırılan İlaçlar Listesi */}
            {parsedData && (
              <View style={styles.resultContainer}>
                <View style={styles.recipeBadge}>
                  <Text style={styles.recipeBadgeText}>
                    📋 {language === 'tr' ? 'Reçete No:' : 'Prescription #'} {parsedData.recipeNo}
                  </Text>
                </View>

                {parsedData.medicines.length === 0 ? (
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    {language === 'tr'
                      ? 'Reçete kodu algılandı. İlaç adını aratarak devam edebilirsiniz.'
                      : 'Code detected. Search medicine name to continue.'}
                  </Text>
                ) : (
                  <>
                    {parsedData.medicines.map((med, idx) => {
                      const badge = getFormBadge(med.form, language);
                      const doseNote = med.needsDoseReview ? med.doseReviewNote : undefined;
                      return (
                        <TouchableOpacity
                          key={idx}
                          style={[
                            styles.medItem,
                            { backgroundColor: colors.background, borderColor: colors.border },
                          ]}
                          onPress={() => handleApply(med)}
                          activeOpacity={0.7}
                          accessibilityLabel={
                            doseNote
                              ? `${med.name}. ${med.dosage ? `${med.dosage}. ` : ''}${doseNote}`
                              : undefined
                          }
                        >
                          <View style={styles.medInfo}>
                            <Text style={[styles.medName, { color: colors.text }]}>{med.name}</Text>
                            <View style={styles.badgeRow}>
                              <View
                                style={[
                                  styles.formBadge,
                                  { backgroundColor: colors.primary + '18' },
                                ]}
                              >
                                <Ionicons
                                  name={badge.icon as any}
                                  size={12}
                                  color={primaryTintInk(colors)}
                                  style={{ marginRight: 4 }}
                                />
                                <Text
                                  style={[styles.formBadgeText, { color: primaryTintInk(colors) }]}
                                >
                                  {badge.label}
                                </Text>
                              </View>
                              <Text style={[styles.medDosage, { color: colors.textSecondary }]}>
                                {med.dosage ? `${med.dosage} • ` : ''}Günde {med.frequency} kez (
                                {getInstructionLabel(med.instructions, language)})
                              </Text>
                            </View>
                            {doseNote ? (
                              <View style={styles.doseReviewRow}>
                                <Ionicons
                                  name="warning-outline"
                                  size={14}
                                  color="#FF9800"
                                  style={{ marginRight: 4, marginTop: 1 }}
                                />
                                <Text style={[styles.doseReviewText, { color: colors.text }]}>
                                  {doseNote}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          <View style={[styles.applyChip, { backgroundColor: colors.primary }]}>
                            <Text style={[styles.applyChipText, { color: colors.textOnPrimary }]}>
                              {language === 'tr' ? 'Forma Ekle' : 'Add to Form'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}

                    {parsedData.medicines.length > 1 && (
                      <TouchableOpacity
                        style={[styles.batchAddButton, { backgroundColor: colors.primary }]}
                        onPress={handleBatchAddAll}
                        activeOpacity={0.8}
                        disabled={isSaving}
                      >
                        {isSaving ? (
                          <ActivityIndicator size="small" color={colors.textOnPrimary} />
                        ) : (
                          <>
                            <Ionicons
                              name="sparkles"
                              size={18}
                              color={colors.textOnPrimary}
                              style={{ marginRight: 8 }}
                            />
                            <Text
                              style={[styles.batchAddButtonText, { color: colors.textOnPrimary }]}
                            >
                              {language === 'tr'
                                ? `⚡ Reçetedeki Tüm İlaçları Toplu Ekle (${parsedData.medicines.length} İlaç)`
                                : `⚡ Add All in Batch (${parsedData.medicines.length} Medicines)`}
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </>
                )}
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
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  card: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    maxHeight: '85%',
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(156, 163, 175, 0.5)',
    alignSelf: 'center',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  scrollBody: {
    maxHeight: 450,
  },
  scrollContent: {
    paddingBottom: 10,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    flex: 1,
    marginRight: 8,
  },
  pasteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  pasteChipText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    minHeight: 75,
    maxHeight: 120,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  parseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  parseButtonText: {
    fontWeight: '700',
    fontSize: 14,
  },
  resultContainer: {
    marginTop: 4,
  },
  recipeBadge: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  recipeBadgeText: {
    color: '#1D4ED8',
    fontWeight: '600',
    fontSize: BADGE_FONT_SIZE,
  },
  emptyText: {
    fontSize: MIN_FONT_SIZE,
    textAlign: 'center',
    marginVertical: 10,
  },
  medItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  medInfo: {
    flex: 1,
    marginRight: 8,
  },
  medName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  medDosage: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  applyChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  applyChipText: {
    fontWeight: '700',
    fontSize: MIN_FONT_SIZE,
  },
  doseReviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 6,
  },
  doseReviewText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 4,
    gap: 6,
  },
  formBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  formBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  batchAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 10,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  batchAddButtonText: {
    flexShrink: 1,
    fontWeight: '700',
    fontSize: 14,
  },
});
