import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sendNotification } from 'web-push';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { finalRedirectPath, parseAccountQuery } from '@/components/activate/utilities';
import { CreateAccountSchema } from '@/actions/account/schema';
import { parsePushSubscription } from '@/domain/push';
import { canSendEmail, sendEmail } from '@/libraries/resend/client';
import { sendPush } from '@/libraries/web-push/client';
import { resolveDeliveryMode } from '@/system/delivery';

vi.mock('web-push', () => ({ sendNotification: vi.fn() }));

const target = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh: 'key', auth: 'auth' };
const message = { title: 'Title', body: 'Body', url: '/donations/DON', tag: 'DON' };

describe('push delivery selection', () => {
  let outbox: string;

  beforeEach(async () => {
    outbox = join(await mkdtemp(join(tmpdir(), 'outbox-')), 'push.jsonl');
    vi.stubEnv('PUSH_OUTBOX_PATH', outbox);
    vi.mocked(sendNotification).mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it('never delivers for real outside production unless asked to', () => {
    expect(resolveDeliveryMode('PUSH', {})).toBe('local');
    expect(resolveDeliveryMode('PUSH', { NODE_ENV: 'development' })).toBe('local');
    expect(resolveDeliveryMode('PUSH', { NODE_ENV: 'test', PUSH_DELIVERY: '' })).toBe('local');
    expect(resolveDeliveryMode('PUSH', { NODE_ENV: 'development', PUSH_DELIVERY: 'live' })).toBe(
      'live',
    );
  });

  it('always delivers for real in production and rejects unsafe values', () => {
    expect(resolveDeliveryMode('PUSH', { NODE_ENV: 'production' })).toBe('live');
    expect(() =>
      resolveDeliveryMode('PUSH', { NODE_ENV: 'production', PUSH_DELIVERY: 'local' }),
    ).toThrow('not allowed in production');
    expect(() => resolveDeliveryMode('PUSH', { PUSH_DELIVERY: 'Live' })).toThrow('must be');
  });

  it('writes to the outbox without contacting a push service, even with live keys present', async () => {
    vi.stubEnv('PUSH_DELIVERY', '');
    vi.stubEnv('VAPID_PUBLIC_KEY', 'public');
    vi.stubEnv('VAPID_PRIVATE_KEY', 'private');
    vi.stubEnv('VAPID_SUBJECT', 'mailto:test@example.test');
    await expect(sendPush(target, message)).resolves.toBe('sent');
    expect(sendNotification).not.toHaveBeenCalled();
    expect(JSON.parse(await readFile(outbox, 'utf8'))).toEqual({
      endpoint: target.endpoint,
      ...message,
    });
  });

  it('uses the push service when live and reports expired subscriptions', async () => {
    vi.stubEnv('PUSH_DELIVERY', 'live');
    vi.stubEnv('VAPID_SUBJECT', '');
    await expect(sendPush(target, message)).rejects.toThrow('VAPID_SUBJECT');
    vi.stubEnv('VAPID_PUBLIC_KEY', 'public');
    vi.stubEnv('VAPID_PRIVATE_KEY', 'private');
    vi.stubEnv('VAPID_SUBJECT', 'mailto:test@example.test');
    await expect(sendPush(target, message)).resolves.toBe('sent');
    expect(sendNotification).toHaveBeenCalledOnce();
    vi.mocked(sendNotification).mockRejectedValueOnce({ statusCode: 410 });
    await expect(sendPush(target, message)).resolves.toBe('expired');
  });
});

describe('email delivery', () => {
  const email = { to: 'donor@example.test', subject: 'Subject', text: 'Text', html: '<p>Text</p>' };
  const request = vi.fn<typeof fetch>();

  beforeEach(() => {
    request.mockReset();
    vi.stubGlobal('fetch', request);
    vi.stubEnv('RESEND_API_KEY', 'test-key');
    vi.stubEnv('EMAIL_FROM', 'Postdonate <no-reply@example.test>');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('writes to the outbox without contacting Resend, even with a live key present', async () => {
    const outbox = join(await mkdtemp(join(tmpdir(), 'outbox-')), 'email.jsonl');
    vi.stubEnv('EMAIL_OUTBOX_PATH', outbox);
    vi.stubEnv('EMAIL_DELIVERY', '');
    await sendEmail(email);
    expect(request).not.toHaveBeenCalled();
    expect(JSON.parse(await readFile(outbox, 'utf8'))).toEqual(email);
  });

  it('uses Resend when live, and reports a refusal without the recipient', async () => {
    vi.stubEnv('EMAIL_DELIVERY', 'live');
    request.mockResolvedValueOnce(Response.json({ id: 'sent' }));
    await sendEmail(email);
    const [url, init] = request.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer test-key' });
    expect(JSON.parse(String(init?.body))).toEqual({
      from: 'Postdonate <no-reply@example.test>',
      ...email,
    });

    request.mockResolvedValueOnce(new Response(email.to, { status: 403 }));
    await expect(sendEmail(email)).rejects.toThrow(/status 403$/);
  });

  it('knows when live email is not set up', () => {
    vi.stubEnv('EMAIL_DELIVERY', 'live');
    expect(canSendEmail()).toBe(true);
    vi.stubEnv('EMAIL_FROM', '');
    expect(canSendEmail()).toBe(false);
  });
});

describe('account and subscription input', () => {
  const keys = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) };
  const parse = (endpoint: string) => parsePushSubscription(JSON.stringify({ endpoint, keys }));

  it('accepts only browser push services as endpoints', () => {
    expect(parse('https://fcm.googleapis.com/fcm/send/abc')).toMatchObject(keys);
    expect(parse('https://jmt17.google.com/fcm/send/abc')).toBeDefined();
    expect(parse('https://web.push.apple.com/abc')).toBeDefined();
    for (const endpoint of [
      'http://fcm.googleapis.com/abc',
      'https://169.254.169.254/latest',
      'https://localhost/abc',
      'https://fcm.googleapis.com.evil.test/abc',
      'https://evilpush.apple.com/abc',
      'https://fcm.googleapis.com:8443/abc',
    ]) {
      expect(parse(endpoint), endpoint).toBeUndefined();
    }
    expect(parsePushSubscription('not json')).toBeUndefined();
    expect(parsePushSubscription(null)).toBeUndefined();
  });

  it('normalises the email, rejects external redirects, and requires a usable password', () => {
    const form = new FormData();
    form.set('redirect', 'https://malicious.example');
    form.set('email', ' Donor@Example.test ');
    form.set('password', 'long enough');
    expect(CreateAccountSchema.parse(form)).toEqual({
      redirect: '',
      email: 'donor@example.test',
      password: 'long enough',
    });
    form.set('password', 'short');
    expect(CreateAccountSchema.safeParse(form).success).toBe(false);
  });

  it('returns to the donation, or to the list when there is none', () => {
    expect(finalRedirectPath('/donations/DON-1')).toBe('/donations/DON-1');
    expect(finalRedirectPath('')).toBe('/donations');
    expect(parseAccountQuery({ mode: 'other', redirect: ['/a', '/b'] })).toEqual({
      mode: 'create',
      redirect: '/a',
    });
  });
});
