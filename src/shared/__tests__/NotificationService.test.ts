import {
  NotificationService,
  resolveNotificationRoute,
  SystemNotificationPayloadSchema,
} from '../services/notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('notif_123'),
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
  getLastNotificationResponseAsync: jest.fn().mockResolvedValue(null),
  AndroidImportance: {
    HIGH: 4,
  },
}));

describe('NotificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (NotificationService as any).isInitialized = false;
    (NotificationService as any).permissionGranted = false;
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({
      status: 'granted',
    } as any);
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue({
      status: 'granted',
    } as any);
    jest.mocked(Notifications.getLastNotificationResponseAsync).mockResolvedValue(
      null
    );
  });

  it('initializes the Android channel without requesting permission implicitly', async () => {
    Platform.OS = 'android';

    const granted = await NotificationService.init();

    expect(granted).toBe(true);
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'gymbros_workouts',
      expect.objectContaining({
        name: 'Treinos da Equipe',
      })
    );
    expect(Notifications.getPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('requests permission explicitly after the rationale is accepted', async () => {
    Platform.OS = 'android';

    const granted = await NotificationService.requestPermission();

    expect(granted).toBe(true);
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('does not request permission again after initialization', async () => {
    Platform.OS = 'android';
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({
      status: 'denied',
    } as any);

    expect(await NotificationService.init()).toBe(false);
    expect(await NotificationService.init()).toBe(false);
    expect(Notifications.getPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('schedules a workout notification with navigation data', async () => {
    Platform.OS = 'android';

    await NotificationService.notifyWorkoutStarted(
      'Fábio',
      'Peito e Tríceps',
      'bro-2',
      'session-42'
    );

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: {
        title: 'GymBros - Treino Iniciado',
        body: 'Fábio acabou de iniciar o treino de Peito e Tríceps.',
        sound: 'default',
        data: {
          type: 'WORKOUT_STARTED',
          target_user_id: 'bro-2',
          route: 'WORKOUT_STATUS',
          session_id: 'session-42',
        },
      },
      trigger: null,
    });
  });

  it('rejects an invalid navigation payload', () => {
    const result = SystemNotificationPayloadSchema.safeParse({
      type: 'UNKNOWN',
      target_user_id: '',
      route: 'NOWHERE',
    });

    expect(result.success).toBe(false);
  });

  it('routes to workout status when the targeted session is active', () => {
    expect(
      resolveNotificationRoute(
        {
          type: 'WORKOUT_STARTED',
          target_user_id: 'bro-2',
          route: 'WORKOUT_STATUS',
          session_id: 'session-42',
        },
        {
          id: 'session-42',
          user_id: 'bro-2',
          routine_name: 'Peito',
          status: 'in_progress',
          bro_points_earned: 50,
          started_at: '2026-11-29T10:00:00Z',
        }
      )
    ).toBe('WORKOUT_STATUS');
  });

  it('falls back to workouts when the targeted session is inactive', () => {
    expect(
      resolveNotificationRoute(
        {
          type: 'WORKOUT_STARTED',
          target_user_id: 'bro-2',
          route: 'WORKOUT_STATUS',
          session_id: 'session-42',
        },
        null
      )
    ).toBe('WORKOUTS');
  });

  it('registers and removes the notification response listener', () => {
    Platform.OS = 'android';

    const handler = jest.fn();
    const remove = jest.fn();
    jest.mocked(Notifications.addNotificationResponseReceivedListener).mockReturnValue({
      remove,
    } as any);

    const unsubscribe =
      NotificationService.registerResponseHandler(handler);

    expect(
      Notifications.addNotificationResponseReceivedListener
    ).toHaveBeenCalledTimes(1);

    unsubscribe();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
