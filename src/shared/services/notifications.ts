import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { z } from 'zod';
import { WorkoutSession } from '../../shared/types';

export const SystemNotificationPayloadSchema = z.object({
  type: z.enum([
    'WORKOUT_STARTED',
    'BRO_NUDGE',
    'CHALLENGE_RECEIVED',
  ]),
  target_user_id: z.string().min(1),
  route: z.enum(['WORKOUT_STATUS', 'WORKOUTS', 'HOME']),
  session_id: z.string().optional(),
});

export type SystemNotificationPayload = z.infer<
  typeof SystemNotificationPayloadSchema
>;

export type NotificationRoute = 'WORKOUT_STATUS' | 'WORKOUTS';

type GymBrosPermissionResponse = {
  status: string;
  ios?: {
    status: number;
  };
};

const hasPermission = (
  permissions: GymBrosPermissionResponse
): boolean =>
  permissions.status === 'granted' ||
  (Platform.OS === 'ios' && permissions.ios?.status === 3);

export function resolveNotificationRoute(
  payload: unknown,
  partnerSession: WorkoutSession | null
): NotificationRoute {
  const parsed = SystemNotificationPayloadSchema.safeParse(payload);

  if (!parsed.success || parsed.data.type !== 'WORKOUT_STARTED') {
    return 'WORKOUTS';
  }

  const sessionMatches =
    partnerSession?.status === 'in_progress' &&
    partnerSession.user_id === parsed.data.target_user_id &&
    (!parsed.data.session_id ||
      partnerSession.id === parsed.data.session_id);

  return sessionMatches ? 'WORKOUT_STATUS' : 'WORKOUTS';
}

if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch (error) {
    console.warn(
      'Falha ao configurar handler de notificações:',
      error
    );
  }
}

export class NotificationService {
  private static isInitialized = false;
  private static permissionGranted = false;

  /**
   * Inicializa o canal e consulta a permissão atual.
   * Não solicita permissão automaticamente: isso só ocorre após a confirmação
   * do usuário no NotificationPermissionGate.
   */
  public static async init(): Promise<boolean> {
    if (this.isInitialized) {
      return this.permissionGranted;
    }

    if (Platform.OS === 'web') {
      this.isInitialized = true;
      this.permissionGranted = false;
      return false;
    }

    try {
      if (Platform.OS === 'android') {
        try {
          await Notifications.setNotificationChannelAsync(
            'gymbros_workouts',
            {
              name: 'Treinos da Equipe',
              importance: Notifications.AndroidImportance.HIGH,
              vibrationPattern: [0, 250, 250, 250],
              lightColor: '#0A84FF',
              sound: 'default',
            }
          );
        } catch (error) {
          console.warn(
            'Falha ao configurar canal Android:',
            error
          );
        }
      }

      const permissions =
        (await Notifications.getPermissionsAsync()) as unknown as GymBrosPermissionResponse;

      this.permissionGranted = hasPermission(permissions);
      this.isInitialized = true;

      return this.permissionGranted;
    } catch (error) {
      console.warn(
        'Erro ao inicializar serviço de notificações:',
        error
      );
      return false;
    }
  }

  /**
   * Solicita permissão somente depois que o usuário aceita o modal explicativo.
   */
  public static async requestPermission(): Promise<boolean> {
    if (Platform.OS === 'web') {
      return false;
    }

    try {
      const permissions =
        (await Notifications.requestPermissionsAsync()) as unknown as GymBrosPermissionResponse;

      this.permissionGranted = hasPermission(permissions);
      this.isInitialized = true;

      return this.permissionGranted;
    } catch (error) {
      console.warn(
        'Erro ao solicitar permissão de notificações:',
        error
      );
      return false;
    }
  }

  public static async notifyWorkoutStarted(
    broName: string,
    routineName: string,
    targetUserId: string,
    sessionId?: string
  ): Promise<void> {
    if (Platform.OS === 'web') {
      return;
    }

    try {
      const data = SystemNotificationPayloadSchema.parse({
        type: 'WORKOUT_STARTED',
        target_user_id: targetUserId,
        route: 'WORKOUT_STATUS',
        session_id: sessionId,
      });

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'GymBros - Treino Iniciado',
          body: `${broName} acabou de iniciar o treino de ${routineName}.`,
          sound: 'default',
          data,
        },
        trigger: null,
      });
    } catch (error) {
      console.warn(
        'Erro ao agendar notificação de início de treino:',
        error
      );
    }
  }

  public static registerResponseHandler(
    handler: (
      payload: SystemNotificationPayload,
      route: NotificationRoute
    ) => void
  ): () => void {
    if (Platform.OS === 'web') {
      return () => {};
    }

    const handleResponse = (response: Notifications.NotificationResponse) => {
      const result =
        SystemNotificationPayloadSchema.safeParse(
          response.notification.request.content.data
        );

      if (!result.success) {
        return;
      }

      const route: NotificationRoute =
        result.data.type === 'WORKOUT_STARTED' &&
        result.data.route === 'WORKOUT_STATUS'
          ? 'WORKOUT_STATUS'
          : 'WORKOUTS';

      handler(result.data, route);
    };

    const subscription =
      Notifications.addNotificationResponseReceivedListener(
        handleResponse
      );

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) {
          handleResponse(response);
        }
      })
      .catch((error) => {
        console.warn(
          'Erro ao recuperar última notificação:',
          error
        );
      });

    return () => subscription.remove();
  }
}
