import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '../../../shared/components/ui';
import { Plus, Trash2, X } from 'lucide-react-native';
import { WorkoutRoutine } from '../../../shared/types';
import { RoutineExerciseRow } from './RoutineExerciseRow';
import { ConfirmModal } from './ConfirmModal';

interface RoutineDetailModalProps {
  visible: boolean;
  routine: WorkoutRoutine | null;
  onClose: () => void;
  onUpdateRoutine: (id: string, updates: { title: string; target_muscle: string }) => Promise<void>;
  onDeleteRoutine: (id: string) => Promise<void>;
  onAddExercisePress: () => void;
  onUpdateExercise: (
    routineId: string,
    exerciseId: string,
    updates: { name: string; defaultSets: number; defaultReps: number }
  ) => Promise<void>;
  onRemoveExercise: (routineId: string, exerciseId: string) => Promise<void>;
}

export const RoutineDetailModal: React.FC<RoutineDetailModalProps> = ({
  visible, routine, onClose, onUpdateRoutine, onDeleteRoutine,
  onAddExercisePress, onUpdateExercise, onRemoveExercise,
}) => {
  const [title, setTitle] = useState('');
  const [targetMuscle, setTargetMuscle] = useState('');
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);

  useEffect(() => {
    if (routine) {
      setTitle(routine.title);
      setTargetMuscle(routine.target_muscle);
    }
    setConfirmDeleteVisible(false);
    // Só ao abrir outra ficha: salvar um exercício atualiza `routine` e não pode apagar o que está sendo digitado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routine?.id]);

  if (!visible || !routine) return null;

  const handleSaveRoutine = async () => {
    const nextTitle = title.trim() || routine.title;
    const nextTarget = targetMuscle.trim() || routine.target_muscle;
    await onUpdateRoutine(routine.id, { title: nextTitle, target_muscle: nextTarget });
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View className="flex-1 bg-slate-950/90 justify-end md:justify-center md:items-center md:p-6">
        <View className="bg-slate-900 rounded-t-3xl md:rounded-3xl p-4 md:p-6 border-t md:border border-slate-800 max-h-[88%] w-full md:max-w-lg">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-slate-50 text-lg font-bold">Gerenciar Ficha</Text>
            <TouchableOpacity className="min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-slate-800 transition-all duration-300" onPress={onClose} accessibilityLabel="Fechar detalhes">
              <X className="text-slate-400" size={20} />
            </TouchableOpacity>
          </View>
          <ScrollView className="gap-2" showsVerticalScrollIndicator={false}>
            <TextInput className="bg-slate-950 text-slate-50 rounded-2xl px-4 min-h-[44px] border border-slate-800 mb-2" value={title} onChangeText={setTitle} placeholder="Nome da ficha" placeholderTextColor="#94a3b8" />
            <TextInput className="bg-slate-950 text-slate-50 rounded-2xl px-4 min-h-[44px] border border-slate-800 mb-4" value={targetMuscle} onChangeText={setTargetMuscle} placeholder="Grupo muscular" placeholderTextColor="#94a3b8" />
            <TouchableOpacity className="bg-blue-600 hover:bg-blue-500 rounded-2xl min-h-[44px] items-center justify-center mb-4 transition-all duration-300" onPress={handleSaveRoutine} activeOpacity={0.85}>
              <Text className="text-white font-bold text-sm">Salvar Ficha</Text>
            </TouchableOpacity>
            <View className="gap-2 mb-4">
              {routine.exercises.map((ex) => (
                <RoutineExerciseRow
                  key={ex.id}
                  exercise={ex}
                  onSave={(updates) => onUpdateExercise(routine.id, ex.id, updates)}
                  onRemove={() => onRemoveExercise(routine.id, ex.id)}
                />
              ))}
            </View>
            <TouchableOpacity className="bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl min-h-[44px] flex-row items-center justify-center gap-2 mb-4 transition-all duration-300" onPress={onAddExercisePress} activeOpacity={0.85}>
              <Plus className="text-blue-400" size={17} />
              <Text className="text-blue-400 font-semibold text-sm">Adicionar Exercício</Text>
            </TouchableOpacity>
            <TouchableOpacity className="bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 rounded-2xl min-h-[44px] flex-row items-center justify-center gap-2 mb-4 transition-all duration-300" onPress={() => setConfirmDeleteVisible(true)} activeOpacity={0.85}>
              <Trash2 className="text-rose-500" size={17} />
              <Text className="text-rose-500 font-bold text-sm">Excluir Ficha</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
      <ConfirmModal
        visible={confirmDeleteVisible}
        title="Excluir Ficha"
        message={`Deseja remover "${routine.title}"?`}
        confirmLabel="Excluir"
        onCancel={() => setConfirmDeleteVisible(false)}
        onConfirm={() => { setConfirmDeleteVisible(false); void onDeleteRoutine(routine.id); }}
      />
    </Modal>
  );
};
