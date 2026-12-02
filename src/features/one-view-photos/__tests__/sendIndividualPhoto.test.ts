import { createIndividualPhotoSender } from '../sendIndividualPhoto';

const recipientId = '76f93356-a2b0-4334-9669-b907626854ed';
const requestId = '1e32cda4-0aee-4cc4-a419-4398e95ffe35';
const photo = { uri: 'file:///photo.jpg' };

function setup() {
  const reserve = jest.fn().mockResolvedValue({ state: 'pending', storagePath: 'sender/request' });
  const upload = jest.fn().mockResolvedValue(undefined);
  const confirm = jest.fn().mockResolvedValue(undefined);
  const send = createIndividualPhotoSender({ reserve, upload, confirm });
  return { reserve, upload, confirm, send };
}

it('confirma a entrega somente depois de concluir o upload reservado', async () => {
  const { reserve, upload, confirm, send } = setup();
  await send({ recipientId, requestId, photo });

  expect(reserve).toHaveBeenCalledWith({ recipientId, requestId });
  expect(upload).toHaveBeenCalledWith('sender/request', photo);
  expect(confirm).toHaveBeenCalledWith(requestId);
  expect(upload.mock.invocationCallOrder[0]).toBeLessThan(confirm.mock.invocationCallOrder[0]);
});

it('mantém o identificador na nova tentativa após falha e não confirma o upload incompleto', async () => {
  const { reserve, upload, confirm, send } = setup();
  const submission = { recipientId, requestId, photo };
  upload.mockRejectedValueOnce(new Error('offline'));

  await expect(send(submission)).rejects.toThrow('offline');
  expect(confirm).not.toHaveBeenCalled();
  await send(submission);
  expect(reserve.mock.calls).toEqual([[{ recipientId, requestId }], [{ recipientId, requestId }]]);
  expect(confirm).toHaveBeenCalledTimes(1);
});

it('não envia novamente quando o servidor já confirmou a entrega', async () => {
  const { reserve, upload, confirm, send } = setup();
  reserve.mockResolvedValueOnce({ state: 'confirmed' });

  await send({ recipientId, requestId, photo });
  expect(upload).not.toHaveBeenCalled();
  expect(confirm).not.toHaveBeenCalled();
});

it('confirma um objeto já enviado quando a tentativa anterior caiu antes de confirmar', async () => {
  const { reserve, upload, confirm, send } = setup();
  reserve.mockResolvedValueOnce({ state: 'uploaded' });

  await send({ recipientId, requestId, photo });
  expect(upload).not.toHaveBeenCalled();
  expect(confirm).toHaveBeenCalledWith(requestId);
});
