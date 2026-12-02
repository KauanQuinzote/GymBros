import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanExpiredPhotos } from './cleanup.mjs';

test('remove somente os caminhos selecionados pelo banco', async () => {
  const removed = [];
  const result = await cleanExpiredPhotos({
    list: async () => ['sender/expired', 'sender/abandoned'],
    remove: async (path) => { removed.push(path); },
  });

  assert.deepEqual(removed, ['sender/expired', 'sender/abandoned']);
  assert.deepEqual(result, { attempted: 2, failed: 0 });
});

test('tenta os demais arquivos quando uma exclusão falha e aceita nova tentativa', async () => {
  const pending = new Set(['sender/retry', 'sender/expired']);
  let failFirst = true;
  const store = {
    list: async () => [...pending],
    remove: async (path) => {
      if (path === 'sender/retry' && failFirst) throw new Error('Storage indisponível');
      pending.delete(path);
    },
  };

  assert.deepEqual(await cleanExpiredPhotos(store), { attempted: 2, failed: 1 });
  assert.deepEqual([...pending], ['sender/retry']);

  failFirst = false;
  assert.deepEqual(await cleanExpiredPhotos(store), { attempted: 1, failed: 0 });
  assert.equal(pending.size, 0);
});

test('propaga falha de consulta e não solicita exclusões', async () => {
  await assert.rejects(cleanExpiredPhotos({
    list: async () => { throw new Error('Banco indisponível'); },
    remove: async () => { assert.fail('nenhum arquivo deveria ser removido'); },
  }), /Banco indisponível/);
});
