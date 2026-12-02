import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, View, TouchableOpacity } from 'react-native';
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
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const savingRef = useRef(false);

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
    // Ref, não estado: dois toques no mesmo render não podem salvar duas vezes.
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(false);
    try {
      if (await onSave(modality, values)) return onClose();
      setSaveError(true);
    } catch (e) {
      console.warn('Erro ao salvar cardio:', e);
      setSaveError(true);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-slate-950/90 justify-center items-center p-5">
        <View className="bg-slate-900 rounded-3xl p-5 w-full max-w-[440px] max-h-full border border-slate-800 gap-4">
          <Text className="text-slate-50 text-base font-bold">Registrar cardio</Text>
          {/* Só os campos rolam: os botões ficam sempre visíveis, mesmo em tela baixa ou com teclado. */}
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} keyboardShouldPersistTaps="handled">
            <View className="gap-4">
              <CardioTypeSelector value={modality} onChange={changeModality} />
              <CardioMetricsInputGrid modality={modality} values={values} errors={errors} onChange={changeValue} />
            </View>
          </ScrollView>
          {saveError && <Text className="text-rose-500 text-xs font-semibold">Não foi possível salvar o cardio. Tente de novo.</Text>}
          <View className="gap-2">
            <TouchableOpacity accessibilityRole="button" disabled={saving} className="w-full bg-emerald-500 min-h-[44px] rounded-2xl items-center justify-center" onPress={handleSave}>
              <Text className="text-white font-bold text-sm">{saving ? 'Salvando...' : 'Salvar cardio (+10 pts)'}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" disabled={saving} className="w-full bg-slate-800 min-h-[44px] rounded-2xl items-center justify-center" onPress={onClose}>
              <Text className="text-slate-50 font-bold text-sm">Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
