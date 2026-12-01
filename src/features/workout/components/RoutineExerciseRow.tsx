
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { Check, Edit3, Trash2, X } from 'lucide-react-native';
import { ExerciseDefinition } from '../../../shared/types';

interface RoutineExerciseRowProps {
  exercise: ExerciseDefinition;
  onSave: (updates: {
    name: string;
    defaultSets: number;
    defaultReps: number;
  }) => void;
  onRemove: () => void;
}

export const RoutineExerciseRow: React.FC<RoutineExerciseRowProps> = ({
  exercise,
  onSave,
  onRemove,
}) => {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(exercise.name);
  const [sets, setSets] = useState(String(exercise.defaultSets));
  const [reps, setReps] = useState(String(exercise.defaultReps));

  const handleSave = () => {
    const trimmed = name.trim() || exercise.name;
    const parsedSets = Math.max(
      1,
      parseInt(sets, 10) || exercise.defaultSets
    );
    const parsedReps = Math.max(
      1,
      parseInt(reps, 10) || exercise.defaultReps
    );

    onSave({
      name: trimmed,
      defaultSets: parsedSets,
      defaultReps: parsedReps,
    });

    setEditing(false);
  };

  const handleCancel = () => {
    setName(exercise.name);
    setSets(String(exercise.defaultSets));
    setReps(String(exercise.defaultReps));
    setEditing(false);
  };

  if (editing) {
    return (
      <View className="bg-slate-950 border border-slate-800 rounded-2xl p-4 gap-2">
        <TextInput
          className="bg-slate-900 text-slate-50 rounded-xl px-4 py-2 min-h-[44px] border border-slate-800 text-sm w-full"
          value={name}
          onChangeText={setName}
          placeholder="Nome do exercício"
          placeholderTextColor="#94a3b8"
        />

        <View className="flex-row items-center gap-2">
          <TextInput
            className="flex-1 min-w-0 bg-slate-900 text-slate-50 rounded-xl px-2 py-2 min-h-[44px] border border-slate-800 text-sm text-center tabular-nums"
            keyboardType="numeric"
            value={sets}
            onChangeText={setSets}
            accessibilityLabel="Séries"
          />

          <Text className="text-slate-400 text-xs font-semibold">x</Text>

          <TextInput
            className="flex-1 min-w-0 bg-slate-900 text-slate-50 rounded-xl px-2 py-2 min-h-[44px] border border-slate-800 text-sm text-center tabular-nums"
            keyboardType="numeric"
            value={reps}
            onChangeText={setReps}
            accessibilityLabel="Repetições"
          />

          <TouchableOpacity
            className="bg-emerald-500/20 hover:bg-emerald-500/30 rounded-xl min-h-[44px] min-w-[44px] items-center justify-center transition-all duration-300"
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel="Salvar exercício"
          >
            <Check className="text-emerald-400" size={18} />
          </TouchableOpacity>

          <TouchableOpacity
            className="bg-slate-800 hover:bg-slate-700 rounded-xl min-h-[44px] min-w-[44px] items-center justify-center transition-all duration-300"
            onPress={handleCancel}
            accessibilityRole="button"
            accessibilityLabel="Cancelar edição"
          >
            <X className="text-slate-400" size={18} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View className="bg-slate-950 border border-slate-800 rounded-2xl px-4 py-2 flex-row items-center justify-between gap-2">
      <View className="flex-1 min-w-0">
        <Text
          className="text-slate-50 text-sm font-semibold"
          numberOfLines={1}
        >
          {exercise.name}
        </Text>

        <Text
          className="text-slate-400 text-xs tabular-nums"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {exercise.defaultSets}x{exercise.defaultReps}
        </Text>
      </View>

      <View className="flex-row items-center gap-2">
        <TouchableOpacity
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-slate-800 transition-all duration-300"
          onPress={() => setEditing(true)}
          accessibilityRole="button"
          accessibilityLabel={`Editar ${exercise.name}`}
        >
          <Edit3 className="text-blue-500" size={17} />
        </TouchableOpacity>

        <TouchableOpacity
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-slate-800 transition-all duration-300"
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Remover ${exercise.name}`}
        >
          <Trash2 className="text-rose-500" size={17} />
        </TouchableOpacity>
      </View>
    </View>
  );
};
