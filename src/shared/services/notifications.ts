
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

type GymBrosPermissionResponse = {
  status: string;
  ios?: {
    status: number;
  };
};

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
    console.warn('Falha ao configurar handler de notificações:', error);
  }
}

export class NotificationService {
  private static isInitialized = false;
  private static permissionGranted = false;

  public static async init(): Promise<boolean> {
    if (this.isInitialized) {
      return this.permissionGranted;
    }

    if (Platform.OS === 'web') {
      this.isInitialized = true;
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

      const existingPermissions =
        (await Notifications.getPermissionsAsync()) as unknown as GymBrosPermissionResponse;

      let finalPermissions = existingPermissions;

      if (existingPermissions.status !== 'granted') {
        finalPermissions =
          (await Notifications.requestPermissionsAsync()) as unknown as GymBrosPermissionResponse;
      }

      const isGranted =
        finalPermissions.status === 'granted' ||
        (
          Platform.OS === 'ios' &&
          finalPermissions.ios?.status ===
            Notifications.IosAuthorizationStatus.PROVISIONAL
        );

      this.permissionGranted = isGranted;
      this.isInitialized = true;

      return isGranted;
    } catch (error) {
      console.warn(
        'Erro ao inicializar notificações:',
        error
      );

      return false;
    }
  }

  public static async notifyWorkoutStarted(
    broName: string,
    routineName: string
  ): Promise<void> {
    if (Platform.OS === 'web') return;

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'GymBros - Treino Iniciado',
          body: `${broName} acabou de iniciar o treino de ${routineName}.`,
          sound: 'default',
          data: {
            type: 'WORKOUT_STARTED',
            broName,
            routineName,
          },
        },
        trigger: null,
      });
    } catch (error) {
      console.warn(
        'Erro ao agendar notificação:',
        error
      );
    }
  }
}
