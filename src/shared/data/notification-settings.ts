/**
 * Store settings that control the order confirmation sent to a customer after
 * a purchase: an email (Resend), an SMS (MSG91) and a WhatsApp message (Meta
 * WhatsApp Cloud API). The store owner fills these in under Admin → Settings.
 *
 * A setting listed here needs no seeding: it shows in admin with its default
 * and its row is created the first time it is saved.
 */

export type NotificationChannel = "email" | "sms" | "whatsapp";

export interface NotificationSettingDef {
  key: string;
  /** Also the settings group the field is shown under. */
  channel: NotificationChannel;
  /** boolean: on/off switch. secret: an API key, never sent back to the browser. */
  kind: "boolean" | "secret" | "text";
  label: string;
  description: string;
  defaultValue: string;
}

export const NOTIFICATION_SETTINGS: NotificationSettingDef[] = [
  // Email
  {
    key: "enable_order_emails",
    channel: "email",
    kind: "boolean",
    label: "Send order confirmation emails",
    description: "Emails the order ID, items and total to customers who entered an email at checkout.",
    defaultValue: "false",
  },
  {
    key: "resend_api_key",
    channel: "email",
    kind: "secret",
    label: "Resend API key",
    description: "From resend.com → API Keys. Starts with re_.",
    defaultValue: "",
  },
  {
    key: "email_from_address",
    channel: "email",
    kind: "text",
    label: "From address",
    description:
      "The sender customers see, e.g. Bestie Cares <orders@yourdomain.com>. The domain must be verified in Resend.",
    defaultValue: "",
  },

  // SMS
  {
    key: "sms_enabled",
    channel: "sms",
    kind: "boolean",
    label: "Send order confirmation SMS",
    description: "Texts the order ID and amount to the mobile number given at checkout.",
    defaultValue: "false",
  },
  {
    key: "msg91_auth_key",
    channel: "sms",
    kind: "secret",
    label: "MSG91 auth key",
    description: "From the MSG91 dashboard → Authkey.",
    defaultValue: "",
  },
  {
    key: "msg91_template_id",
    channel: "sms",
    kind: "text",
    label: "MSG91 template ID",
    description:
      "ID of your DLT-approved SMS template in MSG91. The template may use the variables ##name##, ##order_id## and ##amount##.",
    defaultValue: "",
  },

  // WhatsApp
  {
    key: "whatsapp_enabled",
    channel: "whatsapp",
    kind: "boolean",
    label: "Send order confirmation on WhatsApp",
    description: "Sends your approved WhatsApp template to the mobile number given at checkout.",
    defaultValue: "false",
  },
  {
    key: "whatsapp_access_token",
    channel: "whatsapp",
    kind: "secret",
    label: "WhatsApp access token",
    description: "A permanent (system user) access token from Meta Business with the whatsapp_business_messaging permission.",
    defaultValue: "",
  },
  {
    key: "whatsapp_phone_number_id",
    channel: "whatsapp",
    kind: "text",
    label: "WhatsApp phone number ID",
    description: "The Phone number ID shown in Meta → WhatsApp → API Setup (not the phone number itself).",
    defaultValue: "",
  },
  {
    key: "whatsapp_template_name",
    channel: "whatsapp",
    kind: "text",
    label: "WhatsApp template name",
    description:
      "Name of your approved template. Its body must have exactly three variables: {{1}} customer name, {{2}} order ID, {{3}} amount.",
    defaultValue: "",
  },
  {
    key: "whatsapp_template_language",
    channel: "whatsapp",
    kind: "text",
    label: "WhatsApp template language code",
    description: "The language the template was approved in, e.g. en, en_US or hi.",
    defaultValue: "en",
  },
];

export const NOTIFICATION_SETTING_BY_KEY = new Map(NOTIFICATION_SETTINGS.map((d) => [d.key, d]));

export const NOTIFICATION_CHANNEL_TITLES: Record<NotificationChannel, string> = {
  email: "Order Confirmation Email (Resend)",
  sms: "Order Confirmation SMS (MSG91)",
  whatsapp: "Order Confirmation WhatsApp (Meta Cloud API)",
};
