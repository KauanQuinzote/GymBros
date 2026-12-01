import React from 'react';
import { View } from 'react-native';
import { Text, TextInput } from '../../../shared/components/ui';
import { CardioModality } from '../../../shared/types';
import { CardioMetricFactory, CardioMetricKey } from '../domain/cardio';
import { CardioMetricValues, CardioService, parseMetric } from '../services/cardioService';

interface CardioMetricsInputGridProps {
  modality: CardioModality;
  values: CardioMetricValues;
  errors: Partial<Record<CardioMetricKey, string>>;
  onChange: (key: CardioMetricKey, value: string) => void;
}

/** Campos dinâmicos de métricas, montados pela CardioMetricFactory para a modalidade. */
export const CardioMetricsInputGrid: React.FC<CardioMetricsInputGridProps> = ({
  modality, values, errors, onChange,
}) => {
  const definition = CardioMetricFactory.create(modality);
  const distance = parseMetric(values.distance_km);
  const duration = parseMetric(values.duration_minutes);
  const pace =
    definition.derivesPace && distance !== null && duration !== null
      ? CardioService.formatPace(distance, duration)
      : null;

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap -mx-1">
        {definition.fields.map((field) => (
          <View key={field.key} className="w-1/2 px-1 mb-2">
            <Text className="text-slate-400 text-xs font-semibold mb-1">
              {field.label} ({field.unit}){field.required ? ' *' : ''}
            </Text>
            <TextInput
              accessibilityLabel={`${field.label} em ${field.unit}`}
              className={`bg-slate-900 text-white rounded-xl min-h-[44px] px-3 text-xl font-num border tabular-nums ${
                errors[field.key] ? 'border-rose-500' : 'border-slate-800'
              }`}
              keyboardType="numeric"
              value={values[field.key] ?? ''}
              onChangeText={(text) => onChange(field.key, text)}
            />
            {errors[field.key] && (
              <Text className="text-rose-500 text-[11px] mt-1">{errors[field.key]}</Text>
            )}
          </View>
        ))}
      </View>

      {definition.derivesPace && (
        <View className="flex-row items-center justify-between bg-slate-950 border border-slate-800 rounded-xl px-3 min-h-[44px]">
          <Text className="text-slate-400 text-xs font-semibold">Ritmo (pace)</Text>
          <Text className="text-emerald-400 text-lg font-num tabular-nums">
            {pace ? `${pace} min/km` : '--:--'}
          </Text>
        </View>
      )}
    </View>
  );
};
