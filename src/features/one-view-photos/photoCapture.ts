export interface CapturedPhoto {
  uri: string;
  mimeType?: string;
}

type Capture = () => Promise<CapturedPhoto | null>;

interface PhotoCaptureSources {
  camera: Capture;
  gallery: Capture;
  canUseCamera: () => Promise<boolean>;
}

export function createPhotoCapture({ camera, gallery, canUseCamera }: PhotoCaptureSources) {
  return async (source: 'camera' | 'gallery' = 'camera'): Promise<CapturedPhoto | null> => {
    if (source === 'camera') {
      try {
        if (await canUseCamera()) {
          return await camera();
        }
      } catch {
        // A falha na câmera ainda permite escolher uma foto existente.
      }
    }

    return gallery();
  };
}
