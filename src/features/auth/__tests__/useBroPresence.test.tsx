/**
 * @jest-environment jsdom
 */
import { act, renderHook } from '@testing-library/react';
import { useBroPresence } from '../hooks/useBroPresence';
import { collectOnlineBros } from '../domain/collectOnlineBros';
import { BroProfile } from '../../../shared/types';

interface FakeChannel {
  topic: string;
  state: Record<string, unknown[]>;
  sync: () => void;
  join: () => void;
  track: jest.Mock;
  untrack: jest.Mock;
}

const mockOpened: FakeChannel[] = [];
let mockFailTopic: string | null = null;
const mockInvoke = jest.fn().mockResolvedValue({});
const mockRemove = jest.fn().mockResolvedValue('ok');

jest.mock('../../../shared/services/supabaseClient', () => ({
  isSupabaseConfigured: true,
  supabase: {
    channel: (topic: string) => {
      const channel: any = { topic, state: {}, track: jest.fn().mockResolvedValue('ok'), untrack: jest.fn() };
      channel.presenceState = () => channel.state;
      channel.on = (_type: string, _filter: unknown, cb: () => void) => {
        if (topic === mockFailTopic) throw new Error('cannot add presence callbacks');
        channel.sync = cb;
        return channel;
      };
      channel.subscribe = (cb: (status: string) => void) => {
        channel.join = () => cb('SUBSCRIBED');
        return channel;
      };
      mockOpened.push(channel);
      return channel;
    },
    removeChannel: (c: unknown) => mockRemove(c),
    functions: { invoke: (...args: unknown[]) => mockInvoke(...args) },
  },
}));

const profile = (id: string, points = 0): BroProfile => ({
  id, name: `Bro ${id}`, initials: 'B', avatar_color: '#0A84FF', bro_points: points, streak: 0,
});
const presence = (id: string, status: string, at = '2026-12-02T10:00:00Z') => ({ user_id: id, status, updated_at: at });
const topics = () => mockOpened.map((c) => c.topic);

const setup = (ids: string[]) =>
  renderHook(
    (props: { me: BroProfile | null; ids: string[] }) => useBroPresence(props.me, [], props.ids),
    { initialProps: { me: profile('me') as BroProfile | null, ids } }
  );

describe('useBroPresence', () => {
  beforeEach(() => {
    mockOpened.length = 0;
    jest.clearAllMocks();
    mockRemove.mockResolvedValue('ok');
  });

  it('conecta e publica presença em todas as comunidades, registrando o log uma vez', async () => {
    const { result } = setup(['a', 'b']);
    expect(topics()).toEqual(['presence:community:a', 'presence:community:b']);
    await act(async () => mockOpened.forEach((c) => c.join()));
    mockOpened.forEach((c) => expect(c.track).toHaveBeenCalledWith(expect.objectContaining({ status: 'ONLINE' })));
    expect(mockInvoke).toHaveBeenCalledTimes(1);

    await act(() => result.current.trackPresenceStatus('TRAINING', { routine_name: 'Push' }));
    mockOpened.forEach((c) =>
      expect(c.track).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'TRAINING', routine_name: 'Push' }))
    );
  });

  it('não espera canal desconectado: ele recebe o status atual quando conectar', async () => {
    const { result } = setup(['a', 'b']);
    await act(async () => mockOpened[0].join());
    await act(() => result.current.trackPresenceStatus('TRAINING'));
    expect(mockOpened[0].track).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'TRAINING' }));
    expect(mockOpened[1].track).not.toHaveBeenCalled();
    await act(async () => mockOpened[1].join());
    expect(mockOpened[1].track).toHaveBeenCalledWith(expect.objectContaining({ status: 'TRAINING' }));
  });

  it('erro ao abrir um canal não derruba o app nem os outros canais', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockFailTopic = 'presence:community:a';
    setup(['a', 'b']);
    mockFailTopic = null;
    expect(topics()).toEqual(['presence:community:a', 'presence:community:b']);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('une os online de todos os canais sem repetir', () => {
    const { result } = setup(['a', 'b']);
    act(() => {
      mockOpened[0].state = { k1: [presence('x', 'ONLINE')] };
      mockOpened[0].sync();
      mockOpened[1].state = { k1: [presence('x', 'TRAINING')], k2: [presence('y', 'ONLINE')], k3: [presence('me', 'ONLINE')] };
      mockOpened[1].sync();
    });
    expect(result.current.onlineBros.map((b) => [b.user_id, b.status])).toEqual([['x', 'TRAINING'], ['y', 'ONLINE']]);
  });

  it('não reconecta quando os pontos mudam ou a ordem das comunidades muda', () => {
    const { rerender } = setup(['a', 'b']);
    rerender({ me: profile('me', 50), ids: ['b', 'a'] });
    expect(mockOpened).toHaveLength(2);
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('abre e fecha só o que mudou, e esquece os online do canal fechado', async () => {
    const { result, rerender } = setup(['a', 'b']);
    act(() => {
      mockOpened[1].state = { k: [presence('y', 'ONLINE')] };
      mockOpened[1].sync();
    });
    await act(async () => rerender({ me: profile('me'), ids: ['a', 'c'] }));
    expect(topics()).toEqual(['presence:community:a', 'presence:community:b', 'presence:community:c']);
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledWith(mockOpened[1]);
    expect(result.current.onlineBros).toEqual([]);
  });

  it('só reabre o mesmo canal depois que a saída anterior terminar', async () => {
    let finish: (v: string) => void = () => {};
    mockRemove.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const { rerender } = setup(['a', 'b']);
    await act(async () => rerender({ me: profile('me'), ids: ['a'] }));
    await act(async () => rerender({ me: profile('me'), ids: ['a', 'b'] }));
    expect(mockOpened).toHaveLength(2);
    await act(async () => finish('ok'));
    expect(topics()[2]).toBe('presence:community:b');
  });

  it('no logout fecha tudo e registra OFFLINE uma vez', async () => {
    const { result, rerender } = setup(['a', 'b']);
    await act(async () => rerender({ me: null, ids: ['a', 'b'] }));
    expect(mockRemove).toHaveBeenCalledTimes(2);
    expect(mockInvoke).toHaveBeenCalledTimes(1);
    expect(mockInvoke.mock.calls[0][1].body).toMatchObject({ user_id: 'me', status: 'OFFLINE' });
    expect(result.current.onlineBros).toEqual([]);
  });
});

describe('collectOnlineBros', () => {
  it('no empate de status fica com a mais recente', () => {
    const list = collectOnlineBros(
      [
        { ...presence('x', 'TRAINING', '2026-12-02T10:00:00Z'), current_exercise: 'Supino' },
        { ...presence('x', 'TRAINING', '2026-12-02T10:05:00Z'), current_exercise: 'Remada' },
      ],
      'me',
      [profile('x')]
    );
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ current_exercise: 'Remada', user_name: 'Bro x' });
  });
});
