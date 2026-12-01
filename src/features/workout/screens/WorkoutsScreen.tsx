import React from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '../../../shared/components/ui';
import { Dumbbell } from 'lucide-react-native';
import { ScreenTitle } from '../../../shared/components/ScreenTitle';
import { useWorkoutsHub } from '../hooks/useWorkoutsHub';
import { ActiveSessionResumeBanner } from '../components/ActiveSessionResumeBanner';
import { WorkoutsHero } from '../components/WorkoutsHero';
import { RoutineCard } from '../components/RoutineCard';
import { RoutineDetailModal } from '../components/RoutineDetailModal';
import { CreateRoutineModal } from '../components/CreateRoutineModal';
import { CreateExerciseModal } from '../components/CreateExerciseModal';
import { PartnerWorkoutStatusBanner } from '../components/PartnerWorkoutStatusBanner';
import { useAuth } from '../../auth';

interface WorkoutsScreenProps {
  onStartWorkout?: () => void;
}

export const WorkoutsScreen: React.FC<WorkoutsScreenProps> = ({ onStartWorkout }) => {
  const hub = useWorkoutsHub(onStartWorkout);
  const { profiles } = useAuth();
  const partnerSession = hub.partnerActiveSession;
  const partnerName = partnerSession
    ? profiles.find((profile) => profile.id === partnerSession.user_id)?.name || 'Seu Bro'
    : null;

  return (
    <View className="flex-1 bg-slate-950">
      <ScreenTitle label="Suas fichas" title="Treinos" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <View className="w-full max-w-5xl mx-auto">
          {partnerSession ? (
            <PartnerWorkoutStatusBanner
              session={partnerSession}
              broName={partnerName || 'Seu Bro'}
            />
          ) : null}
          {hub.activeSession && hub.isSessionMinimized ? (
            <ActiveSessionResumeBanner session={hub.activeSession} onResume={hub.handleResumeWorkout} />
          ) : null}

          <WorkoutsHero
            routineCount={hub.routines.length}
            totalSetsCount={hub.totalSetsCount}
            onCreateRoutine={() => hub.setCreateRoutineVisible(true)}
            onStartFreeWorkout={hub.handleStartFreeWorkout}
          />

          <View className="px-4 md:px-6 pt-2.5 flex-col md:flex-row md:flex-wrap gap-3">
            {hub.routines.length === 0 ? (
              <View className="w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 items-center gap-2">
                <Dumbbell className="text-slate-500" size={28} />
                <Text className="text-slate-300 text-sm font-semibold">Nenhuma ficha criada ainda</Text>
                <Text className="text-slate-500 text-xs text-center">
                  Crie sua primeira ficha ou comece um treino livre acima.
                </Text>
              </View>
            ) : (
              hub.routines.map((routine) => (
                <View key={routine.id} className="w-full md:w-[48%]">
                  <RoutineCard
                    routine={routine}
                    onManage={() => hub.setSelectedRoutineId(routine.id)}
                    onStartWorkout={() => hub.handleStartRoutine(routine)}
                  />
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <CreateRoutineModal
        visible={hub.createRoutineVisible}
        title={hub.newTitle}
        target={hub.newTarget}
        onChangeTitle={hub.setNewTitle}
        onChangeTarget={hub.setNewTarget}
        onClose={() => hub.setCreateRoutineVisible(false)}
        onSubmit={hub.handleCreateRoutine}
      />

      <RoutineDetailModal
        visible={Boolean(hub.selectedRoutine) && !hub.createExerciseVisible}
        routine={hub.selectedRoutine}
        onClose={() => hub.setSelectedRoutineId(null)}
        onUpdateRoutine={hub.updateRoutine}
        onDeleteRoutine={hub.handleDeleteRoutine}
        onAddExercisePress={() => hub.setCreateExerciseVisible(true)}
        onUpdateExercise={hub.updateExerciseInRoutine}
        onRemoveExercise={hub.removeExerciseFromRoutine}
      />

      <CreateExerciseModal
        visible={hub.createExerciseVisible}
        routineTitle={hub.selectedRoutine?.title}
        exName={hub.exName}
        exSets={hub.exSets}
        exReps={hub.exReps}
        onChangeName={hub.setExName}
        onChangeSets={hub.setExSets}
        onChangeReps={hub.setExReps}
        onClose={() => hub.setCreateExerciseVisible(false)}
        onSubmit={hub.handleAddExercise}
      />
    </View>
  );
};
