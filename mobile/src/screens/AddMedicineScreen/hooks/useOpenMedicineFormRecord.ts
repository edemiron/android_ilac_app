/**
 * Bu formu "açık form" olarak kaydeder (bkz. utils/openMedicineForm.ts).
 *
 * `beforeRemove` yalnız form gezinmeyle kapanınca gelir (vazgeç, geri tuşu, kaydetme). Activity
 * yeniden kurulurken ağaç sökülür ama olay gelmez; kayıt kalır ve yeni ağaç formu geri açar.
 */
import { useEffect, useRef } from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';

import type { RootStackParamList } from '../../../types';
import type { AddMedicineFormState } from '../../../types/addMedicine.types';
import { forgetMedicineForm, rememberMedicineForm } from '../../../utils/openMedicineForm';

interface OpenMedicineForm {
  formState: AddMedicineFormState;
  badgeText?: string;
  /** Kaydedilen form geri açılmaz: aynı ilaç ikinci kez eklenirdi. */
  isSaved: boolean;
}

export function useOpenMedicineFormRecord({ formState, badgeText, isSaved }: OpenMedicineForm) {
  const navigation = useNavigation();
  const { key, params } = useRoute<RouteProp<RootStackParamList, 'AddMedicine'>>();
  const isFinishedRef = useRef(false);
  const medicineId = params?.medicineId;
  // Rota barkodu formun barkodunu ezer; ikisi aynı verilir.
  const barcode = params?.barcode && formState.barcode;

  useEffect(() => {
    if (isSaved) {
      isFinishedRef.current = true;
      forgetMedicineForm(key);
    }
    if (isFinishedRef.current) return;
    rememberMedicineForm(key, {
      medicineId,
      barcode,
      prefillBadgeText: badgeText,
      draft: formState,
    });
  }, [key, medicineId, barcode, badgeText, formState, isSaved]);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', () => {
        isFinishedRef.current = true;
        forgetMedicineForm(key);
      }),
    [navigation, key]
  );
}
