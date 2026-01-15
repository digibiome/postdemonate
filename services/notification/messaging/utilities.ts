// message tracker through whatsapp

export async function whatsapp(
  text: string,
  from = process.env.WHATSAPP_PHONE_NUMBER_ID,
  token = process.env.WHATSAPP_SYSTEM_USER_ACCESS_TOKEN,
) {
  if (!from || !token) {
    throw new Error('WhatsApp configuration is missing');
  }
  const headers = new Headers();
  headers.append('Content-Type', 'application/json');
  headers.append('Authorization', `Bearer ${token}`);

  try {
    const response = await fetch(`https://graph.facebook.com/v22.0/${from}/messages`, {
      method: 'POST',
      headers,
      body: text,
    });
    const result: {
      messaging_product: string;
      contacts: { input: string; wa_id: string }[];
      messages: {
        id: string;
        message_status: string;
      }[];
    } = await response.json();
    console.dir(result);
    return result;
  } catch (error) {
    console.error(error);
  }
}
