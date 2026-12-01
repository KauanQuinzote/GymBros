import React from 'react';
import { View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { SectionHeader } from '../../../shared/components/SectionHeader';
import { WorkoutSession } from '../../../shared/types';
import { CardioService } from '../../workout';

interface SessionsHistoryListProps {
  sessions: WorkoutSession[];
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const minutesOf = (sess: WorkoutSession) =>
  sess.ended_at ? Math.max(0, Math.round((new Date(sess.ended_at).getTime() - new Date(sess.started_at).getTime()) / 60000)) : null;

/** Histórico em lista (design v2): data em destaque, treino, duração e pontos. */
export const SessionsHistoryList: React.FC<SessionsHistoryListProps> = ({ sessions }) => (
  <View>
    <SectionHeader title="Histórico de treinos" />
    {sessions.length > 0 ? (
      <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
        {sessions.map((sess, idx) => {
          const date = new Date(sess.started_at);
          const minutes = minutesOf(sess);
          return (
            <View key={sess.id} className={`flex-row items-center gap-3.5 px-3.5 py-3 ${idx < sessions.length - 1 ? 'border-b border-slate-800' : ''}`}>
              <View className="w-10 items-center">
                <Text className="text-slate-50 text-[22px] leading-6 font-num">{date.getDate()}</Text>
                <Text className="text-slate-400 text-[10px] font-semibold uppercase tracking-widest">{MONTHS[date.getMonth()]}</Text>
              </View>
              <View className="flex-1 min-w-0 gap-0.5">
                <Text className="text-slate-50 text-[15px] font-semibold" numberOfLines={1}>{sess.routine_name}</Text>
                {minutes !== null && (
                  <Text className="text-slate-400 text-[13px]">
                    <Text className="text-slate-300 text-[15px] font-num">{minutes}</Text> min
                  </Text>
                )}
                {sess.cardio_summary && (
                  <Text className="text-emerald-400 text-[13px] font-semibold tabular-nums">
                    {CardioService.describeSummary(sess.cardio_summary)}
                  </Text>
                )}
              </View>
              <Text className="text-amber-400 text-lg font-num">+{sess.bro_points_earned}</Text>
            </View>
          );
        })}
      </View>
    ) : (
      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-4 items-center">
        <Text className="text-slate-500 text-[13px]">Nenhum treino registrado ainda.</Text>
      </View>
    )}
  </View>
);
