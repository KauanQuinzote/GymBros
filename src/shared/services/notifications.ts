import { setNotificationHandler } from 'expo-notifications/build/NotificationsHandler';
import { scheduleNotificationAsync } from 'expo-notifications/build/scheduleNotificationAsync';
import { setNotificationChannelAsync } from 'expo-notifications/build/setNotificationChannelAsync';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications/build/NotificationPermissions';
import { AndroidImportance } from 'expo-notifications/build/NotificationChannelManager.types';
import { addNotificationResponseReceivedListener, getLastNotificationResponseAsync } from 'expo-notifications';
import { Platform } from 'react-native';
import { z } from 'zod';
import { WorkoutSession } from '../../shared/types';

export const SystemNotificationPayloadSchema = z.object({
  type: z.enum(['WORKOUT_STARTED', 'BRO_NUDGE', 'CHALLENGE_RECEIVED']),
  target_user_id: z.string().min(1),
  route: z.enum(['WORKOUT_STATUS', 'WORKOUTS', 'HOME']),
  session_id: z.string().optional(),
});

export type SystemNotificationPayload = z.infer<typeof SystemNotificationPayloadSchema>;

export type NotificationRoute = 'WORKOUT_STATUS' | 'WORKOUTS';

export function resolveNotificationRoute(
  payload: unknown,
  partnerSession: WorkoutSession | null
): NotificationRoute {
  const parsed = SystemNotificationPayloadSchema.safeParse(payload);
  if (!parsed.success || parsed.data.type !== 'WORKOUT_STARTED') return 'WORKOUTS';

  const sessionMatches =
    partnerSession?.status === 'in_progress' &&
    partnerSession.user_id === parsed.data.target_user_id &&
    (!parsed.data.session_id || partnerSession.id === parsed.data.session_id);

  return sessionMatches ? 'WORKOUT_STATUS' : 'WORKOUTS';
}

// Configuração padrão de exibição em primeiro plano
if (Platform.OS !== 'web') {
  try {
    setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch (err) {
    console.warn('Falha ao configurar handler de notificações:', err);
  }
}

export class NotificationService {
  private static isInitialized = false;
  private static permissionGranted = false;

  /**
   * Configura o canal de notificação para Android e solicita permissões
   */
  public static async init(): Promise<boolean> {
    if (this.isInitialized) return this.permissionGranted;
    if (Platform.OS === 'web') {
      this.isInitialized = true;
      this.permissionGranted = false;
      return false;
    }

    try {
      if (Platform.OS === 'android') {
        try {
          await setNotificationChannelAsync('gymbros_workouts', {
            name: 'Treinos da Equipe',
            importance: AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#0A84FF',
            sound: 'default',
          });
        } catch (channelError) {
          // No Expo Go ou em ambientes sem NotificationsChannelsProvider nativo registrado
          console.warn('Canal de notificação Android ignorado:', channelError);
        }
      }

      const { status } = await getPermissionsAsync();
      this.permissionGranted = status === 'granted';
      this.isInitialized = true;
      return this.permissionGranted;
    } catch (error) {
      console.warn('Erro ao inicializar serviço de notificações:', error);
      return false;
    }
  }

  /**
   * Solicita permissão somente após o usuário aceitar o modal explicativo.
   */
  public static async requestPermission(): Promise<boolean> {
    if (Platform.OS === 'web') return false;

    try {
      const { status } = await requestPermissionsAsync();
      this.permissionGranted = status === 'granted';
      return this.permissionGranted;
    } catch (error) {
      console.warn('Erro ao solicitar permissão de notificações:', error);
      return false;
    }
  }

  /**
   * Dispara uma notificação nativa quando outro bro inicia o treino
   */
  public static async notifyWorkoutStarted(
    broName: string,
    routineName: string,
    targetUserId: string,
    sessionId?: string
  ): Promise<void> {
    if (Platform.OS === 'web') return;

    try {
      const data = SystemNotificationPayloadSchema.parse({
        type: 'WORKOUT_STARTED',
        target_user_id: targetUserId,
        route: 'WORKOUT_STATUS',
        session_id: sessionId,
      });

      await scheduleNotificationAsync({
        content: {
          title: 'GymBros - Treino Iniciado',
          body: `${broName} acabou de iniciar o treino de ${routineName}.`,
          sound: 'default',
          data,
        },
        trigger: null, // Dispara imediatamente
      });
    } catch (error) {
      console.warn('Erro ao agendar notificação de início de treino:', error);
    }
  }

  public static registerResponseHandler(
    handler: (payload: SystemNotificationPayload, route: NotificationRoute) => void
  ): () => void {
    if (Platform.OS === 'web') return () => {};

    const subscription = addNotificationResponseReceivedListener((response) => {
      const result = SystemNotificationPayloadSchema.safeParse(response.notification.request.content.data);
      if (!result.success) return;
      handler(result.data, result.data.route === 'WORKOUT_STATUS'
        ? 'WORKOUT_STATUS'
        : 'WORKOUTS');
    });

    getLastNotificationResponseAsync().then((response) => {
      if (!response) return;
      const result = SystemNotificationPayloadSchema.safeParse(
        response.notification.request.content.data
      );
      if (!result.success) return;
      handler(
        result.data,
        result.data.route === 'WORKOUT_STATUS' ? 'WORKOUT_STATUS' : 'WORKOUTS'
      );
    }).catch(() => {});

    return () => subscription.remove();
  }
}
