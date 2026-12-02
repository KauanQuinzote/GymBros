type SignupUser = { identities?: readonly unknown[] } | null;
type SignupError = { code?: string; message?: string } | null;

export function classifySignup(user: SignupUser, error: SignupError) {
  if (error) {
    return error.code === 'user_already_exists' || error.message === 'User already registered'
      ? 'existing'
      : null;
  }

  return user?.identities?.length === 0 ? 'existing' : 'created';
}

export function recoveryRedirect(webUrl?: string) {
  if (!webUrl) return 'gymbros://reset-password';
  const { origin, pathname } = new URL(webUrl);
  return origin + pathname + '?auth=recovery';
}

export function parseRecoveryLink(rawUrl: string) {
  const [destination, fragment = ''] = rawUrl.split('#', 2);
  const native = destination.split('?')[0] === 'gymbros://reset-password';
  const query = new URLSearchParams(destination.split('?')[1]);
  if (!native && query.get('auth') !== 'recovery') return null;

  const params = new URLSearchParams(fragment);
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');

  if (params.get('type') !== 'recovery' || !access_token || !refresh_token) return 'invalid';
  return { access_token, refresh_token };
}
