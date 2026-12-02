
import { classifySignup, parseRecoveryLink } from '../services/accountRecovery';

describe('account recovery', () => {
  it('distinguishes the production duplicate response from a new signup', () => {
    expect(classifySignup({ identities: [] }, null)).toBe('existing');
    expect(classifySignup({ identities: [{}] }, null)).toBe('created');
    expect(classifySignup(null, { code: 'user_already_exists' })).toBe('existing');
    expect(classifySignup({ }, null)).toBe('created');
  });

  it.each(['https://example.org/GymBros/?auth=recovery', 'gymbros://reset-password'])(
    'reads the recovery session from %s',
    (url) => {
      expect(parseRecoveryLink(url + '#type=recovery&access_token=a&refresh_token=b')).toEqual({
        access_token: 'a', refresh_token: 'b',
      });
      expect(parseRecoveryLink(url + '#error_code=otp_expired')).toBe('invalid');
      expect(parseRecoveryLink(url + '#type=signup&access_token=a&refresh_token=b')).toBe('invalid');
    },
  );

  it('ignores signup confirmation links', () => {
    expect(parseRecoveryLink('gymbros://#type=signup&access_token=a&refresh_token=b')).toBeNull();
  });
});
