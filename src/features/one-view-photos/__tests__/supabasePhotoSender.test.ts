import { supabase } from '../../../shared/services/supabaseClient';
import { sendOneViewCommunityPhoto, sendOneViewPhoto } from '../supabasePhotoSender';

jest.mock('../../../shared/services/supabaseClient', () => ({
  supabase: { rpc: jest.fn(), storage: { from: jest.fn() } },
}));

const rpc = jest.mocked(supabase!.rpc);
const from = jest.mocked(supabase!.storage.from);
const upload = jest.fn();
const bytes = new ArrayBuffer(2);
const photo = { uri: 'file:///photo.png', mimeType: 'image/png' };
const fetchPhoto = jest.fn();

beforeEach(() => {
  jest.resetAllMocks();
  fetchPhoto.mockResolvedValue({ ok: true, arrayBuffer: async () => bytes });
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: fetchPhoto });
  from.mockReturnValue({ upload } as unknown as ReturnType<typeof from>);
});

it('faz upload privado sem sobrescrever o objeto e só então confirma por RPC', async () => {
  rpc.mockResolvedValueOnce({ data: { state: 'pending', storagePath: 'sender/photo' }, error: null } as never);
  rpc.mockResolvedValueOnce({ data: null, error: null } as never);
  upload.mockResolvedValue({ error: null });

  await sendOneViewPhoto('recipient', 'request', photo);

  expect(rpc).toHaveBeenNthCalledWith(1, 'reserve_one_view_photo', {
    p_recipient_id: 'recipient', p_request_id: 'request',
  });
  expect(from).toHaveBeenCalledWith('one-view-media');
  expect(upload).toHaveBeenCalledWith('sender/photo', bytes, { contentType: 'image/png', upsert: false, cacheControl: '0' });
  expect(rpc).toHaveBeenNthCalledWith(2, 'confirm_one_view_photo', { p_request_id: 'request' });
});

it('não confirma quando o Storage falha', async () => {
  rpc.mockResolvedValueOnce({ data: { state: 'pending', storagePath: 'sender/photo' }, error: null } as never);
  upload.mockResolvedValue({ error: new Error('Storage indisponível') });

  await expect(sendOneViewPhoto('recipient', 'request', photo)).rejects.toThrow('Storage indisponível');
  expect(rpc).toHaveBeenCalledTimes(1);
});

it('faz um único upload e confirma o envio para Todos por comunidade', async () => {
  rpc.mockResolvedValueOnce({ data: { state: 'pending', storagePath: 'sender/shared-photo' }, error: null } as never);
  rpc.mockResolvedValueOnce({ data: null, error: null } as never);
  upload.mockResolvedValue({ error: null });

  await sendOneViewCommunityPhoto('community', 'request', photo);

  expect(rpc).toHaveBeenNthCalledWith(1, 'reserve_one_view_community_photo', {
    p_community_id: 'community', p_request_id: 'request',
  });
  expect(upload).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenNthCalledWith(2, 'confirm_one_view_community_photo', { p_request_id: 'request' });
});
