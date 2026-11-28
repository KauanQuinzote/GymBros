import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { WorkoutRoutine, WorkoutSession, WorkoutSetLog, ExerciseDefinition } from '../../../shared/types';
import {
  DEFAULT_REST_TIMER_SETTINGS,
  LocalStorageService,
  RestTimerSettings,
} from '../../../shared/services/storage';
import { supabase, isSupabaseConfigured } from '../../../shared/services/supabaseClient';
import { NotificationService } from '../../../shared/services/notifications';
import { useAuth } from '../../auth/context/AuthContext';
import { RestTimerFeedbackService } from '../services/restTimerFeedback';
import { useCommunity } from '../../communities';
import { shouldNotifyWorkoutStart } from '../domain/shouldNotifyWorkoutStart';

interface WorkoutContextType {
  activeSession: WorkoutSession | null;
  partnerActiveSession: WorkoutSession | null;
  currentSetLogs: WorkoutSetLog[];
  partnerSetLogs: WorkoutSetLog[];
  routines: WorkoutRoutine[];
  startWorkout: (routine: WorkoutRoutine) => Promise<void>;
  logSet: (exerciseName: string, weightKg: number, reps: number) => Promise<void>;
  finishWorkout: () => Promise<{ broPointsEarned: number }>;
  cancelWorkout: () => Promise<void>;
  restTimerSeconds: number;
  isTimerRunning: boolean;
  startRestTimer: (duration?: number) => void;
  restTimerSettings: RestTimerSettings;
  updateRestTimerSettings: (settings: RestTimerSettings) => Promise<void>;
  addRoutine: (title: string, targetMuscle: string) => Promise<WorkoutRoutine>;
  addExerciseToRoutine: (routineId: string, name: string, sets: number, reps: number, muscle: string) => Promise<void>;
  getLastExerciseLog: (exerciseName: string) => Promise<WorkoutSetLog | null>;
}

const WorkoutContext = createContext<WorkoutContextType>({} as WorkoutContextType);

export const WorkoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeProfile, partnerProfile, profiles, trackPresenceStatus, addBroPoints, incrementStreak } = useAuth();
  const { memberIds } = useCommunity();
  // Lido no handler de tempo real para nao recriar a inscricao a cada recarga de membros.
  const memberIdsRef = React.useRef(memberIds);
  memberIdsRef.current = memberIds;

  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
  const [partnerActiveSession, setPartnerActiveSession] = useState<WorkoutSession | null>(null);
  const [currentSetLogs, setCurrentSetLogs] = useState<WorkoutSetLog[]>([]);
  const [partnerSetLogs, setPartnerSetLogs] = useState<WorkoutSetLog[]>([]);

  const [restTimerSeconds, setRestTimerSeconds] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [restTimerSettings, setRestTimerSettings] = useState<RestTimerSettings>(
    DEFAULT_REST_TIMER_SETTINGS,
  );
  const timerCompletedRef = useRef(false);

  useEffect(() => {
    LocalStorageService.getRestTimerSettings().then(setRestTimerSettings);
  }, []);

  const updateRestTimerSettings = async (settings: RestTimerSettings): Promise<void> => {
    setRestTimerSettings(settings);
    await LocalStorageService.saveRestTimerSettings(settings);
  };

  // Inicializa o serviço de notificações nativas
  useEffect(() => {
    NotificationService.init();
  }, []);

  useEffect(() => {
    if (!activeProfile) {
      setRoutines([]);
      return;
    }
    const loadRoutines = async () => {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase
            .from('routines')
            .select('*')
            .eq('created_by', activeProfile.id);
          if (!error && data) {
            setRoutines(data as WorkoutRoutine[]);
            return;
          }
        } catch (e) {
          console.warn('Erro ao carregar fichas do Supabase:', e);
        }
      }
      const localRoutines = await LocalStorageService.getRoutines(activeProfile.id);
      setRoutines(localRoutines);
    };

    loadRoutines();
  }, [activeProfile]);

  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && restTimerSeconds > 0) {
      interval = setInterval(() => {
        setRestTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (isTimerRunning && restTimerSeconds === 0) {
      setIsTimerRunning(false);
      if (!timerCompletedRef.current) {
        timerCompletedRef.current = true;
        RestTimerFeedbackService.playCompletionFeedback(restTimerSettings).catch((error) => {
          console.warn('Falha ao reproduzir feedback do timer:', error);
        });
      }
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, restTimerSeconds, restTimerSettings]);

  const startRestTimer = (duration?: number) => {
    timerCompletedRef.current = false;
    setRestTimerSeconds(duration ?? restTimerSettings.defaultRestDuration);
    setIsTimerRunning(true);
  };

  const stopRestTimer = () => {
    timerCompletedRef.current = true;
    setIsTimerRunning(false);
    setRestTimerSeconds(restTimerSettings.defaultRestDuration);
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const subscription = supabase
      .channel('public:workout_sessions')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'workout_sessions' },
        (payload) => {
          const updated = payload.new as WorkoutSession;
          if (!updated || !updated.user_id) return;

          // Se a sessão for do partner estático, atualiza o partnerActiveSession
          if (partnerProfile && updated.user_id === partnerProfile.id) {
            if (updated.status === 'in_progress') {
              setPartnerActiveSession(updated);
            } else {
              setPartnerActiveSession(null);
            }
          }

          // Se outro bro da comunidade acabou de iniciar um treino, dispara a notificação no celular
          const event = { eventType: payload.eventType, session: updated };
          if (shouldNotifyWorkoutStart(event, activeProfile?.id, memberIdsRef.current)) {
            const bro = profiles.find((p) => p.id === updated.user_id);
            const broName = bro?.name || 'Seu Bro';
            const routineName = updated.routine_name || 'Treino';
            NotificationService.notifyWorkoutStarted(broName, routineName);
          }
        }
      )
      .subscribe();

    return () => {
      if (supabase) {
        supabase.removeChannel(subscription);
      }
    };
  }, [activeProfile, partnerProfile, profiles]);

  const addRoutine = async (title: string, targetMuscle: string): Promise<WorkoutRoutine> => {
    const newRoutine: WorkoutRoutine = {
      id: `routine_${Date.now()}`,
      title,
      target_muscle: targetMuscle,
      created_by: activeProfile?.id,
      exercises: [],
    };

    const updated = [...routines, newRoutine];
    setRoutines(updated);
    await LocalStorageService.addRoutine(newRoutine);

    if (isSupabaseConfigured && supabase) {
      await supabase.from('routines').insert({
        id: newRoutine.id,
        title: newRoutine.title,
        target_muscle: newRoutine.target_muscle,
        created_by: activeProfile?.id,
        exercises: [],
      });
    }

    return newRoutine;
  };

  const addExerciseToRoutine = async (
    routineId: string,
    name: string,
    sets: number,
    reps: number,
    muscle: string
  ): Promise<void> => {
    const targetRoutine = routines.find((r) => r.id === routineId);
    if (!targetRoutine) return;

    const newExercise: ExerciseDefinition = {
      id: `ex_${Date.now()}`,
      name,
      defaultSets: sets,
      defaultReps: reps,
      targetMuscle: muscle || targetRoutine.target_muscle,
    };

    const updatedRoutine: WorkoutRoutine = {
      ...targetRoutine,
      exercises: [...targetRoutine.exercises, newExercise],
    };

    const updatedRoutines = routines.map((r) => (r.id === routineId ? updatedRoutine : r));
    setRoutines(updatedRoutines);
    await LocalStorageService.updateRoutine(updatedRoutine);

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('routines')
        .update({ exercises: updatedRoutine.exercises })
        .eq('id', routineId);
    }
  };

  const startWorkout = async (routine: WorkoutRoutine) => {
    if (!activeProfile) return;

    const newSession: WorkoutSession = {
      id: `session_${Date.now()}`,
      user_id: activeProfile.id,
      routine_id: routine.id,
      routine_name: routine.title,
      status: 'in_progress',
      current_exercise: routine.exercises[0]?.name || 'Exercício Inicial',
      current_set: 1,
      current_weight_kg: 0,
      bro_points_earned: 50,
      started_at: new Date().toISOString(),
    };

    setActiveSession(newSession);
    setCurrentSetLogs([]);
    await LocalStorageService.saveSession(newSession);

    // Atualiza status de presença imediatamente para a comunidade
    await trackPresenceStatus('TRAINING', {
      routine_name: newSession.routine_name,
      current_exercise: newSession.current_exercise,
      current_set: newSession.current_set,
      current_weight_kg: newSession.current_weight_kg,
    });

    if (isSupabaseConfigured && supabase) {
      await supabase.from('workout_sessions').insert(newSession);
    }
  };

  const logSet = async (exerciseName: string, weightKg: number, reps: number) => {
    if (!activeSession) return;

    const setNumber = currentSetLogs.filter((s) => s.exercise_name === exerciseName).length + 1;
    const isPR = weightKg >= 100 || (setNumber === 1 && weightKg > 50);

    const newLog: WorkoutSetLog = {
      id: `log_${Date.now()}`,
      session_id: activeSession.id,
      exercise_name: exerciseName,
      set_number: setNumber,
      weight_kg: weightKg,
      reps: reps,
      is_pr: isPR,
      created_at: new Date().toISOString(),
    };

    const updatedLogs = [...currentSetLogs, newLog];
    setCurrentSetLogs(updatedLogs);

    const pointsGained = 10 + (isPR ? 25 : 0);
    const updatedSession: WorkoutSession = {
      ...activeSession,
      current_exercise: exerciseName,
      current_set: setNumber + 1,
      current_weight_kg: weightKg,
      bro_points_earned: activeSession.bro_points_earned + pointsGained,
    };

    setActiveSession(updatedSession);
    await LocalStorageService.saveSession(updatedSession);
    await LocalStorageService.saveSetLog(activeSession.id, newLog);

    await trackPresenceStatus('TRAINING', {
      routine_name: updatedSession.routine_name,
      current_exercise: updatedSession.current_exercise,
      current_set: updatedSession.current_set,
      current_weight_kg: updatedSession.current_weight_kg,
    });

    if (isSupabaseConfigured && supabase) {
      await supabase.from('workout_sessions').update(updatedSession).eq('id', activeSession.id);
      await supabase.from('workout_logs').insert(newLog);
    }

    startRestTimer(60);
  };

  const finishWorkout = async (): Promise<{ broPointsEarned: number }> => {
    if (!activeSession) return { broPointsEarned: 0 };

    stopRestTimer();

    const totalEarned = activeSession.bro_points_earned + 100;
    const completedSession: WorkoutSession = {
      ...activeSession,
      status: 'completed',
      ended_at: new Date().toISOString(),
      bro_points_earned: totalEarned,
    };

    await LocalStorageService.saveSession(completedSession);
    await addBroPoints(totalEarned);
    await incrementStreak();

    // Retorna a presença para ONLINE após o treino
    await trackPresenceStatus('ONLINE');

    if (isSupabaseConfigured && supabase) {
      await supabase.from('workout_sessions').update(completedSession).eq('id', activeSession.id);
    }

    setActiveSession(null);
    setCurrentSetLogs([]);
    return { broPointsEarned: totalEarned };
  };

  const cancelWorkout = async () => {
    stopRestTimer();

    if (activeSession && isSupabaseConfigured && supabase) {
      await supabase.from('workout_sessions').update({ status: 'cancelled' }).eq('id', activeSession.id);
    }
    await trackPresenceStatus('ONLINE');
    setActiveSession(null);
    setCurrentSetLogs([]);
  };

  return (
    <WorkoutContext.Provider
      value={{
        activeSession,
        partnerActiveSession,
        currentSetLogs,
        partnerSetLogs,
        routines,
        startWorkout,
        logSet,
        finishWorkout,
        cancelWorkout,
        restTimerSeconds,
        isTimerRunning,
        startRestTimer,
        restTimerSettings,
        updateRestTimerSettings,
        addRoutine,
        addExerciseToRoutine,
        getLastExerciseLog: LocalStorageService.getLastExerciseLog.bind(LocalStorageService),
      }}
    >
      {children}
    </WorkoutContext.Provider>
  );
};

export const useWorkout = () => useContext(WorkoutContext);
