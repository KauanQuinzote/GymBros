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
  AndroidImportance: {
    HIGH: 4,
  },
}));

describe('NotificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize the channel without requesting permission implicitly', async () => {
    Platform.OS = 'android';
    const granted = await NotificationService.init();

    expect(granted).toBe(true);
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'gymbros_workouts',
      expect.objectContaining({
        name: 'Treinos da Equipe',
      })
    );
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('should request permissions explicitly after the rationale is accepted', async () => {
    Platform.OS = 'android';

    const granted = await NotificationService.requestPermission();

    expect(granted).toBe(true);
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('should schedule notification when bro starts workout with zero emojis', async () => {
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

  it('should reject an invalid navigation payload', () => {
    const result = SystemNotificationPayloadSchema.safeParse({
      type: 'UNKNOWN',
      target_user_id: '',
      route: 'NOWHERE',
    });

    expect(result.success).toBe(false);
  });

  it('should navigate to workout status when the targeted session is active', () => {
    expect(
      resolveNotificationRoute({
        type: 'WORKOUT_STARTED',
        target_user_id: 'bro-2',
        route: 'WORKOUT_STATUS',
        session_id: 'session-42',
      }, {
        id: 'session-42',
        user_id: 'bro-2',
        routine_name: 'Peito',
        status: 'in_progress',
        bro_points_earned: 50,
        started_at: '2026-11-29T10:00:00Z',
      })
    ).toBe('WORKOUT_STATUS');
  });

  it('should fall back to workouts when the targeted session is inactive', () => {
    expect(
      resolveNotificationRoute({
        type: 'WORKOUT_STARTED',
        target_user_id: 'bro-2',
        route: 'WORKOUT_STATUS',
        session_id: 'session-42',
      }, null)
    ).toBe('WORKOUTS');
  });
});
