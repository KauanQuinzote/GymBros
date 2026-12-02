import type { CapturedPhoto } from './photoCapture';

interface IndividualSendRequest {
  recipientId: string;
  requestId: string;
}

type Reservation =
  | { state: 'pending'; storagePath: string }
  | { state: 'uploaded' }
  | { state: 'confirmed' };

interface IndividualPhotoTransport {
  reserve: (request: IndividualSendRequest) => Promise<Reservation>;
  upload: (storagePath: string, photo: CapturedPhoto) => Promise<void>;
  confirm: (requestId: string) => Promise<void>;
}

export function createIndividualPhotoSender(transport: IndividualPhotoTransport) {
  return async ({ recipientId, requestId, photo }: IndividualSendRequest & { photo: CapturedPhoto }) => {
    const reservation = await transport.reserve({ recipientId, requestId });
    if (reservation.state === 'confirmed') return;

    if (reservation.state === 'pending') {
      await transport.upload(reservation.storagePath, photo);
    }

    await transport.confirm(requestId);
  };
}
