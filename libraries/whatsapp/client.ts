import { TrackingErrorCode } from '@/domain/errors/tracking';
import { required } from '@/domain/utilities';
import type { WhatsappMessageTemplateInput, WhatsAppResponse } from '@/libraries/whatsapp/types';
import { SystemError } from '@/system/errors';
import { requireEnv } from '@/system/guards';
import { assertWhatsAppResponseOk } from '@/system/guards/whatsapp';

export async function message(
  phoneNumber: string | null,
  { name, components }: WhatsappMessageTemplateInput,
) {
  const body = JSON.stringify({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: required(phoneNumber, TrackingErrorCode.PHONE_MISSING),
    type: 'template',
    template: {
      name,
      language: {
        code: 'en',
      },
      components,
    },
  });
  await sendWhatsAppRequest(body);
}
export async function sendOTP({ code, phoneNumber }: { code: string; phoneNumber: string }) {
  const body = JSON.stringify({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: required(phoneNumber, TrackingErrorCode.PHONE_MISSING),
    type: 'template',
    template: {
      name: 'verification_code',
      language: {
        code: 'en',
      },
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              text: `${code}`,
            },
          ],
        },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [
            {
              type: 'text',
              text: `${code}`,
            },
          ],
        },
      ],
    },
  });
  await sendWhatsAppRequest(body);
}
async function sendWhatsAppRequest(body: string): Promise<WhatsAppResponse[]> {
  const response = await callWhatsAppApi(body);
  const data = await response.json();
  assertWhatsAppResponseOk(response, data);
  return data;
}
async function callWhatsAppApi(body: string): Promise<Response> {
  // get whatsapp config from env
  const whatsAppPhoneNumberId = requireEnv('WHATSAPP_PHONE_NUMBER_ID');
  const whatsAppToken = requireEnv('WHATSAPP_SYSTEM_USER_ACCESS_TOKEN');
  // prepare headers
  const headers = new Headers();
  headers.append('Content-Type', 'application/json');
  headers.append('Authorization', `Bearer ${whatsAppToken}`);

  try {
    return await fetch(`https://graph.facebook.com/v22.0/${whatsAppPhoneNumberId}/messages`, {
      method: 'POST',
      headers,
      body,
    });
  } catch (err) {
    throw new SystemError('Failed to reach WhatsApp API', err);
  }
}
