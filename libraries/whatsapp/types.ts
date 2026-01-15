export type WhatsAppResponse = {
  messaging_product: string;
  contacts: { input: string; wa_id: string }[];
  messages: {
    id: string;
    message_status: string;
  };
};
interface WhatsAppComponent {
  type: 'body' | 'button';
  sub_type?: 'URL';
  index?: number;
  parameters: {
    type: 'text';
    text: string;
    parameter_name?: string;
  }[];
}
export interface WhatsappMessageTemplateInput {
  name: string;
  components: WhatsAppComponent[];
}
