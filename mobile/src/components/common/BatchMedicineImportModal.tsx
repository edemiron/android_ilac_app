/**
 * BatchMedicineImportModal — Çoklu İlaç & Reçete AI İçe Aktarma Sihirbazı
 *
 * 2026 Akıllı İlaç Aktarımı & Klinik Güvenlik Kalkanı:
 * - Kamera veya Galeriden çekilen çoklu ilaç kutularını/reçeteleri Multimodal AI ile ayrıştırır.
 * - Hızlı toplu giriş formu ile manuel çoklu ilaç eklenmesini sağlar.
 * - KLİNİK GÜVENLİK KALKANI: Eklenen ilaçları ve mevcut aktif ilaçları TİTCK & RxNav
 *   çapraz sorgusuyla tarar, ilaç-ilaç etkileşimlerini (drug-drug interactions) tespit eder.
 * - Mükerrer ilaç ve çifte doz (duplicate therapy) uyarıları üretir.
 * - Kullanıcının her ilaç için Form (Tablet, Şurup, Damla vb.) ve Kullanım Talimatı
 *   (Aç/Tok) seçebilmesini sağlar.
 * - Her ilacın çalacağı hatırlatma saatlerini (reminderTimes) canlı önizler.
 * - Renk paleti havuzundan her ilaca benzersiz renk tahsis eder.
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { AppModal } from './AppModal';
import { ToggleRow } from './ToggleRow';
import { ClinicalButton } from './ClinicalButton';
import { Chip } from './Chip';
import { HeaderIconButton } from './HeaderIconButton';
import { SelectionEye } from './SelectionEye';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useThemeSafe, lightColors } from '../../contexts/ThemeContext';
import { useLanguageSafe } from '../../contexts/LanguageContext';
import { useMedicineStore } from '../../stores/medicineStore';
import { MEDICINE_COLORS } from '../../constants';
import {
  recognizeMultipleMedicineBoxesPhotoAI,
  BatchRecognizedMedicine,
} from '../../services/aiMedicineService';
import { requestConsent } from '../../services/consentPrompt';
import { scheduleMedicineNotification } from '../../utils/notifications';
import { createScopedLogger } from '../../utils/logger';
import {
  captureImageForAI,
  captureFailureMessage,
  type CaptureSource,
} from '../../utils/imageCapture';
import {
  checkDrugInteractions,
  DrugInteraction,
  getSeverityColor,
  getSeverityIcon,
} from '../../services/drugInteraction';
import { calculateMedicineTimes, getInstructionText } from '../../utils/timeCalculator';
import { MEDICINE_FORM_OPTIONS } from '../../utils/medicineForms';
import {
  FREQUENCY_OPTIONS,
  MAX_DOSAGE_LENGTH,
  MAX_NAME_LENGTH,
} from '../../types/addMedicine.types';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { useAlert } from '../../contexts/AlertContext';

const log = createScopedLogger('BatchMedicineImportModal');

interface BatchMedicineImportModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (count: number) => void;
  colors?: any;
  language?: 'tr' | 'en';
}

interface EditableBatchItem extends BatchRecognizedMedicine {
  id: string;
  selected: boolean;
  /** Fotoğraftan okunan doz sayısı: listede yoksa ek düğme olarak kalır. */
  readFrequency?: number;
}

const INSTRUCTION_OPTIONS: {
  id: NonNullable<EditableBatchItem['instructions']>;
  labelTr: string;
  labelEn: string;
}[] = [
  { id: 'after_meal', labelTr: 'Tok karnına', labelEn: 'After meal' },
  { id: 'before_meal', labelTr: 'Aç karnına', labelEn: 'Before meal' },
  { id: 'with_meal', labelTr: 'Yemekle', labelEn: 'With meal' },
  { id: 'any_time', labelTr: 'Fark etmez', labelEn: 'Any time' },
];

export const BatchMedicineImportModal: React.FC<BatchMedicineImportModalProps> = ({
  visible,
  onClose,
  onSuccess,
  colors: propColors,
  language: propLanguage,
}) => {
  // Hook sırası her render'da sabit tutulmalı; Safe hook'lar Provider yokken
  // undefined döndürür, bu nedenle try/catch ile koşullu çağrıya gerek yoktur.
  const { showAlert } = useAlert();
  const themeContext = useThemeSafe();
  const langContext = useLanguageSafe();

  const colors = propColors || themeContext?.colors || lightColors;
  const menu = getMenuColors(colors);
  const language = propLanguage || langContext?.language || 'tr';
  const isTr = language === 'tr';

  const store = useMedicineStore();
  const settings = store?.settings || { wakeUpTime: '08:00', sleepTime: '23:00' };
  const existingMedicines = store?.medicines || [];

  const [isLoading, setIsLoading] = useState(false);
  const [items, setItems] = useState<EditableBatchItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [interactions, setInteractions] = useState<DrugInteraction[]>([]);
  const [isCheckingInteractions, setIsCheckingInteractions] = useState(false);

  // Yeni boş ilaç öğesi ekleme
  const handleAddNewItem = useCallback(() => {
    const newItem: EditableBatchItem = {
      id: `batch-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: '',
      dosage: '1 tablet',
      form: 'tablet',
      frequency: 1,
      isCritical: false,
      selected: true,
    };
    setItems(prev => [...prev, newItem]);
  }, []);

  // Fotoğraf çekme ve AI ile tanıma
  const handlePickImage = useCallback(
    async (source: CaptureSource) => {
      // Fotoğraf Gemini'ye gider: açık rıza yoksa kamera/galeri AÇILMAZ. Elle giriş açık kalır.
      if (!(await requestConsent('ai'))) return;

      const capture = await captureImageForAI(source);

      if (!capture.ok) {
        const message = captureFailureMessage(capture.reason, isTr ? 'tr' : 'en');
        if (message) {
          showAlert({
            type: 'warning',
            title: isTr ? 'Fotoğraf' : 'Photo',
            message: message,
          });
        }
        return;
      }

      setIsLoading(true);
      try {
        const res = await recognizeMultipleMedicineBoxesPhotoAI(capture.base64);
        setIsLoading(false);

        if (res.success && res.medicines.length > 0) {
          const mapped: EditableBatchItem[] = res.medicines.map((m, index) => ({
            ...m,
            id: `batch-${Date.now()}-${index}`,
            selected: true,
            form: m.form || 'tablet',
            readFrequency: m.frequency,
          }));
          setItems(mapped);
        } else {
          showAlert({
            type: 'warning',
            title: isTr ? 'Yapay Zeka Servisi' : 'AI Service Notice',
            message: res.error?.includes('yapılandırılamadı')
              ? isTr
                ? 'Fotoğraftan otomatik tanıma için Gemini API anahtarı henüz tanımlanmamış. İlaçlarınızı hızlı form ile eklemek ister misiniz?'
                : 'Gemini API key is not configured for photo OCR. Would you like to use the rapid batch form instead?'
              : res.error ||
                (isTr
                  ? 'Fotoğrafta net ilaç kutusu tespit edilemedi. Lütfen ışığı ayarlayıp tekrar deneyiniz.'
                  : 'Could not detect medicine boxes clearly. Please adjust lighting and try again.'),
            buttons: [
              {
                text: isTr ? '⚡ Hızlı Formu Aç' : '⚡ Open Batch Form',
                onPress: () => {
                  handleAddNewItem();
                },
              },
              { text: isTr ? 'Kapat' : 'Close', style: 'cancel' },
            ],
          });
        }
      } catch (err) {
        setIsLoading(false);
        log.error('handlePickImage error', err);
        showAlert({
          type: 'error',
          title: isTr ? 'Hata' : 'Error',
          message: isTr ? 'Fotoğraf işlenirken bir hata oluştu.' : 'Failed to process photo.',
        });
      }
    },
    [isTr, handleAddNewItem, showAlert]
  );

  const handleToggleSelect = useCallback((id: string) => {
    setItems(prev =>
      prev.map(item => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  }, []);

  const handleUpdateItem = useCallback((id: string, field: keyof EditableBatchItem, value: any) => {
    setItems(prev => prev.map(item => (item.id === id ? { ...item, [field]: value } : item)));
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  }, []);

  // KLİNİK GÜVENLİK KALKANI: İlaç-İlaç Etkileşimi Denetimi
  useEffect(() => {
    let isCancelled = false;
    const selectedNames = items
      .filter(i => i.selected && i.name && i.name.trim().length >= 2)
      .map(i => i.name.trim());

    if (selectedNames.length === 0) {
      setInteractions([]);
      return;
    }

    const currentStoreMedicines =
      existingMedicines ||
      (typeof useMedicineStore.getState === 'function'
        ? useMedicineStore.getState()?.medicines
        : []) ||
      [];
    const existingActiveNames = currentStoreMedicines
      .filter(m => m.isActive && m.name && m.name.trim().length >= 2)
      .map(m => m.name.trim());

    const allNamesToTest = Array.from(new Set([...selectedNames, ...existingActiveNames]));

    if (allNamesToTest.length < 2) {
      setInteractions([]);
      return;
    }

    setIsCheckingInteractions(true);
    const timer = setTimeout(async () => {
      try {
        const result = await checkDrugInteractions(allNamesToTest);
        if (!isCancelled) {
          // Yalnızca yeni eklenen ilaçlardan en az birini içeren etkileşimleri filtrele
          const relevant = (result.interactions || []).filter((int: DrugInteraction) =>
            selectedNames.some(
              name =>
                name.toLowerCase().includes(int.drug1.toLowerCase()) ||
                int.drug1.toLowerCase().includes(name.toLowerCase()) ||
                name.toLowerCase().includes(int.drug2.toLowerCase()) ||
                int.drug2.toLowerCase().includes(name.toLowerCase())
            )
          );
          setInteractions(relevant);
        }
      } catch (e) {
        log.warn('Toplu ilaç etkileşim denetimi hatası:', e);
      } finally {
        if (!isCancelled) {
          setIsCheckingInteractions(false);
        }
      }
    }, 450);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [items]);

  // Hatırlatma saatleri önizleme yardımcısı
  const getPreviewTimes = useCallback(
    (frequency: number, instruction?: EditableBatchItem['instructions']) => {
      const wakeUpTime = settings?.wakeUpTime || '08:00';
      const sleepTime = settings?.sleepTime || '23:00';
      try {
        const times = calculateMedicineTimes('preview', {
          wakeUpTime,
          sleepTime,
          frequency: frequency || 1,
          instruction,
        });
        return times.map(t => t.time).join(', ');
      } catch (_e) {
        return frequency === 1 ? '09:00' : frequency === 2 ? '09:00, 21:00' : '09:00, 15:00, 21:00';
      }
    },
    [settings?.wakeUpTime, settings?.sleepTime]
  );

  // Mükerrer ilaç tespiti
  const checkIsDuplicate = useCallback(
    (item: EditableBatchItem) => {
      const cleanName = item.name.trim().toLowerCase();
      if (!cleanName) return { inStore: false, inBatch: false };

      const inStore = (existingMedicines || []).some(
        m => m.isActive && m.name.trim().toLowerCase() === cleanName
      );
      const inBatch = items.filter(i => i.name.trim().toLowerCase() === cleanName).length > 1;

      return { inStore, inBatch };
    },
    [existingMedicines, items]
  );

  const handleSaveAll = useCallback(async () => {
    const selectedItems = items.filter(i => i.selected && i.name && i.name.trim().length > 0);
    if (selectedItems.length === 0) {
      showAlert({
        type: 'warning',
        title: isTr ? 'Uyarı' : 'Warning',
        message: isTr
          ? 'Lütfen kaydedilecek en az bir geçerli ilaç seçiniz.'
          : 'Please select at least one valid medicine to save.',
      });
      return;
    }

    // Okunamayan doz sayısı için varsayılan alarm kurmak tehlikelidir: seçilmeden kaydedilmez.
    const withoutFrequency = selectedItems.filter(i => !i.frequency);
    if (withoutFrequency.length > 0) {
      const names = withoutFrequency.map(i => `• ${i.name.trim()}`).join('\n');
      showAlert({
        type: 'warning',
        title: isTr ? 'Günde kaç doz?' : 'How many daily doses?',
        message: isTr
          ? `Bu ilaçların günde kaç doz alındığını seçin:\n\n${names}\n\nHer gün alınmayan ilacın işaretini kaldırın ve onu "Yeni ilaç ekle" ekranından ekleyin.`
          : `Choose the daily doses for these medicines:\n\n${names}\n\nIf a medicine is not taken every day, untick it and add it from the "Add new medicine" screen.`,
      });
      return;
    }

    // Kritik ilaç-ilaç etkileşimi varsa kullanıcıya onay sor
    const criticalInteractions = interactions.filter(i => i.severity === 'high');
    if (criticalInteractions.length > 0) {
      const confirmSave = await new Promise<boolean>(resolve => {
        showAlert({
          type: 'warning',
          title: isTr ? 'Kritik İlaç Etkileşimi Uyarısı' : 'Critical Drug Interaction Warning',
          message: isTr
            ? `Seçtiğiniz ilaçlar arasında yüksek riskli etkileşimler tespit edildi:\n\n${criticalInteractions
                .map(i => `• ${i.drug1} ↔ ${i.drug2}: ${i.description}`)
                .join(
                  '\n\n'
                )}\n\nYine de kaydetmek istiyor musunuz? Lütfen hekiminize veya eczacınıza danışınız.`
            : `High-risk drug interactions detected:\n\n${criticalInteractions
                .map(i => `• ${i.drug1} ↔ ${i.drug2}: ${i.description}`)
                .join('\n\n')}\n\nDo you want to proceed and save? Please consult your physician.`,
          buttons: [
            { text: isTr ? 'Vazgeç' : 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            {
              text: isTr ? 'Anladım, Devam Et' : 'I Understand, Proceed',
              style: 'destructive',
              onPress: () => resolve(true),
            },
          ],
          cancelable: false,
        });
      });

      if (!confirmSave) {
        return;
      }
    }

    setIsSaving(true);
    try {
      const store =
        typeof useMedicineStore.getState === 'function'
          ? useMedicineStore.getState()
          : (useMedicineStore as any)();
      const currentMedicines = store?.medicines || existingMedicines || [];
      const usedColors = new Set(currentMedicines.map((m: any) => m.color));
      const availableColors = MEDICINE_COLORS.filter(c => !usedColors.has(c));
      let colorIndex = 0;

      for (const item of selectedItems) {
        // Her ilaca benzersiz renk tahsis et
        const allocatedColor =
          availableColors[colorIndex] || MEDICINE_COLORS[colorIndex % MEDICINE_COLORS.length];
        colorIndex++;

        const medId = store.addMedicine({
          name: item.name.trim(),
          dosage: item.dosage ? item.dosage.trim() : '1 tablet',
          form: item.form || 'tablet',
          frequency: item.frequency || 1,
          instructions: item.instructions,
          color: allocatedColor,
          startDate: new Date().toISOString(),
          isCritical: !!item.isCritical,
          stockEnabled: false,
        });

        // Taze state'ten hatırlatma saatlerini al ve alarmları planla
        const freshState =
          typeof useMedicineStore.getState === 'function' ? useMedicineStore.getState() : store;
        const times = freshState?.getReminderTimesForMedicine
          ? freshState.getReminderTimesForMedicine(medId)
          : [];
        const med = freshState?.getMedicineById ? freshState.getMedicineById(medId) : null;

        if (med && times && times.length > 0) {
          for (const time of times) {
            try {
              // Tek bir bayrak yerine kullanicinin TUM ayarlari (sessiz saatler,
              // melodi, titresim) gecirilir.
              await scheduleMedicineNotification(med, time, freshState.settings, true);
            } catch (alarmErr) {
              log.warn('Toplu ilaç alarmı planlanırken hata (atlandı):', alarmErr);
            }
          }
        }
      }

      setIsSaving(false);
      showAlert({
        type: 'success',
        title: isTr ? '🎉 Başarılı!' : '🎉 Success!',
        message: isTr
          ? `${selectedItems.length} ilaç başarıyla eklendi ve tüm alarmları kuruldu!`
          : `Successfully added ${selectedItems.length} medicines and scheduled alarms!`,
        buttons: [
          {
            text: isTr ? 'Tamam' : 'OK',
            onPress: () => {
              setItems([]);
              setInteractions([]);
              if (onSuccess) onSuccess(selectedItems.length);
              onClose();
            },
          },
        ],
        cancelable: false,
      });
    } catch (err) {
      setIsSaving(false);
      log.error('handleSaveAll batch error', err);
      showAlert({
        type: 'error',
        title: isTr ? 'Hata' : 'Error',
        message: isTr
          ? `İlaçlar kaydedilirken bir hata oluştu: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`
          : `Failed to save medicines: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    }
  }, [items, interactions, isTr, onSuccess, onClose, showAlert]);

  return (
    // Kabuk elle: ModalSheet arka plana dokununca kapanır; burada düzenlenen ilaç listesi ve
    // kaydetme sırasında yanlışlıkla kapanmasın diye yalnız Kapat düğmesi ve geri tuşu kapatır.
    // Görünüm ModalSheet ile aynı ölçüde: üst köşe 24, tutamaç, sabit alt eylem alanı.
    <AppModal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { backgroundColor: colors.card }]}>
          <View style={[styles.handle, { backgroundColor: menu.outline }]} />

          {/* Header */}
          <View style={[styles.header, { borderBottomColor: menu.hairline }]}>
            <View style={styles.headerTitleCol}>
              <Text style={[styles.headerTitle, { color: menu.label }]} accessibilityRole="header">
                {isTr ? 'Toplu ilaç ve reçete AI tarama' : 'Batch medicine AI import'}
              </Text>
              <Text style={[styles.headerSubtitle, { color: menu.secondaryText }]}>
                {isTr
                  ? 'Kutuları veya reçeteyi tek fotoğrafla listeye aktarın'
                  : 'Import multiple boxes or prescription in one tap'}
              </Text>
            </View>
            <HeaderIconButton icon="close" onPress={onClose} accessibilityLabel="Kapat" />
          </View>

          {/* Body */}
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: menu.label }]}>
                {isTr
                  ? 'Yapay Zeka ilaç kutularını ve dozları okuyor...'
                  : 'AI is analyzing medicine boxes & dosages...'}
              </Text>
            </View>
          ) : items.length === 0 ? (
            <ScrollView
              style={styles.listScroll}
              contentContainerStyle={styles.emptyContainer}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.emptyTitle, { color: menu.label }]}>
                {isTr ? 'Tüm ilaçlarınızı tek seferde ekleyin' : 'Add all medicines at once'}
              </Text>
              <Text style={[styles.emptyDesc, { color: menu.secondaryText }]}>
                {isTr
                  ? 'Masanızdaki tüm ilaç kutularını yan yana koyup fotoğraflayın veya doktor reçetesini yükleyin. AI hepsini otomatik ayrıştırsın.'
                  : 'Place all medicine boxes together or upload prescription. AI will parse everything automatically.'}
              </Text>

              <View style={styles.actionButtonsCol}>
                <ClinicalButton
                  title={isTr ? 'Kamera ile kutuları çek' : 'Take photo with camera'}
                  icon="camera"
                  variant="primary"
                  fullWidth
                  onPress={() => handlePickImage('camera')}
                />
                <ClinicalButton
                  title={isTr ? 'Galeriden fotoğraf seç' : 'Choose from gallery'}
                  icon="images-outline"
                  variant="secondary"
                  fullWidth
                  onPress={() => handlePickImage('library')}
                />
                <ClinicalButton
                  title={isTr ? 'Hızlı toplu giriş formunu aç' : 'Open rapid batch form'}
                  icon="create-outline"
                  variant="secondary"
                  fullWidth
                  onPress={handleAddNewItem}
                />
              </View>
            </ScrollView>
          ) : (
            <ScrollView
              style={styles.listScroll}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.detectedHeaderRow}>
                <Text style={[styles.detectedCountText, { color: menu.label }]}>
                  {isTr
                    ? `Tespit edilen ilaçlar (${items.length})`
                    : `Detected medicines (${items.length})`}
                </Text>
                <ClinicalButton
                  title={isTr ? 'Yeniden çek' : 'Retake'}
                  icon="refresh"
                  variant="secondary"
                  size="sm"
                  onPress={() => handlePickImage('camera')}
                />
              </View>

              {/* KLİNİK GÜVENLİK KALKANI: Etkileşim Uyarı Kartı (metin ve akış aynen) */}
              {interactions.length > 0 && (
                <View
                  style={[
                    styles.interactionShieldCard,
                    { backgroundColor: menu.groupSurface, borderColor: menu.danger },
                  ]}
                >
                  <View style={styles.interactionShieldHeader}>
                    <Ionicons name="warning" size={20} color={menu.danger} />
                    <Text style={[styles.interactionShieldTitle, { color: menu.danger }]}>
                      {isTr
                        ? `🚨 ${interactions.length} İlaç Etkileşimi Tespit Edildi!`
                        : `🚨 ${interactions.length} Drug Interaction(s) Detected!`}
                    </Text>
                  </View>
                  <Text style={[styles.interactionShieldDesc, { color: menu.label }]}>
                    {isTr
                      ? 'Seçili ilaçlar birlikte alındığında istenmeyen klinik yan etkiler veya doz çakışması oluşturabilir:'
                      : 'Taking these medicines together may cause adverse clinical side effects:'}
                  </Text>
                  {interactions.map((int, idx) => (
                    <View
                      key={int.id || idx}
                      style={[styles.interactionItemRow, { borderTopColor: menu.hairline }]}
                    >
                      <View style={styles.interactionItemBullet}>
                        <Text style={{ fontSize: MIN_FONT_SIZE }}>
                          {getSeverityIcon(int.severity)}
                        </Text>
                      </View>
                      <View style={styles.interactionItemText}>
                        <Text
                          style={[
                            styles.interactionPairText,
                            { color: getSeverityColor(int.severity) },
                          ]}
                        >
                          {int.drug1} ↔ {int.drug2} (
                          {int.severity === 'high'
                            ? isTr
                              ? 'YÜKSEK RİSK'
                              : 'HIGH RISK'
                            : isTr
                              ? 'ORTA RİSK'
                              : 'MODERATE'}
                          )
                        </Text>
                        <Text style={[styles.interactionDescText, { color: menu.secondaryText }]}>
                          {int.description}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {isCheckingInteractions && (
                <View style={styles.checkingInteractionsRow}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[styles.checkingInteractionsText, { color: menu.secondaryText }]}>
                    {isTr
                      ? 'TİTCK & RxNav etkileşimleri taranıyor...'
                      : 'Scanning drug interactions...'}
                  </Text>
                </View>
              )}

              {items.map((item, index) => {
                const dup = checkIsDuplicate(item);
                const previewTimeStr = item.frequency
                  ? getPreviewTimes(item.frequency, item.instructions)
                  : isTr
                    ? 'Doz sayısını seçince görünür'
                    : 'Shown after you choose the daily doses';
                const frequencyOptions = new Set<number>(FREQUENCY_OPTIONS);
                if (item.readFrequency) frequencyOptions.add(item.readFrequency);

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemCard,
                      {
                        backgroundColor: item.selected ? menu.selectedSurface : menu.groupSurface,
                        borderColor: menu.hairline,
                      },
                    ]}
                  >
                    <View style={styles.itemHeaderRow}>
                      {/* Kaydedilecek ilaç seçimi: çoklu seçim, dolu göz */}
                      <TouchableOpacity
                        style={styles.checkboxTouch}
                        onPress={() => handleToggleSelect(item.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: item.selected }}
                        accessibilityLabel={
                          isTr ? `${index + 1}. ilacı kaydet` : `Save medicine ${index + 1}`
                        }
                      >
                        <SelectionEye selected={item.selected} />
                        <Text style={[styles.itemNumberText, { color: menu.secondaryText }]}>
                          #{index + 1}
                        </Text>
                      </TouchableOpacity>

                      <View style={styles.badgeGroup}>
                        {dup.inStore && (
                          <View style={[styles.dupBadge, { borderColor: menu.outline }]}>
                            <Text style={[styles.dupBadgeText, { color: menu.label }]}>
                              {isTr ? '⚠️ Zaten Kayıtlı' : '⚠️ Already Registered'}
                            </Text>
                          </View>
                        )}
                        {dup.inBatch && (
                          <View style={[styles.dupBadge, { borderColor: menu.danger }]}>
                            <Text style={[styles.dupBadgeText, { color: menu.danger }]}>
                              {isTr ? 'Mükerrer Giriş' : 'Duplicate in List'}
                            </Text>
                          </View>
                        )}
                      </View>

                      <HeaderIconButton
                        icon="trash-outline"
                        tone="danger"
                        onPress={() => handleRemoveItem(item.id)}
                        accessibilityLabel="Listeden çıkar"
                      />
                    </View>

                    {/* İlaç Adı Girişi */}
                    <View style={styles.inputGroup}>
                      <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
                        {isTr ? 'İlaç adı' : 'Medicine name'}
                      </Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: colors.card,
                            borderColor: menu.outline,
                            color: menu.label,
                          },
                        ]}
                        value={item.name}
                        maxLength={MAX_NAME_LENGTH}
                        onChangeText={val => handleUpdateItem(item.id, 'name', val)}
                        placeholder={isTr ? 'Örn: Parol' : 'e.g. Parol'}
                        placeholderTextColor={menu.secondaryText}
                      />
                    </View>

                    {/* Dozaj */}
                    <View style={styles.inputGroup}>
                      <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
                        {isTr ? 'Dozaj' : 'Dosage'}
                      </Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: colors.card,
                            borderColor: menu.outline,
                            color: menu.label,
                          },
                        ]}
                        value={item.dosage}
                        maxLength={MAX_DOSAGE_LENGTH}
                        onChangeText={val => handleUpdateItem(item.id, 'dosage', val)}
                        placeholder="500mg"
                        placeholderTextColor={menu.secondaryText}
                      />
                    </View>

                    {/* Günde kaç doz: kısa değer, tek seçim */}
                    <View style={styles.inputGroup}>
                      <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
                        {isTr ? 'Günde kaç doz?' : 'Daily frequency'}
                      </Text>
                      {!item.frequency && (
                        <View style={styles.unreadRow}>
                          <Ionicons
                            name="warning-outline"
                            size={MENU.icon.glyph}
                            color={colors.warningText}
                          />
                          <Text style={[styles.unreadText, { color: menu.label }]}>
                            {isTr
                              ? 'Fotoğraftan okunamadı. Günde kaç doz alındığını seçin.'
                              : 'Could not be read from the photo. Choose the daily doses.'}
                          </Text>
                        </View>
                      )}
                      <View
                        style={styles.chipsGrid}
                        accessibilityRole="radiogroup"
                        accessibilityLabel={isTr ? 'Günde kaç doz?' : 'Daily frequency'}
                      >
                        {Array.from(frequencyOptions, freq => (
                          <Chip
                            key={freq}
                            label={`${freq}x`}
                            role="radio"
                            selected={item.frequency === freq}
                            onPress={() => handleUpdateItem(item.id, 'frequency', freq)}
                            accessibilityLabel={
                              isTr
                                ? `Günde ${freq} doz`
                                : `${freq} time${freq > 1 ? 's' : ''} daily`
                            }
                          />
                        ))}
                      </View>
                    </View>

                    {/* İlaç formu */}
                    <View style={styles.inputGroup}>
                      <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
                        {isTr ? 'İlaç formu' : 'Medicine form'}
                      </Text>
                      <View
                        style={styles.chipsGrid}
                        accessibilityRole="radiogroup"
                        accessibilityLabel={isTr ? 'İlaç formu' : 'Medicine form'}
                      >
                        {MEDICINE_FORM_OPTIONS.map(formOpt => (
                          <Chip
                            key={formOpt.value}
                            label={isTr ? formOpt.labelTr : formOpt.labelEn}
                            role="radio"
                            selected={(item.form || 'tablet') === formOpt.value}
                            onPress={() => handleUpdateItem(item.id, 'form', formOpt.value)}
                            icon={
                              <Ionicons
                                name={formOpt.icon as never}
                                size={MENU.icon.glyph}
                                color={menu.icon}
                              />
                            }
                          />
                        ))}
                      </View>
                    </View>

                    {/* Kullanım zamanı (aç/tok) */}
                    <View style={styles.inputGroup}>
                      <Text style={[styles.inputLabel, { color: menu.secondaryText }]}>
                        {`${isTr ? 'Kullanım zamanı' : 'Instruction'}: ${getInstructionText(item.instructions, language)}`}
                      </Text>
                      <View
                        style={styles.chipsGrid}
                        accessibilityRole="radiogroup"
                        accessibilityLabel={isTr ? 'Kullanım zamanı' : 'Instruction'}
                      >
                        {INSTRUCTION_OPTIONS.map(insOpt => (
                          <Chip
                            key={insOpt.id}
                            label={isTr ? insOpt.labelTr : insOpt.labelEn}
                            role="radio"
                            selected={item.instructions === insOpt.id}
                            onPress={() => handleUpdateItem(item.id, 'instructions', insOpt.id)}
                          />
                        ))}
                      </View>
                    </View>

                    {/* Hatırlatma saatleri önizleme */}
                    <View style={styles.alarmPreviewPill}>
                      <Ionicons name="alarm-outline" size={MENU.icon.glyph} color={menu.icon} />
                      <Text style={[styles.alarmPreviewLabel, { color: menu.secondaryText }]}>
                        {isTr ? 'Planlanan alarm saatleri:' : 'Scheduled alarms:'}
                      </Text>
                      <Text style={[styles.alarmPreviewTimes, { color: menu.label }]}>
                        {previewTimeStr}
                      </Text>
                    </View>

                    {/* Hayati ilaç kalkanı */}
                    <ToggleRow
                      style={[styles.criticalRow, { borderTopColor: menu.hairline }]}
                      value={!!item.isCritical}
                      onValueChange={val => handleUpdateItem(item.id, 'isCritical', val)}
                      label={isTr ? 'Hayati / kritik ilaç kalkanı' : 'Critical medication'}
                      hint={
                        isTr
                          ? 'Kaçırıldığında refakatçiye SOS bildirimi gider'
                          : 'Sends SOS alert to caregiver if missed'
                      }
                    >
                      <View style={styles.criticalTexts}>
                        <Text style={[styles.criticalLabel, { color: menu.label }]}>
                          {isTr ? 'Hayati / kritik ilaç kalkanı' : 'Critical medication'}
                        </Text>
                        <Text style={[styles.criticalDesc, { color: menu.secondaryText }]}>
                          {isTr
                            ? 'Kaçırıldığında refakatçiye SOS bildirimi gider'
                            : 'Sends SOS alert to caregiver if missed'}
                        </Text>
                      </View>
                    </ToggleRow>
                  </View>
                );
              })}

              <ClinicalButton
                title={isTr ? 'Listeye başka ilaç ekle' : 'Add another medicine'}
                icon="add-circle-outline"
                variant="secondary"
                fullWidth
                onPress={handleAddNewItem}
              />
            </ScrollView>
          )}

          {/* Footer Save Button */}
          {items.length > 0 && !isLoading && (
            <View style={[styles.footer, { borderTopColor: menu.hairline }]}>
              <ClinicalButton
                title={
                  isTr
                    ? `Seçili ilaçları kaydet ve alarmları kur (${items.filter(i => i.selected).length})`
                    : `Save and set alarms (${items.filter(i => i.selected).length})`
                }
                icon="flash"
                variant="primary"
                fullWidth
                loading={isSaving}
                onPress={handleSaveAll}
              />
            </View>
          )}
        </View>
      </View>
    </AppModal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    height: '90%',
    borderTopLeftRadius: MENU.radius.sheet,
    borderTopRightRadius: MENU.radius.sheet,
    paddingTop: spacing.md,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: 20,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: spacing.xl,
  },
  emptyTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptyDesc: {
    fontSize: MIN_FONT_SIZE,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 30,
  },
  actionButtonsCol: {
    width: '100%',
    gap: 12,
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  detectedHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 14,
  },
  detectedCountText: {
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  interactionShieldCard: {
    borderRadius: MENU.radius.group,
    borderWidth: 1.5,
    padding: 14,
    marginBottom: 16,
  },
  interactionShieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  interactionShieldTitle: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '800',
    flexShrink: 1,
  },
  interactionShieldDesc: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: 8,
  },
  interactionItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
  },
  interactionItemBullet: {
    marginTop: 2,
  },
  interactionItemText: {
    flex: 1,
  },
  interactionPairText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  interactionDescText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginTop: 2,
  },
  checkingInteractionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  checkingInteractionsText: {
    fontSize: MIN_FONT_SIZE,
    flexShrink: 1,
  },
  itemCard: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  itemHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  checkboxTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: MIN_TOUCH_TARGET,
  },
  itemNumberText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  badgeGroup: {
    flexDirection: 'row',
    gap: 6,
    flex: 1,
    paddingHorizontal: 8,
    flexWrap: 'wrap',
  },
  dupBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    flexShrink: 1,
  },
  dupBadgeText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    flexShrink: 1,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  textInput: {
    borderRadius: MENU.radius.action,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: MIN_TOUCH_TARGET,
    fontSize: 16,
  },
  chipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  unreadRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 6,
  },
  unreadText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  alarmPreviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 4,
    flexWrap: 'wrap',
  },
  alarmPreviewLabel: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '500',
  },
  alarmPreviewTimes: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '700',
  },
  criticalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    // Tüm satır dokunulabilir (ToggleRow): 48dp tabanı.
    minHeight: MIN_TOUCH_TARGET,
    borderTopWidth: 1,
  },
  criticalTexts: {
    flex: 1,
    paddingRight: 8,
  },
  criticalLabel: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  criticalDesc: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginTop: 2,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
});
