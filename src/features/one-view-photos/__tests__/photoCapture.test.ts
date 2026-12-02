import { createPhotoCapture } from '../photoCapture';

const photo = { uri: 'file:///photo.jpg' };

describe('captura para foto de visualização única', () => {
  const setup = (cameraAvailable = true) => {
    const camera = jest.fn<Promise<typeof photo | null>, []>().mockResolvedValue(photo);
    const gallery = jest.fn<Promise<typeof photo | null>, []>().mockResolvedValue(photo);
    const canUseCamera = jest.fn().mockResolvedValue(cameraAvailable);

    return { camera, gallery, canUseCamera, capture: createPhotoCapture({ camera, gallery, canUseCamera }) };
  };

  it('usa a câmera por padrão', async () => {
    const { capture, camera, gallery } = setup();

    await expect(capture()).resolves.toEqual(photo);
    expect(camera).toHaveBeenCalledTimes(1);
    expect(gallery).not.toHaveBeenCalled();
  });

  it('oferece a galeria quando a câmera está indisponível ou sem permissão', async () => {
    const { capture, camera, gallery } = setup(false);

    await expect(capture()).resolves.toEqual(photo);
    expect(camera).not.toHaveBeenCalled();
    expect(gallery).toHaveBeenCalledTimes(1);
  });

  it('abre a galeria diretamente quando selecionada', async () => {
    const { capture, gallery, canUseCamera } = setup();

    await expect(capture('gallery')).resolves.toEqual(photo);
    expect(gallery).toHaveBeenCalledTimes(1);
    expect(canUseCamera).not.toHaveBeenCalled();
  });

  it('encerra a captura quando o usuário cancela a câmera', async () => {
    const { capture, camera, gallery } = setup();
    camera.mockResolvedValueOnce(null);

    await expect(capture()).resolves.toBeNull();
    expect(gallery).not.toHaveBeenCalled();
  });

  it('oferece a galeria se a câmera falhar ao abrir', async () => {
    const { capture, camera, gallery } = setup();
    camera.mockRejectedValueOnce(new Error('Câmera indisponível'));

    await expect(capture()).resolves.toEqual(photo);
    expect(gallery).toHaveBeenCalledTimes(1);
  });
});
