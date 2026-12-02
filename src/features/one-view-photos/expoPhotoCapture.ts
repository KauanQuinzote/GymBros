import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { createPhotoCapture, type CapturedPhoto } from './photoCapture';

const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'] };

function getPhoto(result: ImagePicker.ImagePickerResult): CapturedPhoto | null {
  const asset = result.assets?.[0];
  if (!asset) return null;
  return asset.mimeType ? { uri: asset.uri, mimeType: asset.mimeType } : { uri: asset.uri };
}

const capture = createPhotoCapture({
  canUseCamera: async () => (await ImagePicker.requestCameraPermissionsAsync()).granted,
  camera: async () => getPhoto(await ImagePicker.launchCameraAsync(options)),
  gallery: async () => getPhoto(await ImagePicker.launchImageLibraryAsync(options)),
});

export function captureOneViewPhoto(source: 'camera' | 'gallery' = 'camera') {
  return capture(Platform.OS === 'web' ? 'gallery' : source);
}
