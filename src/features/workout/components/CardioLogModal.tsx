import React, { useState } from 'react';
import { Modal, View, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { CardioModality } from '../../../shared/types';
import { CardioMetricKey } from '../domain/cardio';
import { CardioMetricValues, CardioService } from '../services/cardioService';
import { CardioTypeSelector } from './CardioTypeSelector';
import { CardioMetricsInputGrid } from './CardioMetricsInputGrid';

interface CardioLogModalProps {
  visible: boolean;
  onSave: (modality: CardioModality, values: CardioMetricValues) => Promise<boolean>;
  onClose: () => void;
}

type Errors = Partial<Record<CardioMetricKey, string>>;

export const CardioLogModal: React.FC<CardioLogModalProps> = ({ visible, onSave, onClose }) => {
  const [modality, setModality] = useState<CardioModality>('treadmill');
  const [values, setValues] = useState<CardioMetricValues>({});
  const [errors, setErrors] = useState<Errors>({});

  const changeModality = (next: CardioModality) => {
    setModality(next);
    setErrors({});
  };

  const changeValue = (key: CardioMetricKey, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSave = async () => {
    const validation = CardioService.validateMetrics(modality, values);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    if (await onSave(modality, values)) {
      setValues({});
      onClose();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-slate-950/90 justify-center items-center p-5">
        <View className="bg-slate-900 rounded-3xl p-5 w-full max-w-[440px] border border-slate-800 gap-4">
          <Text className="text-slate-50 text-base font-bold">Registrar cardio</Text>
          <CardioTypeSelector value={modality} onChange={changeModality} />
          <CardioMetricsInputGrid modality={modality} values={values} errors={errors} onChange={changeValue} />
          <View className="flex-row gap-2">
            <TouchableOpacity accessibilityRole="button" className="flex-1 bg-slate-800 min-h-[44px] rounded-2xl items-center justify-center" onPress={onClose}>
              <Text className="text-slate-50 font-bold text-sm">Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" className="flex-1 bg-emerald-500 min-h-[44px] rounded-2xl items-center justify-center" onPress={handleSave}>
              <Text className="text-white font-bold text-sm">Salvar cardio (+10 pts)</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
