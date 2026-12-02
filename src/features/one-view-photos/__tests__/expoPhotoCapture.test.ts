import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { captureOneViewPhoto } from '../expoPhotoCapture';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const permission = jest.mocked(ImagePicker.requestCameraPermissionsAsync);
const camera = jest.mocked(ImagePicker.launchCameraAsync);
const gallery = jest.mocked(ImagePicker.launchImageLibraryAsync);

beforeEach(() => {
  jest.resetAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('pede acesso à câmera e retorna a foto capturada', async () => {
  permission.mockResolvedValue({ granted: true } as ImagePicker.PermissionResponse);
  camera.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///photo.jpg', width: 640, height: 480 }] });

  await expect(captureOneViewPhoto()).resolves.toEqual({ uri: 'file:///photo.jpg' });
  expect(permission).toHaveBeenCalledTimes(1);
  expect(camera).toHaveBeenCalledWith({ mediaTypes: ['images'] });
  expect(gallery).not.toHaveBeenCalled();
});

it('abre o seletor quando a permissão da câmera é negada', async () => {
  permission.mockResolvedValue({ granted: false } as ImagePicker.PermissionResponse);
  gallery.mockResolvedValue({ canceled: true, assets: null });

  await expect(captureOneViewPhoto()).resolves.toBeNull();
  expect(camera).not.toHaveBeenCalled();
  expect(gallery).toHaveBeenCalledWith({ mediaTypes: ['images'] });
});

it('abre o seletor no web sem solicitar acesso à câmera', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  gallery.mockResolvedValue({ canceled: true, assets: null });

  await expect(captureOneViewPhoto()).resolves.toBeNull();
  expect(permission).not.toHaveBeenCalled();
  expect(gallery).toHaveBeenCalledTimes(1);
});
