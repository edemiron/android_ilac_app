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
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { ToggleRow } from './ToggleRow';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useThemeSafe, lightColors } from '../../contexts/ThemeContext';
import { useLanguageSafe } from '../../contexts/LanguageContext';
import { useMedicineStore } from '../../stores/medicineStore';
import { MEDICINE_COLORS } from '../../constants';
import {
  recognizeMultipleMedicineBoxesPhotoAI,
  BatchRecognizedMedicine,
} from '../../services/aiMedicineService';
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
import { calculateMedicineTimes } from '../../utils/timeCalculator';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { pickOnColor } from '../../theme/contrast';
import { primaryTintInk } from '../../theme/primaryTint';

// Rozet (kısa, büyük/küçük harfli çip) için asgari yazı boyutu.
const BADGE_FONT_SIZE = 12;

const log = createScopedLogger('BatchMedicineImportModal');

interface BatchMedicineImportModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (count: number) => void;
  colors?: any;
  language?: 'tr' | 'en';
}

export interface EditableBatchItem extends BatchRecognizedMedicine {
  id: string;
  selected: boolean;
}

const FORM_OPTIONS: {
  id: NonNullable<EditableBatchItem['form']>;
  labelTr: string;
  labelEn: string;
  icon: string;
}[] = [
  { id: 'tablet', labelTr: 'Tablet', labelEn: 'Tablet', icon: 'tablet-portrait-outline' },
  { id: 'capsule', labelTr: 'Kapsül', labelEn: 'Capsule', icon: 'medical-outline' },
  { id: 'syrup', labelTr: 'Şurup', labelEn: 'Syrup', icon: 'flask-outline' },
  { id: 'drops', labelTr: 'Damla', labelEn: 'Drops', icon: 'water-outline' },
  { id: 'spray', labelTr: 'Sprey', labelEn: 'Spray', icon: 'cloud-outline' },
  { id: 'injection', labelTr: 'İğne', labelEn: 'Injection', icon: 'eyedrop-outline' },
];

const INSTRUCTION_OPTIONS: {
  id: NonNullable<EditableBatchItem['instructions']>;
  labelTr: string;
  labelEn: string;
}[] = [
  { id: 'after_meal', labelTr: 'Tok Karnına', labelEn: 'After Meal' },
  { id: 'before_meal', labelTr: 'Aç Karnına', labelEn: 'Before Meal' },
  { id: 'with_meal', labelTr: 'Yemekle', labelEn: 'With Meal' },
  { id: 'any_time', labelTr: 'Fark Etmez', labelEn: 'Any Time' },
];

const DEFAULT_MODAL_COLORS = {
  primary: '#0D9488',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  background: '#F8FAFC',
  danger: '#EF4444',
  success: '#10B981',
  warning: '#F59E0B',
};

export const BatchMedicineImportModal: React.FC<BatchMedicineImportModalProps> = ({
  visible,
  onClose,
  onSuccess,
  colors: propColors,
  language: propLanguage,
}) => {
  // Hook sırası her render'da sabit tutulmalı; Safe hook'lar Provider yokken
  // undefined döndürür, bu nedenle try/catch ile koşullu çağrıya gerek yoktur.
  const themeContext = useThemeSafe();
  const langContext = useLanguageSafe();

  const colors = propColors || themeContext?.colors || lightColors || DEFAULT_MODAL_COLORS;
  const isDark = themeContext?.isDark ?? false;
  const language = propLanguage || langContext?.language || 'tr';
  const isTr = language === 'tr';
  // Birincil dolgu üstündeki yazı/ikon: tema `textOnPrimary` verir; dışarıdan gelen
  // `colors` prop'unda yoksa dolgu renginden kontrast hesaplanır.
  const onPrimary: string = colors.textOnPrimary ?? pickOnColor(colors.primary);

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
      instructions: 'after_meal',
      isCritical: false,
      selected: true,
    };
    setItems(prev => [...prev, newItem]);
  }, []);

  // Fotoğraf çekme ve AI ile tanıma
  const handlePickImage = useCallback(
    async (source: CaptureSource) => {
      const capture = await captureImageForAI(source);

      if (!capture.ok) {
        const message = captureFailureMessage(capture.reason, isTr ? 'tr' : 'en');
        if (message) {
          Alert.alert(isTr ? 'Fotoğraf' : 'Photo', message);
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
            frequency: m.frequency || 1,
            instructions: m.instructions || 'after_meal',
          }));
          setItems(mapped);
        } else {
          Alert.alert(
            isTr ? 'Yapay Zeka Servisi' : 'AI Service Notice',
            res.error?.includes('yapılandırılamadı')
              ? isTr
                ? 'Fotoğraftan otomatik tanıma için Gemini API anahtarı henüz tanımlanmamış. İlaçlarınızı hızlı form ile eklemek ister misiniz?'
                : 'Gemini API key is not configured for photo OCR. Would you like to use the rapid batch form instead?'
              : res.error ||
                  (isTr
                    ? 'Fotoğrafta net ilaç kutusu tespit edilemedi. Lütfen ışığı ayarlayıp tekrar deneyiniz.'
                    : 'Could not detect medicine boxes clearly. Please adjust lighting and try again.'),
            [
              {
                text: isTr ? '⚡ Hızlı Formu Aç' : '⚡ Open Batch Form',
                onPress: () => {
                  handleAddNewItem();
                },
              },
              { text: isTr ? 'Kapat' : 'Close', style: 'cancel' },
            ]
          );
        }
      } catch (err) {
        setIsLoading(false);
        log.error('handlePickImage error', err);
        Alert.alert(
          isTr ? 'Hata' : 'Error',
          isTr ? 'Fotoğraf işlenirken bir hata oluştu.' : 'Failed to process photo.'
        );
      }
    },
    [isTr, handleAddNewItem]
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
    (frequency: number, instructions?: string) => {
      const wakeUpTime = settings?.wakeUpTime || '08:00';
      const sleepTime = settings?.sleepTime || '23:00';
      try {
        const times = calculateMedicineTimes('preview', {
          wakeUpTime,
          sleepTime,
          frequency: frequency || 1,
          instruction: (instructions as any) || 'after_meal',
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
      Alert.alert(
        isTr ? 'Uyarı' : 'Warning',
        isTr
          ? 'Lütfen kaydedilecek en az bir geçerli ilaç seçiniz.'
          : 'Please select at least one valid medicine to save.'
      );
      return;
    }

    // Kritik ilaç-ilaç etkileşimi varsa kullanıcıya onay sor
    const criticalInteractions = interactions.filter(i => i.severity === 'high');
    if (criticalInteractions.length > 0) {
      const confirmSave = await new Promise<boolean>(resolve => {
        Alert.alert(
          isTr ? '⚠️ Kritik İlaç Etkileşimi Uyarısı' : '⚠️ Critical Drug Interaction Warning',
          isTr
            ? `Seçtiğiniz ilaçlar arasında yüksek riskli etkileşimler tespit edildi:\n\n${criticalInteractions
                .map(i => `• ${i.drug1} ↔ ${i.drug2}: ${i.description}`)
                .join(
                  '\n\n'
                )}\n\nYine de kaydetmek istiyor musunuz? Lütfen hekiminize veya eczacınıza danışınız.`
            : `High-risk drug interactions detected:\n\n${criticalInteractions
                .map(i => `• ${i.drug1} ↔ ${i.drug2}: ${i.description}`)
                .join('\n\n')}\n\nDo you want to proceed and save? Please consult your physician.`,
          [
            { text: isTr ? 'Vazgeç' : 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            {
              text: isTr ? 'Anladım, Devam Et' : 'I Understand, Proceed',
              style: 'destructive',
              onPress: () => resolve(true),
            },
          ]
        );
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
          instructions: item.instructions || 'after_meal',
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
      Alert.alert(
        isTr ? '🎉 Başarılı!' : '🎉 Success!',
        isTr
          ? `${selectedItems.length} ilaç başarıyla eklendi ve tüm alarmları kuruldu!`
          : `Successfully added ${selectedItems.length} medicines and scheduled alarms!`,
        [
          {
            text: isTr ? 'Tamam' : 'OK',
            onPress: () => {
              setItems([]);
              setInteractions([]);
              if (onSuccess) onSuccess(selectedItems.length);
              onClose();
            },
          },
        ]
      );
    } catch (err) {
      setIsSaving(false);
      log.error('handleSaveAll batch error', err);
      Alert.alert(
        isTr ? 'Hata' : 'Error',
        isTr
          ? `İlaçlar kaydedilirken bir hata oluştu: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`
          : `Failed to save medicines: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
    }
  }, [items, interactions, isTr, onSuccess, onClose]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContainer,
            {
              backgroundColor: colors.card,
              borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={[styles.headerIconBg, { backgroundColor: `${colors.primary}20` }]}>
                <Ionicons name="scan-outline" size={22} color={primaryTintInk(colors)} />
              </View>
              <View style={{ flexShrink: 1 }}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>
                  {isTr ? 'Toplu İlaç & Reçete AI Tarama' : 'Batch Medicine AI Import'}
                </Text>
                <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                  {isTr
                    ? 'Kutuları veya reçeteyi tek fotoğrafla listeye aktarın'
                    : 'Import multiple boxes or prescription in one tap'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Kapat"
            >
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Body */}
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.text }]}>
                {isTr
                  ? 'Yapay Zeka ilaç kutularını ve dozları okuyor...'
                  : 'AI is analyzing medicine boxes & dosages...'}
              </Text>
            </View>
          ) : items.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={[styles.heroIconBg, { backgroundColor: `${colors.primary}15` }]}>
                <Text style={{ fontSize: 44 }}>📦</Text>
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {isTr ? 'Tüm İlaçlarınızı Tek Seferde Ekleyin' : 'Add All Medicines at Once'}
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                {isTr
                  ? 'Masanızdaki tüm ilaç kutularını yan yana koyup fotoğraflayın veya doktor reçetesini yükleyin. AI hepsini otomatik ayrıştırsın.'
                  : 'Place all medicine boxes together or upload prescription. AI will parse everything automatically.'}
              </Text>

              <View style={styles.actionButtonsCol}>
                <TouchableOpacity
                  style={[styles.primaryActionBtn, { backgroundColor: colors.primary }]}
                  onPress={() => handlePickImage('camera')}
                >
                  <Ionicons name="camera" size={20} color={onPrimary} />
                  <Text style={[styles.primaryActionBtnText, { color: onPrimary }]}>
                    {isTr ? 'Kamera ile Kutuları Çek' : 'Take Photo with Camera'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.secondaryActionBtn,
                    {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9',
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => handlePickImage('library')}
                >
                  <Ionicons name="images-outline" size={20} color={colors.text} />
                  <Text style={[styles.secondaryActionBtnText, { color: colors.text }]}>
                    {isTr ? 'Galeriden Fotoğraf Seç' : 'Choose from Gallery'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.tertiaryActionBtn,
                    {
                      backgroundColor: isDark ? 'rgba(78, 205, 196, 0.1)' : '#E6FFFA',
                      borderColor: colors.primary,
                    },
                  ]}
                  onPress={handleAddNewItem}
                >
                  <Ionicons name="create-outline" size={20} color={primaryTintInk(colors)} />
                  <Text style={[styles.tertiaryActionBtnText, { color: primaryTintInk(colors) }]}>
                    {isTr ? '⚡ Hızlı Toplu Giriş Formunu Aç' : '⚡ Open Rapid Batch Form'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <ScrollView style={styles.listScroll} contentContainerStyle={styles.listContent}>
              <View style={styles.detectedHeaderRow}>
                <Text style={[styles.detectedCountText, { color: colors.text }]}>
                  {isTr
                    ? `Tespit Edilen İlaçlar (${items.length})`
                    : `Detected Medicines (${items.length})`}
                </Text>
                <TouchableOpacity
                  style={[styles.reScanBtn, { borderColor: colors.border }]}
                  onPress={() => handlePickImage('camera')}
                >
                  <Ionicons name="refresh" size={14} color={colors.primary} />
                  <Text style={[styles.reScanBtnText, { color: colors.primary }]}>
                    {isTr ? 'Yeniden Çek' : 'Retake'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* KLİNİK GÜVENLİK KALKANI: Etkileşim Uyarı Kartı */}
              {interactions.length > 0 && (
                <View
                  style={[
                    styles.interactionShieldCard,
                    {
                      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#FEF2F2',
                      borderColor: '#EF4444',
                    },
                  ]}
                >
                  <View style={styles.interactionShieldHeader}>
                    <Ionicons name="warning" size={20} color={colors.error} />
                    <Text style={[styles.interactionShieldTitle, { color: colors.error }]}>
                      {isTr
                        ? `🚨 ${interactions.length} İlaç Etkileşimi Tespit Edildi!`
                        : `🚨 ${interactions.length} Drug Interaction(s) Detected!`}
                    </Text>
                  </View>
                  <Text style={[styles.interactionShieldDesc, { color: colors.text }]}>
                    {isTr
                      ? 'Seçili ilaçlar birlikte alındığında istenmeyen klinik yan etkiler veya doz çakışması oluşturabilir:'
                      : 'Taking these medicines together may cause adverse clinical side effects:'}
                  </Text>
                  {interactions.map((int, idx) => (
                    <View key={int.id || idx} style={styles.interactionItemRow}>
                      <View style={styles.interactionItemBullet}>
                        <Text style={{ fontSize: MIN_FONT_SIZE }}>
                          {getSeverityIcon(int.severity)}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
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
                        <Text style={[styles.interactionDescText, { color: colors.textSecondary }]}>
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
                  <Text style={[styles.checkingInteractionsText, { color: colors.textSecondary }]}>
                    {isTr
                      ? 'TİTCK & RxNav etkileşimleri taranıyor...'
                      : 'Scanning drug interactions...'}
                  </Text>
                </View>
              )}

              {items.map((item, index) => {
                const dup = checkIsDuplicate(item);
                const previewTimeStr = getPreviewTimes(item.frequency || 1, item.instructions);

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemCard,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                        borderColor: item.selected ? colors.primary : colors.border,
                        borderWidth: item.selected ? 1.5 : 1,
                      },
                    ]}
                  >
                    <View style={styles.itemHeaderRow}>
                      <TouchableOpacity
                        style={styles.checkboxTouch}
                        onPress={() => handleToggleSelect(item.id)}
                      >
                        <Ionicons
                          name={item.selected ? 'checkbox' : 'square-outline'}
                          size={22}
                          color={item.selected ? colors.primary : colors.textSecondary}
                        />
                        <Text style={[styles.itemNumberText, { color: colors.textSecondary }]}>
                          #{index + 1}
                        </Text>
                      </TouchableOpacity>

                      <View style={styles.badgeGroup}>
                        {dup.inStore && (
                          <View
                            style={[
                              styles.dupBadge,
                              { backgroundColor: '#F59E0B20', borderColor: '#F59E0B' },
                            ]}
                          >
                            <Text style={styles.dupBadgeText}>
                              {isTr ? '⚠️ Zaten Kayıtlı' : '⚠️ Already Registered'}
                            </Text>
                          </View>
                        )}
                        {dup.inBatch && (
                          <View
                            style={[
                              styles.dupBadge,
                              { backgroundColor: '#EF444420', borderColor: '#EF4444' },
                            ]}
                          >
                            <Text style={[styles.dupBadgeText, { color: colors.error }]}>
                              {isTr ? 'Mükerrer Giriş' : 'Duplicate in List'}
                            </Text>
                          </View>
                        )}
                      </View>

                      <TouchableOpacity
                        onPress={() => handleRemoveItem(item.id)}
                        style={styles.trashBtn}
                        accessibilityRole="button"
                        accessibilityLabel="Listeden çıkar"
                      >
                        <Ionicons name="trash-outline" size={18} color={colors.error} />
                      </TouchableOpacity>
                    </View>

                    {/* İlaç Adı Girişi */}
                    <View style={styles.inputGroup}>
                      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                        {isTr ? 'İlaç Adı' : 'Medicine Name'}
                      </Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: colors.card,
                            borderColor: colors.border,
                            color: colors.text,
                          },
                        ]}
                        value={item.name}
                        onChangeText={val => handleUpdateItem(item.id, 'name', val)}
                        placeholder={isTr ? 'Örn: Parol' : 'e.g. Parol'}
                        placeholderTextColor={colors.textSecondary}
                      />
                    </View>

                    {/* Dozaj ve Günde Kaç Kez */}
                    <View style={styles.rowInputs}>
                      <View style={[styles.inputGroup, { flex: 1.2 }]}>
                        <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                          {isTr ? 'Dozaj' : 'Dosage'}
                        </Text>
                        <TextInput
                          style={[
                            styles.textInput,
                            {
                              backgroundColor: colors.card,
                              borderColor: colors.border,
                              color: colors.text,
                            },
                          ]}
                          value={item.dosage}
                          onChangeText={val => handleUpdateItem(item.id, 'dosage', val)}
                          placeholder="500mg"
                          placeholderTextColor={colors.textSecondary}
                        />
                      </View>

                      <View style={[styles.inputGroup, { flex: 1 }]}>
                        <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                          {isTr ? 'Günde Kaç Doz?' : 'Daily Freq.'}
                        </Text>
                        <View style={styles.frequencyButtonsRow}>
                          {[1, 2, 3].map(freq => (
                            <TouchableOpacity
                              key={freq}
                              style={[
                                styles.freqBtn,
                                {
                                  backgroundColor:
                                    item.frequency === freq ? colors.primary : colors.card,
                                  borderColor:
                                    item.frequency === freq ? colors.primary : colors.border,
                                },
                              ]}
                              onPress={() => handleUpdateItem(item.id, 'frequency', freq)}
                            >
                              <Text
                                style={[
                                  styles.freqBtnText,
                                  {
                                    color: item.frequency === freq ? onPrimary : colors.text,
                                  },
                                ]}
                              >
                                {freq}x
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    </View>

                    {/* İlaç Formu Seçici Çipler */}
                    <View style={styles.inputGroup}>
                      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                        {isTr ? 'İlaç Formu' : 'Medicine Form'}
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chipsScroll}
                      >
                        {FORM_OPTIONS.map(formOpt => {
                          const isSelected = (item.form || 'tablet') === formOpt.id;
                          return (
                            <TouchableOpacity
                              key={formOpt.id}
                              style={[
                                styles.chipBtn,
                                {
                                  backgroundColor: isSelected ? `${colors.primary}20` : colors.card,
                                  borderColor: isSelected ? colors.primary : colors.border,
                                },
                              ]}
                              onPress={() => handleUpdateItem(item.id, 'form', formOpt.id)}
                            >
                              <Ionicons
                                name={formOpt.icon as any}
                                size={14}
                                color={isSelected ? primaryTintInk(colors) : colors.textSecondary}
                              />
                              <Text
                                style={[
                                  styles.chipBtnText,
                                  {
                                    color: isSelected ? primaryTintInk(colors) : colors.text,
                                    fontWeight: isSelected ? '700' : '500',
                                  },
                                ]}
                              >
                                {isTr ? formOpt.labelTr : formOpt.labelEn}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>

                    {/* Kullanım Talimatı (Aç/Tok) Çipler */}
                    <View style={styles.inputGroup}>
                      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                        {isTr ? 'Kullanım Zamanı' : 'Instruction'}
                      </Text>
                      <View style={styles.chipsGrid}>
                        {INSTRUCTION_OPTIONS.map(insOpt => {
                          const isSelected = (item.instructions || 'after_meal') === insOpt.id;
                          return (
                            <TouchableOpacity
                              key={insOpt.id}
                              style={[
                                styles.chipBtn,
                                {
                                  backgroundColor: isSelected ? `${colors.primary}20` : colors.card,
                                  borderColor: isSelected ? colors.primary : colors.border,
                                },
                              ]}
                              onPress={() => handleUpdateItem(item.id, 'instructions', insOpt.id)}
                            >
                              <Text
                                style={[
                                  styles.chipBtnText,
                                  {
                                    color: isSelected ? primaryTintInk(colors) : colors.text,
                                    fontWeight: isSelected ? '700' : '500',
                                  },
                                ]}
                              >
                                {isTr ? insOpt.labelTr : insOpt.labelEn}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    {/* Hatırlatma Saatleri Önizleme Hapı */}
                    <View
                      style={[
                        styles.alarmPreviewPill,
                        {
                          backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#EFF6FF',
                          borderColor: `${colors.primary}40`,
                        },
                      ]}
                    >
                      <Ionicons name="alarm-outline" size={15} color={primaryTintInk(colors)} />
                      <Text style={[styles.alarmPreviewLabel, { color: colors.textSecondary }]}>
                        {isTr ? 'Planlanan Alarm Saatleri:' : 'Scheduled Alarms:'}
                      </Text>
                      <Text style={[styles.alarmPreviewTimes, { color: primaryTintInk(colors) }]}>
                        {previewTimeStr}
                      </Text>
                    </View>

                    {/* Hayati İlaç Kalkanı */}
                    <ToggleRow
                      style={styles.criticalRow}
                      value={!!item.isCritical}
                      onValueChange={val => handleUpdateItem(item.id, 'isCritical', val)}
                      label={isTr ? 'Hayati / Kritik İlaç Kalkanı' : 'Critical Medication'}
                      hint={
                        isTr
                          ? 'Kaçırıldığında refakatçiye SOS bildirimi gider'
                          : 'Sends SOS alert to caregiver if missed'
                      }
                      trackColor={{ false: colors.border, true: '#EF4444' }}
                      thumbColor="#FFFFFF"
                    >
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={[styles.criticalLabel, { color: colors.text }]}>
                          {isTr ? '🚨 Hayati / Kritik İlaç Kalkanı' : '🚨 Critical Medication'}
                        </Text>
                        <Text style={[styles.criticalDesc, { color: colors.textSecondary }]}>
                          {isTr
                            ? 'Kaçırıldığında refakatçiye SOS bildirimi gider'
                            : 'Sends SOS alert to caregiver if missed'}
                        </Text>
                      </View>
                    </ToggleRow>
                  </View>
                );
              })}

              <TouchableOpacity
                style={[styles.addMoreBtn, { borderColor: colors.border }]}
                onPress={handleAddNewItem}
              >
                <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                <Text style={[styles.addMoreBtnText, { color: colors.primary }]}>
                  {isTr ? 'Listeye Başka İlaç Ekle' : 'Add Another Medicine'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}

          {/* Footer Save Button */}
          {items.length > 0 && !isLoading && (
            <View style={[styles.footer, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.saveAllBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveAll}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color={onPrimary} />
                ) : (
                  <>
                    <Ionicons name="flash" size={18} color={onPrimary} />
                    <Text style={[styles.saveAllBtnText, { color: onPrimary }]}>
                      {isTr
                        ? `Seçili İlaçları Kaydet & Alarmları Kur (${items.filter(i => i.selected).length})`
                        : `Save & Set Alarms (${items.filter(i => i.selected).length})`}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    height: '90%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    display: 'flex',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
    flex: 1,
  },
  headerIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 20,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  heroIconBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptyDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 30,
  },
  actionButtonsCol: {
    width: '100%',
    gap: 12,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
    elevation: 3,
  },
  primaryActionBtnText: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  secondaryActionBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  tertiaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    gap: 8,
  },
  tertiaryActionBtnText: {
    fontSize: 15,
    fontWeight: '700',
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  detectedCountText: {
    fontSize: 15,
    fontWeight: '700',
  },
  reScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  reScanBtnText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  interactionShieldCard: {
    borderRadius: 16,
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
    fontSize: 14,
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
    borderTopColor: 'rgba(239, 68, 68, 0.15)',
  },
  interactionItemBullet: {
    marginTop: 2,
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
    borderRadius: 16,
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
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 1,
  },
  dupBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
    color: '#D97706',
    flexShrink: 1,
  },
  trashBtn: {
    padding: 4,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    marginBottom: 4,
  },
  textInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  frequencyButtonsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  freqBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  freqBtnText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  chipsScroll: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  chipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipBtnText: {
    fontSize: MIN_FONT_SIZE,
  },
  alarmPreviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginVertical: 4,
    flexWrap: 'wrap',
  },
  alarmPreviewLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '500',
  },
  alarmPreviewTimes: {
    fontSize: MIN_FONT_SIZE,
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
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  criticalLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  criticalDesc: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  addMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: 8,
    marginTop: 4,
  },
  addMoreBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
  saveAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
    elevation: 3,
  },
  saveAllBtnText: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },
});
