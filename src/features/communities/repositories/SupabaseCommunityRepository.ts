
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  Community,
  CommunityMember,
  CreateCommunityPayload,
  JoinCommunityPayload,
} from '../types';
import { CommunityError, CommunityRepository } from './CommunityRepository';
import {
  invalidInviteCodeError,
  parseCreatePayload,
  parseJoinPayload,
} from './InMemoryCommunityRepository';

type CommunityRow = Omit<Community, 'description' | 'created_by'> & {
  description: string | null;
  created_by: string | null;
};

const toCommunity = (row: CommunityRow): Community => ({
  id: row.id,
  name: row.name,
  description: row.description ?? undefined,
  invite_code: row.invite_code,
  created_by: row.created_by ?? '',
  created_at: row.created_at,
});

const unknownError = (message: string): CommunityError =>
  new CommunityError('UNKNOWN', message);

export class SupabaseCommunityRepository implements CommunityRepository {
  constructor(private readonly client: SupabaseClient) {}

  async create(payload: CreateCommunityPayload): Promise<Community> {
    const validated = parseCreatePayload(payload);

    const { data, error } = await this.client.rpc('create_community', {
      p_name: validated.name,
      p_description: validated.description ?? null,
    });

    if (error || !data) {
      throw unknownError(
        error?.message ?? 'Não foi possível criar a comunidade.'
      );
    }

    return toCommunity(data as CommunityRow);
  }

  async join(payload: JoinCommunityPayload): Promise<Community> {
    const validated = parseJoinPayload(payload);

    const { data, error } = await this.client.rpc('join_community', {
      p_invite_code: validated.invite_code,
    });

    if (error?.message?.includes('INVALID_INVITE_CODE')) {
      throw invalidInviteCodeError();
    }

    if (error || !data) {
      throw unknownError(
        error?.message ?? 'Não foi possível entrar na comunidade.'
      );
    }

    return toCommunity(data as CommunityRow);
  }

  async listForUser(_userId: string): Promise<Community[]> {
    // O RLS identifica o usuário pela sessão Auth.
    // Não filtramos por um ID fornecido pelo cliente.
    const { data, error } = await this.client
      .from('community_members')
      .select('communities(*)');

    if (error) {
      throw unknownError(error.message);
    }

    const rows = (data ?? []) as unknown as {
      communities: CommunityRow | null;
    }[];

    return rows
      .flatMap(({ communities }) =>
        communities ? [toCommunity(communities)] : []
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async listMembers(communityId: string): Promise<CommunityMember[]> {
    // A política RLS permite apenas comunidades das quais
    // o usuário autenticado participa.
    const { data, error } = await this.client
      .from('community_members')
      .select('*')
      .eq('community_id', communityId);

    if (error) {
      throw unknownError(error.message);
    }

    return (data ?? []) as CommunityMember[];
  }

  async leave(communityId: string, _userId: string): Promise<void> {
    // O userId recebido pela interface é ignorado.
    // A RPC identifica o usuário exclusivamente por auth.uid().
    const { error } = await this.client.rpc('leave_community', {
      p_community_id: communityId,
    });

    if (error) {
      throw unknownError(error.message);
    }
  }
}
