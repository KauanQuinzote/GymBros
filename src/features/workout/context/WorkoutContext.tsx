import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  WorkoutRoutine,
  WorkoutSession,
  WorkoutSetLog,
  ExerciseDefinition,
  CardioLogEntry,
  CardioModality,
  CardioSessionSummary,
} from '../../../shared/types';
import {
  DEFAULT_REST_TIMER_SETTINGS,
  LocalStorageService,
  RestTimerSettings,
} from '../../../shared/services/storage';
import { supabase, isSupabaseConfigured } from '../../../shared/services/supabaseClient';
import { NotificationService } from '../../../shared/services/notifications';
import { useAuth } from '../../auth/context/AuthContext';
import { generateUuid, toSupabaseSessionPayload } from '../utils/workoutFormatters';
import { RestTimerFeedbackService } from '../services/restTimerFeedback';
import { useCommunity } from '../../communities';
import { shouldNotifyWorkoutStart } from '../domain/shouldNotifyWorkoutStart';
import { CardioMetricValues, CardioService } from '../services/cardioService';
import { AdvancedSetOptions, AdvancedSetOptionsSchema } from '../domain/setTypes';
import { WorkoutCalculatorService } from '../services/workoutCalculator';
import { Achievement, AchievementService, AchievementStatus } from '../../gamification';

export interface FinishWorkoutResult {
  broPointsEarned: number;
  cardioSummary?: CardioSessionSummary;
  /** Conquistas desbloqueadas por este treino. */
  newAchievements: Achievement[];
  /** Bro Points creditados pelas conquistas (além de broPointsEarned). */
  achievementPoints: number;
  /** Conquista mais perto de desbloquear, para o resumo do treino. */
  nextAchievement?: AchievementStatus | null;
}

interface WorkoutContextType {
  activeSession: WorkoutSession | null;
  partnerActiveSession: WorkoutSession | null;
  currentSetLogs: WorkoutSetLog[];
  partnerSetLogs: WorkoutSetLog[];
  routines: WorkoutRoutine[];
  isSessionMinimized: boolean;
  startWorkout: (routine: WorkoutRoutine) => Promise<void>;
  minimizeWorkout: () => void;
  resumeWorkout: () => void;
  logSet: (
    exerciseName: string,
    weightKg: number,
    reps: number,
    options?: AdvancedSetOptions
  ) => Promise<void>;
  finishWorkout: () => Promise<FinishWorkoutResult>;
  cardioLogs: CardioLogEntry[];
  /** Registra um cardio na sessão ativa. Retorna false se não houver sessão ou as métricas forem inválidas. */
  logCardio: (modality: CardioModality, values: CardioMetricValues) => Promise<boolean>;
  cancelWorkout: () => Promise<void>;
  restTimerSeconds: number;
  isTimerRunning: boolean;
  startRestTimer: (duration?: number) => void;
  restTimerSettings: RestTimerSettings;
  updateRestTimerSettings: (settings: RestTimerSettings) => Promise<void>;
  addRoutine: (title: string, targetMuscle: string) => Promise<WorkoutRoutine>;
  updateRoutine: (routineId: string, updates: { title: string; target_muscle: string }) => Promise<void>;
  deleteRoutine: (routineId: string) => Promise<void>;
  addExerciseToRoutine: (routineId: string, name: string, sets: number, reps: number, muscle: string) => Promise<void>;
  updateExerciseInRoutine: (
    routineId: string,
    exerciseId: string,
    updates: Partial<Pick<ExerciseDefinition, 'name' | 'defaultSets' | 'defaultReps' | 'targetMuscle'>>
  ) => Promise<void>;
  removeExerciseFromRoutine: (routineId: string, exerciseId: string) => Promise<void>;
  getLastExerciseLog: (exerciseName: string) => Promise<WorkoutSetLog | null>;
}

const WorkoutContext = createContext<WorkoutContextType>({} as WorkoutContextType);

const logSupabaseError = (op: string, res: { error?: unknown } | null | undefined) => {
  if (res?.error) {
    console.warn(`[Supabase ${op}]`, res.error);
  }
};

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
  const [cardioLogs, setCardioLogs] = useState<CardioLogEntry[]>([]);
  const [isSessionMinimized, setIsSessionMinimized] = useState(false);

  const [restTimerSeconds, setRestTimerSeconds] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [restTimerSettings, setRestTimerSettings] = useState<RestTimerSettings>(
    DEFAULT_REST_TIMER_SETTINGS,
  );
  const timerCompletedRef = useRef(false);
  const previousProfileIdRef = useRef<string | null | undefined>(undefined);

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

  const activeProfileId = activeProfile?.id;

  useEffect(() => {
    if (previousProfileIdRef.current === activeProfileId) return;
    previousProfileIdRef.current = activeProfileId;

    setActiveSession((currentSession) =>
      activeProfileId && currentSession?.user_id === activeProfileId
        ? currentSession
        : null
    );
    setPartnerActiveSession(null);
    setCurrentSetLogs([]);
    setPartnerSetLogs([]);
    setIsSessionMinimized(false);
    timerCompletedRef.current = true;
    setIsTimerRunning(false);
    setRestTimerSeconds(60);
  }, [activeProfileId]);

  useEffect(() => {
    if (!activeProfileId) {
      setRoutines([]);
      return;
    }
    const loadRoutines = async () => {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase
            .from('routines')
            .select('*')
            .eq('created_by', activeProfileId);
          if (!error && data) {
            setRoutines(data as WorkoutRoutine[]);
            return;
          }
        } catch (e) {
          console.warn('Erro ao carregar fichas do Supabase:', e);
        }
      }
      const localRoutines = await LocalStorageService.getRoutines(activeProfileId);
      setRoutines(localRoutines);
    };

    loadRoutines();
  }, [activeProfileId]);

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
            NotificationService.notifyWorkoutStarted(
              broName,
              routineName,
              updated.user_id,
              updated.id
            );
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
      id: generateUuid(),
      title,
      target_muscle: targetMuscle,
      created_by: activeProfile?.id,
      exercises: [],
    };

    const updated = [...routines, newRoutine];
    setRoutines(updated);
    await LocalStorageService.addRoutine(newRoutine);

    if (isSupabaseConfigured && supabase) {
      logSupabaseError(
        'routines.insert',
        await supabase.from('routines').insert({
          id: newRoutine.id,
          title: newRoutine.title,
          target_muscle: newRoutine.target_muscle,
          created_by: activeProfile?.id,
          exercises: [],
        })
      );
    }

    return newRoutine;
  };

  const persistRoutineUpdate = async (
    updatedRoutine: WorkoutRoutine,
    supabaseFields: Partial<Pick<WorkoutRoutine, 'title' | 'target_muscle' | 'exercises'>>
  ): Promise<void> => {
    setRoutines((prev) => prev.map((r) => (r.id === updatedRoutine.id ? updatedRoutine : r)));
    await LocalStorageService.updateRoutine(updatedRoutine);

    if (isSupabaseConfigured && supabase) {
      logSupabaseError(
        'routines.update',
        await supabase.from('routines').update(supabaseFields).eq('id', updatedRoutine.id)
      );
    }
  };

  const updateRoutine = async (
    routineId: string,
    updates: { title: string; target_muscle: string }
  ): Promise<void> => {
    const targetRoutine = routines.find((r) => r.id === routineId);
    if (!targetRoutine) return;

    await persistRoutineUpdate(
      { ...targetRoutine, title: updates.title, target_muscle: updates.target_muscle },
      { title: updates.title, target_muscle: updates.target_muscle }
    );
  };

  const deleteRoutine = async (routineId: string): Promise<void> => {
    setRoutines((prev) => prev.filter((r) => r.id !== routineId));
    await LocalStorageService.deleteRoutine(routineId);

    if (isSupabaseConfigured && supabase) {
      logSupabaseError(
        'routines.delete',
        await supabase.from('routines').delete().eq('id', routineId)
      );
    }
  };

  const persistRoutineExercises = async (
    routineId: string,
    updatedExercises: ExerciseDefinition[]
  ): Promise<void> => {
    const targetRoutine = routines.find((r) => r.id === routineId);
    if (!targetRoutine) return;

    await persistRoutineUpdate(
      { ...targetRoutine, exercises: updatedExercises },
      { exercises: updatedExercises }
    );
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

    await persistRoutineExercises(routineId, [...targetRoutine.exercises, newExercise]);
  };

  const updateExerciseInRoutine = async (
    routineId: string,
    exerciseId: string,
    updates: Partial<Pick<ExerciseDefinition, 'name' | 'defaultSets' | 'defaultReps' | 'targetMuscle'>>
  ): Promise<void> => {
    const targetRoutine = routines.find((r) => r.id === routineId);
    if (!targetRoutine) return;

    const updatedExercises = targetRoutine.exercises.map((ex) =>
      ex.id === exerciseId ? { ...ex, ...updates } : ex
    );
    await persistRoutineExercises(routineId, updatedExercises);
  };

  const removeExerciseFromRoutine = async (
    routineId: string,
    exerciseId: string
  ): Promise<void> => {
    const targetRoutine = routines.find((r) => r.id === routineId);
    if (!targetRoutine) return;

    const updatedExercises = targetRoutine.exercises.filter((ex) => ex.id !== exerciseId);
    await persistRoutineExercises(routineId, updatedExercises);
  };

  const minimizeWorkout = () => {
    if (activeSession) {
      setIsSessionMinimized(true);
    }
  };

  const resumeWorkout = () => {
    setIsSessionMinimized(false);
  };

  const startWorkout = async (routine: WorkoutRoutine) => {
    if (!activeProfile) return;

    const newSession: WorkoutSession = {
      id: generateUuid(),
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
    setCardioLogs([]);
    setIsSessionMinimized(false);
    await LocalStorageService.saveSession(newSession);

    // Atualiza status de presença imediatamente para a comunidade
    await trackPresenceStatus('TRAINING', {
      routine_name: newSession.routine_name,
      current_exercise: newSession.current_exercise,
      current_set: newSession.current_set,
      current_weight_kg: newSession.current_weight_kg,
    });

    if (isSupabaseConfigured && supabase) {
      logSupabaseError(
        'workout_sessions.insert',
        await supabase.from('workout_sessions').insert(toSupabaseSessionPayload(newSession))
      );
    }
  };

  const logSet = async (
    exerciseName: string,
    weightKg: number,
    reps: number,
    options?: AdvancedSetOptions
  ) => {
    if (!activeSession) return;

    const parsedOptions = AdvancedSetOptionsSchema.safeParse(options ?? {});
    if (!parsedOptions.success) {
      console.warn('[logSet] Opções de série inválidas:', parsedOptions.error.issues);
      return;
    }
    const { setType = 'normal', dropsetSubsets, bisetLinkedExercise, skipRestTimer } = parsedOptions.data;

    const setNumber = currentSetLogs.filter((s) => s.exercise_name === exerciseName).length + 1;
    const isPR =
      WorkoutCalculatorService.isPrEligible(setType) &&
      (weightKg >= 100 || (setNumber === 1 && weightKg > 50));

    const newLog: WorkoutSetLog = {
      id: generateUuid(),
      session_id: activeSession.id,
      exercise_name: exerciseName,
      set_number: setNumber,
      weight_kg: weightKg,
      reps: reps,
      is_pr: isPR,
      set_type: setType,
      ...(setType === 'dropset' && dropsetSubsets ? { dropset_subsets: dropsetSubsets } : {}),
      ...(setType === 'biset' && bisetLinkedExercise ? { biset_linked_exercise: bisetLinkedExercise } : {}),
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
      logSupabaseError(
        'workout_sessions.update(logSet)',
        await supabase
          .from('workout_sessions')
          .update(toSupabaseSessionPayload(updatedSession))
          .eq('id', activeSession.id)
      );
      logSupabaseError('workout_logs.insert', await supabase.from('workout_logs').insert(newLog));
    }

    if (!skipRestTimer) {
      startRestTimer(60);
    }
  };

  const logCardio = async (modality: CardioModality, values: CardioMetricValues): Promise<boolean> => {
    if (!activeSession) return false;
    if (!CardioService.validateMetrics(modality, values).valid) return false;

    const entry = CardioService.buildEntry(modality, values, {
      id: generateUuid(),
      workoutId: activeSession.id,
      createdAt: new Date().toISOString(),
    });
    setCardioLogs((prev) => [...prev, entry]);

    const updatedSession: WorkoutSession = {
      ...activeSession,
      bro_points_earned: activeSession.bro_points_earned + 10,
    };
    setActiveSession(updatedSession);
    await LocalStorageService.saveSession(updatedSession);
    await LocalStorageService.saveCardioLog(activeSession.id, entry);

    if (isSupabaseConfigured && supabase) {
      logSupabaseError(
        'workout_sessions.update(logCardio)',
        await supabase
          .from('workout_sessions')
          .update(toSupabaseSessionPayload(updatedSession))
          .eq('id', activeSession.id)
      );
      logSupabaseError('cardio_logs.insert', await supabase.from('cardio_logs').insert(entry));
    }
    return true;
  };

  // Referência estável: consumidores usam em dependências de efeito.
  const getLastExerciseLog = useCallback(
    (exerciseName: string) => LocalStorageService.getLastExerciseLog(exerciseName),
    []
  );

  const finishWorkout = async (): Promise<FinishWorkoutResult> => {
    const nothingEarned: FinishWorkoutResult = { broPointsEarned: 0, newAchievements: [], achievementPoints: 0 };
    if (!activeSession) return nothingEarned;
    // Treino vazio não conta: sem pontos, sequência, histórico ou conquistas
    if (currentSetLogs.length === 0 && cardioLogs.length === 0) {
      await cancelWorkout();
      return nothingEarned;
    }

    stopRestTimer();

    const totalEarned = activeSession.bro_points_earned + 100;
    const cardioSummary = CardioService.summarize(cardioLogs) ?? undefined;
    const completedSession: WorkoutSession = {
      ...activeSession,
      status: 'completed',
      ended_at: new Date().toISOString(),
      bro_points_earned: totalEarned,
      ...(cardioSummary ? { cardio_summary: cardioSummary } : {}),
    };

    await LocalStorageService.saveSession(completedSession);
    await addBroPoints(totalEarned);
    // Dia em que o treino começou (o mesmo do histórico): treino que passa da meia-noite não pula um dia
    await incrementStreak(new Date(activeSession.started_at));

    // Retorna a presença para ONLINE após o treino
    await trackPresenceStatus('ONLINE');

    if (isSupabaseConfigured && supabase) {
      logSupabaseError(
        'workout_sessions.update(finish)',
        await supabase
          .from('workout_sessions')
          .update(toSupabaseSessionPayload(completedSession))
          .eq('id', activeSession.id)
      );
    }

    // Avalia as conquistas com o treino já salvo; uma falha aqui nunca impede concluir o treino.
    let newAchievements: Achievement[] = [];
    let achievementPoints = 0;
    let nextAchievement: AchievementStatus | null = null;
    if (activeProfile) {
      try {
        const synced = await AchievementService.syncProfile(activeProfile.id, (points) => addBroPoints(points), {
          excludeSessionId: activeSession.id,
        });
        newAchievements = synced.newlyUnlocked;
        achievementPoints = synced.pointsGranted;
        nextAchievement = synced.nextGoal;
      } catch (error) {
        console.warn('[Conquistas] Falha ao avaliar conquistas do treino:', error);
      }
    }

    setActiveSession(null);
    setCurrentSetLogs([]);
    setCardioLogs([]);
    setIsSessionMinimized(false);
    return {
      broPointsEarned: totalEarned,
      ...(cardioSummary ? { cardioSummary } : {}),
      newAchievements,
      achievementPoints,
      ...(nextAchievement ? { nextAchievement } : {}),
    };
  };

  const cancelWorkout = async () => {
    stopRestTimer();

    if (activeSession && isSupabaseConfigured && supabase) {
      logSupabaseError(
        'workout_sessions.update(cancel)',
        await supabase
          .from('workout_sessions')
          .update({ status: 'cancelled', ended_at: new Date().toISOString() })
          .eq('id', activeSession.id)
      );
    }
    await trackPresenceStatus('ONLINE');
    setActiveSession(null);
    setCurrentSetLogs([]);
    setCardioLogs([]);
    setIsSessionMinimized(false);
  };

  return (
    <WorkoutContext.Provider
      value={{
        activeSession,
        partnerActiveSession,
        currentSetLogs,
        partnerSetLogs,
        routines,
        isSessionMinimized,
        startWorkout,
        minimizeWorkout,
        resumeWorkout,
        logSet,
        finishWorkout,
        cardioLogs,
        logCardio,
        cancelWorkout,
        restTimerSeconds,
        isTimerRunning,
        startRestTimer,
        restTimerSettings,
        updateRestTimerSettings,
        addRoutine,
        updateRoutine,
        deleteRoutine,
        addExerciseToRoutine,
        updateExerciseInRoutine,
        removeExerciseFromRoutine,
        getLastExerciseLog,
      }}
    >
      {children}
    </WorkoutContext.Provider>
  );
};

export const useWorkout = () => useContext(WorkoutContext);
