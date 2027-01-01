/**
 * Store settings that control the messages sent to a customer when an order
 * is confirmed, shipped and delivered, and the new-order alert sent to the
 * store owner: an email (Resend), an SMS (MSG91) and a
 * WhatsApp message (Meta WhatsApp Cloud API). The store owner fills these in under Admin → Settings.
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
    label: "Send order emails",
    description:
      "Emails customers who entered an email at checkout when their order is confirmed, shipped and delivered.",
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
  {
    key: "admin_alert_email",
    channel: "email",
    kind: "text",
    label: "New order alert: your email address",
    description:
      "Get an email for every new order. Separate several addresses with commas. Leave empty for no alert.",
    defaultValue: "",
  },

  // SMS
  {
    key: "sms_enabled",
    channel: "sms",
    kind: "boolean",
    label: "Send order SMS",
    description: "Texts the mobile number given at checkout. Each message is sent only if its template ID below is filled in.",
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
    label: "MSG91 template ID: order confirmed",
    description:
      "ID of your DLT-approved SMS template in MSG91. The template may use the variables ##name##, ##order_id## and ##amount##.",
    defaultValue: "",
  },
  {
    key: "msg91_shipped_template_id",
    channel: "sms",
    kind: "text",
    label: "MSG91 template ID: order shipped",
    description:
      "Sent when you mark an order as SHIPPED. Same variables, plus ##courier## and ##tracking_number##. Leave empty to send no shipped SMS.",
    defaultValue: "",
  },
  {
    key: "msg91_delivered_template_id",
    channel: "sms",
    kind: "text",
    label: "MSG91 template ID: order delivered",
    description: "Sent when you mark an order as DELIVERED. Same variables. Leave empty to send no delivered SMS.",
    defaultValue: "",
  },
  {
    key: "admin_alert_sms_number",
    channel: "sms",
    kind: "text",
    label: "New order alert: your mobile number",
    description: "Get an SMS for every new order. Needs the alert template ID below. Leave empty for no alert.",
    defaultValue: "",
  },
  {
    key: "msg91_admin_template_id",
    channel: "sms",
    kind: "text",
    label: "MSG91 template ID: new order alert",
    description:
      "Template for the alert sent to you. It may use ##order_id##, ##name## (the customer's name) and ##amount##.",
    defaultValue: "",
  },

  // WhatsApp
  {
    key: "whatsapp_enabled",
    channel: "whatsapp",
    kind: "boolean",
    label: "Send order messages on WhatsApp",
    description:
      "Sends your approved WhatsApp templates to the mobile number given at checkout. Each message is sent only if its template name below is filled in.",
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
    label: "WhatsApp template name: order confirmed",
    description:
      "Name of your approved template. Its body must have exactly three variables: {{1}} customer name, {{2}} order ID, {{3}} amount.",
    defaultValue: "",
  },
  {
    key: "whatsapp_shipped_template_name",
    channel: "whatsapp",
    kind: "text",
    label: "WhatsApp template name: order shipped",
    description:
      "Sent when you mark an order as SHIPPED. Its body must have exactly four variables: {{1}} customer name, {{2}} order ID, {{3}} courier name, {{4}} tracking number. Leave empty to send no shipped message.",
    defaultValue: "",
  },
  {
    key: "whatsapp_delivered_template_name",
    channel: "whatsapp",
    kind: "text",
    label: "WhatsApp template name: order delivered",
    description:
      "Sent when you mark an order as DELIVERED. Its body must have exactly two variables: {{1}} customer name, {{2}} order ID. Leave empty to send no delivered message.",
    defaultValue: "",
  },
  {
    key: "admin_alert_whatsapp_number",
    channel: "whatsapp",
    kind: "text",
    label: "New order alert: your WhatsApp number",
    description:
      "Get a WhatsApp message for every new order. Must be a different number from the one the store sends from. Needs the alert template below. Leave empty for no alert.",
    defaultValue: "",
  },
  {
    key: "whatsapp_admin_template_name",
    channel: "whatsapp",
    kind: "text",
    label: "WhatsApp template name: new order alert",
    description:
      "Template for the alert sent to you. Its body must have exactly three variables: {{1}} order ID, {{2}} customer name, {{3}} amount.",
    defaultValue: "",
  },
  {
    key: "whatsapp_template_language",
    channel: "whatsapp",
    kind: "text",
    label: "WhatsApp template language code",
    description: "The language the templates were approved in, e.g. en, en_US or hi.",
    defaultValue: "en",
  },
];

export const NOTIFICATION_SETTING_BY_KEY = new Map(NOTIFICATION_SETTINGS.map((d) => [d.key, d]));

export const NOTIFICATION_CHANNEL_TITLES: Record<NotificationChannel, string> = {
  email: "Order Emails (Resend)",
  sms: "Order SMS (MSG91)",
  whatsapp: "Order WhatsApp Messages (Meta Cloud API)",
};
