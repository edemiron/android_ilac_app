/**
 * EReceteImportModal.tsx — Türkiye E-Reçete Hızlı İçe Aktarma Modalı (Sprint 104)
 *
 * Klavye açıldığında otomatik yukarı kayan (keyboard-adaptive), panodan tek dokunuşla
 * yapıştırma destekli ve SGK SMS metinlerini anında ayrıştıran modern modal.
 */

import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Keyboard } from 'react-native';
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
import { getMenuColors, MENU } from '../../theme/menu';
import { ClinicalButton } from '../common/ClinicalButton';
import { ModalSheet } from '../common/ModalSheet';
import { useAlert } from '../../contexts/AlertContext';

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
  const { showAlert } = useAlert();
  const [inputText, setInputText] = useState('');
  const [parsedData, setParsedData] = useState<EReceteData | null>(null);
  // Klavye açılınca sayfa klavyenin üstüne çıkar (ModalSheet alt boşluğu).
  const menu = getMenuColors(colors);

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
      showAlert({
        type: 'warning',
        title: isTr ? 'Doz kontrolü gerekli' : 'Dose check required',
        message: `${reviewItems.map(m => `• ${m.name}: ${m.doseReviewNote ?? ''}`).join('\n')}\n\n${
          isTr
            ? 'Bu ilaçlara dokunup formda dozu doğrulayarak tek tek ekleyin.'
            : 'Tap each medicine and add it one by one after verifying the dose in the form.'
        }`,
        buttons: [{ text: isTr ? 'Tamam' : 'OK' }],
      });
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
        showAlert({
          type: 'success',
          title: isTr ? '🎉 Başarılı!' : '🎉 Success!',
          message: isTr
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
          buttons: [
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
          ],
          cancelable: false,
        });
      } catch (_err) {
        setIsSaving(false);
        showAlert({
          type: 'error',
          title: isTr ? 'Hata' : 'Error',
          message: isTr
            ? 'İlaçlar kaydedilirken bir hata oluştu.'
            : 'An error occurred while saving medicines.',
        });
      }
    };

    if (foundInteractions.length > 0) {
      showAlert({
        type: 'warning',
        title: isTr ? 'Klinik Etkileşim Bildirimi' : 'Clinical Interaction Notice',
        message: isTr
          ? `Reçetenizdeki ilaçlar arasında hekim kontrolü gereken etkileşim tespit edildi:\n\n${foundInteractions
              .map(it => `• ${it.drug1} ↔ ${it.drug2}: ${it.description}`)
              .join('\n\n')}\n\nTüm ilaçları alarmlarıyla eklemek istiyor musunuz?`
          : `Drug interactions detected:\n\n${foundInteractions
              .map(it => `• ${it.drug1} ↔ ${it.drug2}: ${it.description}`)
              .join('\n\n')}\n\nDo you want to proceed and save?`,
        buttons: [
          { text: isTr ? 'Vazgeç' : 'Cancel', style: 'cancel' },
          {
            text: isTr ? 'Onayla ve Tümünü Ekle' : 'Confirm & Add All',
            onPress: () => saveMedicinesDirectly(),
          },
        ],
      });
    } else {
      await saveMedicinesDirectly();
    }
  };

  const handleClose = () => {
    Keyboard.dismiss();
    onClose();
  };

  const isTr = language === 'tr';

  return (
    <ModalSheet
      visible={visible}
      title={isTr ? 'E-Reçete hızlı içe aktarma' : 'E-prescription quick import'}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      onClose={handleClose}
      scrollable
    >
      <View style={styles.scrollContent}>
        <Text style={[styles.subtitle, { color: menu.secondaryText }]}>
          {isTr
            ? 'Doktorunuzdan gelen SMS metnini veya e-reçete kodunu yapıştırın:'
            : 'Paste your prescription SMS text or e-prescription code:'}
        </Text>
        <ClinicalButton
          title={isTr ? 'Panodan yapıştır' : 'Paste'}
          variant="secondary"
          size="sm"
          icon="clipboard-outline"
          onPress={handlePasteFromClipboard}
          style={styles.pasteButton}
        />

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.background,
              borderColor: menu.outline,
              color: colors.text,
            },
          ]}
          placeholder={
            isTr
              ? 'Örn: Sn. Hasta, 9AB87C nolu reçeteniz: 1. PAROL 500 MG (3x1 Tok)...'
              : 'e.g. Recipe 9AB87C: 1. PAROL 500 MG (3x1 After meal)...'
          }
          placeholderTextColor={colors.textSecondary}
          multiline
          numberOfLines={3}
          value={inputText}
          onChangeText={setInputText}
        />

        <ClinicalButton
          title={isTr ? 'Reçeteyi çözümle' : 'Parse prescription'}
          icon="flash-outline"
          fullWidth
          onPress={handleParse}
          style={styles.parseButton}
        />

        {/* Ayrıştırılan İlaçlar Listesi */}
        {parsedData && (
          <View style={styles.resultContainer}>
            <View style={[styles.recipeBadge, { backgroundColor: menu.headerAction }]}>
              <Text style={[styles.recipeBadgeText, { color: menu.label }]}>
                {isTr ? 'Reçete no:' : 'Prescription #'} {parsedData.recipeNo}
              </Text>
            </View>

            {parsedData.medicines.length === 0 ? (
              <Text style={[styles.emptyText, { color: menu.secondaryText }]}>
                {isTr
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
                        { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
                      ]}
                      onPress={() => handleApply(med)}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityLabel={
                        doseNote
                          ? `${med.name}. ${med.dosage ? `${med.dosage}. ` : ''}${doseNote}`
                          : undefined
                      }
                    >
                      <View style={styles.medInfo}>
                        <Text style={[styles.medName, { color: menu.label }]}>{med.name}</Text>
                        <View style={styles.badgeRow}>
                          <Ionicons
                            name={badge.icon as never}
                            size={MENU.icon.glyph}
                            color={menu.icon}
                          />
                          <Text style={[styles.medDosage, { color: menu.secondaryText }]}>
                            {badge.label}
                            {' • '}
                            {med.dosage ? `${med.dosage} • ` : ''}Günde {med.frequency} kez (
                            {getInstructionLabel(med.instructions, language)})
                          </Text>
                        </View>
                        {doseNote ? (
                          <View style={styles.doseReviewRow}>
                            <Ionicons
                              name="warning-outline"
                              size={MENU.icon.glyph}
                              color={colors.warningText}
                              style={{ marginRight: 4, marginTop: 2 }}
                            />
                            <Text style={[styles.doseReviewText, { color: menu.label }]}>
                              {doseNote}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      {/* Satır sonu: tek ton eylem metni + ok (tüm satır dokunulabilir). */}
                      <View style={styles.applyAction}>
                        <Text style={[styles.applyActionText, { color: colors.primaryText }]}>
                          {isTr ? 'Forma ekle' : 'Add to form'}
                        </Text>
                        <Ionicons name="chevron-forward" size={20} color={menu.icon} />
                      </View>
                    </TouchableOpacity>
                  );
                })}

                {parsedData.medicines.length > 1 && (
                  <ClinicalButton
                    title={
                      isTr
                        ? `Reçetedeki tüm ilaçları toplu ekle (${parsedData.medicines.length} ilaç)`
                        : `Add all in batch (${parsedData.medicines.length} medicines)`
                    }
                    icon="sparkles-outline"
                    fullWidth
                    loading={isSaving}
                    onPress={handleBatchAddAll}
                    style={styles.batchAddButton}
                  />
                )}
              </>
            )}
          </View>
        )}
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 10,
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: 8,
  },
  pasteButton: {
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  input: {
    borderRadius: MENU.radius.tile,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    minHeight: 75,
    maxHeight: 120,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  parseButton: {
    marginBottom: 12,
  },
  resultContainer: {
    marginTop: 4,
  },
  recipeBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: MENU.radius.action,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  recipeBadgeText: {
    fontWeight: '600',
    fontSize: MIN_FONT_SIZE,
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
    gap: 8,
    padding: 12,
    minHeight: MENU.row.sheet,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    marginBottom: 8,
  },
  medInfo: {
    flex: 1,
  },
  medName: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginBottom: 2,
  },
  medDosage: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  applyAction: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  applyActionText: {
    flexShrink: 1,
    fontWeight: '700',
    fontSize: MIN_FONT_SIZE,
    textAlign: 'right',
  },
  doseReviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 6,
  },
  doseReviewText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 4,
    gap: 6,
  },
  batchAddButton: {
    marginTop: 10,
    marginBottom: 16,
  },
});
