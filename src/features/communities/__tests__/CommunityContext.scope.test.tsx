/**
 * @jest-environment jsdom
 */
import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { CommunityProvider, useCommunity } from '../context/CommunityContext';
import { InMemoryCommunityRepository } from '../repositories/InMemoryCommunityRepository';
import { useAuth } from '../../auth/context/AuthContext';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('../../auth/context/AuthContext');
jest.mock('../../../shared/services/supabaseClient', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

const setPresenceScopes = jest.fn();

const renderWith = (repo: InMemoryCommunityRepository) =>
  renderHook(() => useCommunity(), {
    wrapper: ({ children }) => <CommunityProvider repository={repo}>{children}</CommunityProvider>,
  });

describe('CommunityContext - escopo de membros', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({ activeProfile: { id: 'me' }, setPresenceScopes });
  });

  it('sem comunidade, o escopo contem apenas o proprio bro', async () => {
    const { result } = renderWith(new InMemoryCommunityRepository());
    await waitFor(() => expect(result.current.isScopeReady).toBe(true));
    expect([...result.current.memberIds]).toEqual(['me']);
    expect(setPresenceScopes).toHaveBeenLastCalledWith([]);
  });

  it('carrega os membros da comunidade ativa e define o canal de presenca', async () => {
    const repo = new InMemoryCommunityRepository();
    const created = await repo.create({ name: 'Bros do Ferro', created_by: 'me' });
    await repo.join({ invite_code: created.invite_code, user_id: 'bro-2' });

    const { result } = renderWith(repo);
    await waitFor(() => expect(result.current.isScopeReady).toBe(true));

    expect(new Set(result.current.memberIds)).toEqual(new Set(['me', 'bro-2']));
    expect(setPresenceScopes).toHaveBeenLastCalledWith([created.id]);
  });

  it('carrega membros e presença de todas as comunidades, sem misturar o escopo', async () => {
    const repo = new InMemoryCommunityRepository();
    const a = await repo.create({ name: 'Alpha Bros', created_by: 'me' });
    const b = await repo.create({ name: 'Beta Bros', created_by: 'me' });
    await repo.join({ invite_code: b.invite_code, user_id: 'only-in-b' });

    const { result } = renderWith(repo);
    await waitFor(() => expect(result.current.membersByCommunity[b.id]).toHaveLength(2));

    expect(setPresenceScopes).toHaveBeenLastCalledWith([a.id, b.id]);
    expect(result.current.activeCommunity?.id).toBe(a.id);
    expect([...result.current.memberIds]).toEqual(['me']);

    await act(() => result.current.leaveCommunity(b.id));
    expect(setPresenceScopes).toHaveBeenLastCalledWith([a.id]);
    expect(result.current.membersByCommunity[b.id]).toBeUndefined();
  });

  it('ao trocar de comunidade nunca expoe os membros da anterior', async () => {
    const repo = new InMemoryCommunityRepository();
    const a = await repo.create({ name: 'Alpha Bros', created_by: 'me' });
    await repo.join({ invite_code: a.invite_code, user_id: 'only-in-a' });
    const b = await repo.create({ name: 'Beta Bros', created_by: 'me' });
    await repo.join({ invite_code: b.invite_code, user_id: 'only-in-b' });

    const { result } = renderWith(repo);
    await waitFor(() => expect(result.current.isScopeReady).toBe(true));
    expect(result.current.activeCommunity?.id).toBe(a.id);

    await act(async () => {
      await result.current.selectCommunity(b.id);
    });
    // Imediatamente apos a troca, os membros de A nao podem estar no escopo
    expect(result.current.memberIds.has('only-in-a')).toBe(false);

    await waitFor(() => expect(result.current.memberIds.has('only-in-b')).toBe(true));
    expect(result.current.memberIds.has('only-in-a')).toBe(false);
  });

  describe('atualização de membros (issue #66)', () => {
    const refreshProfiles = jest.fn().mockResolvedValue(undefined);
    beforeEach(() => {
      (useAuth as jest.Mock).mockReturnValue({ activeProfile: { id: 'me' }, setPresenceScopes, refreshProfiles });
    });

    it('ao entrar em uma comunidade recarrega os perfis dos membros', async () => {
      const repo = new InMemoryCommunityRepository();
      const other = await repo.create({ name: 'Bros do Ferro', created_by: 'bro-2' });
      const { result } = renderWith(repo);
      await waitFor(() => expect(result.current.isScopeReady).toBe(true));
      expect(refreshProfiles).not.toHaveBeenCalled();

      await act(async () => {
        await result.current.joinCommunity(other.invite_code);
      });

      await waitFor(() => expect(result.current.memberIds.has('bro-2')).toBe(true));
      expect(refreshProfiles).toHaveBeenCalledTimes(1);
      expect(result.current.communities).toHaveLength(1);
    });

    it('refreshMembers mostra quem entrou depois', async () => {
      const repo = new InMemoryCommunityRepository();
      const c = await repo.create({ name: 'Bros do Ferro', created_by: 'me' });
      const { result } = renderWith(repo);
      await waitFor(() => expect(result.current.isScopeReady).toBe(true));
      await repo.join({ invite_code: c.invite_code, user_id: 'bro-novo' });

      await act(() => result.current.refreshMembers());

      expect(result.current.memberIds.has('bro-novo')).toBe(true);
    });

    it('não repete membros e sinaliza falha ao carregar', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const repo = new InMemoryCommunityRepository();
      const c = await repo.create({ name: 'Bros do Ferro', created_by: 'me' });
      const row = { community_id: c.id, user_id: 'me', role: 'admin' as const, joined_at: c.created_at };
      const list = jest.spyOn(repo, 'listMembers').mockResolvedValue([row, row]);
      const { result } = renderWith(repo);
      await waitFor(() => expect(result.current.members).toHaveLength(1));

      list.mockRejectedValue(new Error('rede'));
      await act(() => result.current.refreshMembers());
      expect(result.current.membersError).toBe(true);
      warn.mockRestore();
    });
  });
});
