import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_REST_TIMER_SETTINGS,
  LocalStorageService,
} from '../storage';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

describe('LocalStorageService - rest timer settings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads complete rest timer settings', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
      JSON.stringify({
        soundEnabled: false,
        hapticsEnabled: false,
        defaultRestDuration: 90,
      }),
    );

    await expect(LocalStorageService.getRestTimerSettings()).resolves.toEqual({
      soundEnabled: false,
      hapticsEnabled: false,
      defaultRestDuration: 90,
    });
  });

  it('applies defaults to fields missing from persisted settings', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
      JSON.stringify({ soundEnabled: false }),
    );

    await expect(LocalStorageService.getRestTimerSettings()).resolves.toEqual({
      ...DEFAULT_REST_TIMER_SETTINGS,
      soundEnabled: false,
    });
  });

  it('uses defaults when reading settings fails', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValue(new Error('storage unavailable'));

    await expect(LocalStorageService.getRestTimerSettings()).resolves.toEqual(
      DEFAULT_REST_TIMER_SETTINGS,
    );
  });

  it('persists settings under the GymBros rest timer key', async () => {
    const settings = {
      soundEnabled: false,
      hapticsEnabled: true,
      defaultRestDuration: 120,
    };

    await LocalStorageService.saveRestTimerSettings(settings);

    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@gymbros_rest_timer_settings',
      JSON.stringify(settings),
    );
  });
});
