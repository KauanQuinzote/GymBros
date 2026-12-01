
import type { SupabaseClient } from '@supabase/supabase-js';
import { SupabaseCommunityRepository } from '../repositories/SupabaseCommunityRepository';

const community = {
  id: 'community-1',
  name: 'GymBros',
  description: 'Comunidade de treino',
  invite_code: 'ABCD23',
  created_by: 'profile-1',
  created_at: '2026-12-01T10:00:00.000Z',
};

const secondCommunity = {
  ...community,
  id: 'community-2',
  name: 'Academia B',
  invite_code: 'EFGH45',
};

const member = {
  community_id: 'community-1',
  user_id: 'profile-1',
  role: 'admin',
  joined_at: '2026-12-01T10:00:00.000Z',
};

const mockRpc = jest.fn();
const mockFrom = jest.fn();

let queryResponse: {
  data: unknown;
  error: { message: string } | null;
};

const mockQuery: any = {
  select: jest.fn(),
  delete: jest.fn(),
  eq: jest.fn(),
  then: jest.fn(),
};

mockQuery.select.mockReturnValue(mockQuery);
mockQuery.delete.mockReturnValue(mockQuery);
mockQuery.eq.mockReturnValue(mockQuery);

mockQuery.then.mockImplementation(
  (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
    Promise.resolve(queryResponse).then(resolve, reject)
);

jest.mock('../repositories/InMemoryCommunityRepository', () => ({
  parseCreatePayload: jest.fn((payload) => ({
    name: payload.name.trim(),
    description: payload.description,
    created_by: payload.created_by,
  })),
  parseJoinPayload: jest.fn((payload) => ({
    invite_code: payload.invite_code.trim().toUpperCase(),
    user_id: payload.user_id,
  })),
  invalidInviteCodeError: jest.fn(
    () => new Error('INVALID_INVITE_CODE')
  ),
}));

describe('SupabaseCommunityRepository', () => {
  let repository: SupabaseCommunityRepository;

  beforeEach(() => {
    jest.clearAllMocks();

    queryResponse = {
      data: null,
      error: null,
    };

    mockFrom.mockReturnValue(mockQuery);

    const client = {
      rpc: mockRpc,
      from: mockFrom,
    } as unknown as SupabaseClient;

    repository = new SupabaseCommunityRepository(client);
  });

  describe('create', () => {
    it('creates a community using the authenticated RPC contract', async () => {
      mockRpc.mockResolvedValue({
        data: community,
        error: null,
      });

      const result = await repository.create({
        name: ' GymBros ',
        description: 'Comunidade de treino',
        created_by: 'client-profile-id',
      } as any);

      expect(mockRpc).toHaveBeenCalledWith('create_community', {
        p_name: 'GymBros',
        p_description: 'Comunidade de treino',
      });

      expect(result.id).toBe('community-1');
    });

    it('sends null when description is omitted', async () => {
      mockRpc.mockResolvedValue({
        data: community,
        error: null,
      });

      await repository.create({
        name: 'GymBros',
        created_by: 'profile-1',
      } as any);

      expect(mockRpc).toHaveBeenCalledWith('create_community', {
        p_name: 'GymBros',
        p_description: null,
      });
    });

    it('does not send the client-provided user ID', async () => {
      mockRpc.mockResolvedValue({
        data: community,
        error: null,
      });

      await repository.create({
        name: 'GymBros',
        created_by: 'attacker-profile',
      } as any);

      const [, args] = mockRpc.mock.calls[0];

      expect(args).not.toHaveProperty('p_user_id');
      expect(args).not.toHaveProperty('user_id');
    });

    it('throws when community creation fails', async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: { message: 'CREATE_ERROR' },
      });

      await expect(
        repository.create({
          name: 'GymBros',
          created_by: 'profile-1',
        } as any)
      ).rejects.toThrow('CREATE_ERROR');
    });
  });

  describe('join', () => {
    it('joins using a normalized invite code', async () => {
      mockRpc.mockResolvedValue({
        data: community,
        error: null,
      });

      const result = await repository.join({
        invite_code: ' abcd23 ',
        user_id: 'profile-1',
      } as any);

      expect(mockRpc).toHaveBeenCalledWith('join_community', {
        p_invite_code: 'ABCD23',
      });

      expect(result.id).toBe('community-1');
    });

    it('does not send the client-provided user ID', async () => {
      mockRpc.mockResolvedValue({
        data: community,
        error: null,
      });

      await repository.join({
        invite_code: 'ABCD23',
        user_id: 'attacker-profile',
      } as any);

      const [, args] = mockRpc.mock.calls[0];

      expect(args).not.toHaveProperty('p_user_id');
      expect(args).not.toHaveProperty('user_id');
    });

    it('throws the invalid invite code error', async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: { message: 'INVALID_INVITE_CODE' },
      });

      await expect(
        repository.join({
          invite_code: 'INVALID',
          user_id: 'profile-1',
        } as any)
      ).rejects.toThrow('INVALID_INVITE_CODE');
    });

    it('throws when joining fails for another reason', async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: { message: 'JOIN_ERROR' },
      });

      await expect(
        repository.join({
          invite_code: 'ABCD23',
          user_id: 'profile-1',
        } as any)
      ).rejects.toThrow('JOIN_ERROR');
    });
  });

  describe('listForUser', () => {
    it('lists communities without trusting the supplied user ID', async () => {
      queryResponse = {
        data: [
          { communities: secondCommunity },
          { communities: community },
        ],
        error: null,
      };

      const result = await repository.listForUser('attacker-profile');

      expect(mockFrom).toHaveBeenCalledWith('community_members');
      expect(mockQuery.select).toHaveBeenCalledWith('communities(*)');

      expect(mockQuery.eq).not.toHaveBeenCalled();

      expect(result.map((item) => item.name)).toEqual([
        'Academia B',
        'GymBros',
      ]);
    });

    it('returns an empty array when there are no communities', async () => {
      queryResponse = {
        data: [],
        error: null,
      };

      expect(await repository.listForUser('profile-1')).toEqual([]);
    });

    it('ignores null community relationships', async () => {
      queryResponse = {
        data: [
          { communities: null },
          { communities: community },
        ],
        error: null,
      };

      const result = await repository.listForUser('profile-1');

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('community-1');
    });

    it('throws when listing communities fails', async () => {
      queryResponse = {
        data: null,
        error: { message: 'LIST_ERROR' },
      };

      await expect(
        repository.listForUser('profile-1')
      ).rejects.toThrow('LIST_ERROR');
    });
  });

  describe('listMembers', () => {
    it('lists members of a community', async () => {
      queryResponse = {
        data: [member],
        error: null,
      };

      const result = await repository.listMembers('community-1');

      expect(mockFrom).toHaveBeenCalledWith('community_members');
      expect(mockQuery.eq).toHaveBeenCalledWith(
        'community_id',
        'community-1'
      );

      expect(result).toEqual([member]);
    });

    it('returns an empty array when there are no members', async () => {
      queryResponse = {
        data: [],
        error: null,
      };

      expect(
        await repository.listMembers('community-1')
      ).toEqual([]);
    });

    it('throws when listing members fails', async () => {
      queryResponse = {
        data: null,
        error: { message: 'MEMBERS_ERROR' },
      };

      await expect(
        repository.listMembers('community-1')
      ).rejects.toThrow('MEMBERS_ERROR');
    });
  });

  describe('leave', () => {
    it('leaves using the authenticated RPC contract', async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: null,
      });

      await repository.leave('community-1', 'profile-1');

      expect(mockRpc).toHaveBeenCalledWith('leave_community', {
        p_community_id: 'community-1',
      });
    });

    it('does not send the client-provided user ID', async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: null,
      });

      await repository.leave(
        'community-1',
        'attacker-profile'
      );

      const [, args] = mockRpc.mock.calls[0];

      expect(args).not.toHaveProperty('p_user_id');
      expect(args).not.toHaveProperty('user_id');
    });

    it('throws when leaving fails', async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: { message: 'LEAVE_ERROR' },
      });

      await expect(
        repository.leave('community-1', 'profile-1')
      ).rejects.toThrow('LEAVE_ERROR');
    });
  });
});
