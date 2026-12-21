import { ActivationContextSchema, PhoneChangeContextSchema } from '@/actions/account/schema';
import { activationPath, finalRedirectPath } from '@/components/activate/utilities';
import {
  activationOTPResendAvailableAt,
  canResendActivationOTP,
} from '@/domain/activation/cooldown';
import { describe, expect, it } from 'vitest';

describe('activation intent and cooldown', () => {
  it('keeps redirect and follow intent separate and URL-encoded', () => {
    expect(
      activationPath('/activate', {
        redirect: '/donations/DON 1?details=true',
        followTag: 'DON 1',
      }),
    ).toBe('/activate?redirect=%2Fdonations%2FDON+1%3Fdetails%3Dtrue&followTag=DON+1');
    expect(finalRedirectPath('/donations/DON-1', true)).toBe(
      '/donations/DON-1?details=true&followed=true',
    );
  });

  it('rejects external redirects and slash-bearing follow tags', () => {
    const form = new FormData();
    form.set('redirect', 'https://malicious.example');
    form.set('followTag', '../DON');
    expect(ActivationContextSchema.parse(form)).toEqual({ redirect: '', followTag: '' });
  });

  it('enforces the full 30-second resend boundary', () => {
    const requested = new Date('2027-01-01T00:00:00.000Z');
    expect(activationOTPResendAvailableAt(requested)).toEqual(new Date('2027-01-01T00:00:30.000Z'));
    expect(canResendActivationOTP(requested, new Date('2027-01-01T00:00:29.999Z'))).toBe(false);
    expect(canResendActivationOTP(requested, new Date('2027-01-01T00:00:30.000Z'))).toBe(true);
  });

  it('validates a phone-change candidate without changing the stored account number', () => {
    const valid = new FormData();
    valid.set('code', '+60');
    valid.set('phone', '123456789');
    expect(PhoneChangeContextSchema.parse(valid)).toEqual({ code: '+60', phone: '123456789' });

    const invalid = new FormData();
    invalid.set('code', '60');
    invalid.set('phone', '+601234');
    expect(PhoneChangeContextSchema.safeParse(invalid).success).toBe(false);
  });
});
