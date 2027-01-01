import { after } from "next/server";
import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { prisma } from "@/backend/db/client";
import { env } from "@/backend/env";
import { LEGAL } from "@/shared/data/legal";
import {
  NOTIFICATION_SETTINGS,
  NotificationChannel,
} from "@/shared/data/notification-settings";

/** The moments in an order's life the customer is told about. */
export type OrderEvent = "confirmed" | "shipped" | "delivered";

const EVENT_STATUS: Record<OrderEvent, OrderStatus | null> = {
  confirmed: null,
  shipped: OrderStatus.SHIPPED,
  delivered: OrderStatus.DELIVERED,
};

/** Per event: email wording, and the settings that hold the SMS and WhatsApp templates. */
const EVENT_CONTENT: Record<
  OrderEvent,
  {
    subject: (brand: string, orderId: string) => string;
    heading: (name: string) => string;
    intro: (brand: string) => string;
    smsTemplateKey: string;
    whatsappTemplateKey: string;
  }
> = {
  confirmed: {
    subject: (brand, id) => `Your ${brand} order ${id} is confirmed`,
    heading: (name) => `Thank you for your order, ${name}!`,
    intro: (brand) => `Your ${brand} order is confirmed.`,
    smsTemplateKey: "msg91_template_id",
    whatsappTemplateKey: "whatsapp_template_name",
  },
  shipped: {
    subject: (brand, id) => `Your ${brand} order ${id} has shipped`,
    heading: (name) => `Your order is on its way, ${name}!`,
    intro: (brand) => `Your ${brand} order has been shipped and will reach you soon.`,
    smsTemplateKey: "msg91_shipped_template_id",
    whatsappTemplateKey: "whatsapp_shipped_template_name",
  },
  delivered: {
    subject: (brand, id) => `Your ${brand} order ${id} has been delivered`,
    heading: (name) => `Your order has been delivered, ${name}!`,
    intro: (brand) => `Your ${brand} order has been delivered. We hope you love it.`,
    smsTemplateKey: "msg91_delivered_template_id",
    whatsappTemplateKey: "whatsapp_delivered_template_name",
  },
};

/** What an order message says, on any channel. */
interface OrderSummary {
  orderId: string;
  customerName: string;
  email: string | null;
  phone: string;
  items: { name: string; packType: string; quantity: number; totalPrice: number }[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCode: string | null;
  paidOnline: boolean;
  addressLines: string[];
  courierName: string | null;
  trackingNumber: string | null;
}

export type SendResult = { ok: true } | { ok: false; error: string };

type Settings = Map<string, string>;

const SEND_TIMEOUT_MS = 10_000;
/** Meta retires Graph API versions about two years after release; an expired one is served by the oldest live version. */
const WHATSAPP_GRAPH_VERSION = "v23.0";

const SAMPLE_ORDER: Omit<OrderSummary, "email" | "phone"> = {
  orderId: "BC-000000",
  customerName: "Test Customer",
  items: [{ name: "Sample Product", packType: "Single Unit", quantity: 1, totalPrice: 499 }],
  subtotal: 499,
  discountAmount: 0,
  shippingFee: 0,
  totalAmount: 499,
  couponCode: null,
  paidOnline: false,
  addressLines: ["This is a test message from your store settings."],
  courierName: null,
  trackingNumber: null,
};

function rupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * A mobile number as digits with the country code, which is what MSG91 and
 * WhatsApp expect. A bare 10-digit number is taken as an Indian mobile.
 */
export function toInternationalDigits(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

function trackOrderUrl(orderId: string): string {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  return `${base}/track-order?orderId=${encodeURIComponent(orderId)}`;
}

async function loadSettings(): Promise<Settings> {
  const rows = await prisma.storeSetting.findMany({
    where: { key: { in: [...NOTIFICATION_SETTINGS.map((d) => d.key), "support_email", "support_phone"] } },
    select: { key: true, value: true },
  });
  const saved = new Map(rows.map((r) => [r.key, r.value.trim()]));
  const settings: Settings = new Map(NOTIFICATION_SETTINGS.map((d) => [d.key, d.defaultValue]));
  for (const [key, value] of saved) settings.set(key, value);
  // A Resend key in the server environment works when none is saved in admin.
  if (!settings.get("resend_api_key") && !env.RESEND_API_KEY.includes("YourResendApiKey")) {
    settings.set("resend_api_key", env.RESEND_API_KEY);
  }
  return settings;
}

/** Read the provider's reply without trusting it to be JSON. */
async function readReply(res: Response): Promise<{ json: any; text: string }> {
  const text = await res.text().catch(() => "");
  try {
    return { json: JSON.parse(text), text };
  } catch {
    return { json: null, text };
  }
}

function failure(error: unknown): SendResult {
  if (error instanceof Error && error.name === "TimeoutError") {
    return { ok: false, error: "The provider did not answer in time." };
  }
  return { ok: false, error: error instanceof Error ? error.message : "Could not reach the provider." };
}

// ----------------------------------------------------------------------------
// Email (Resend)
// ----------------------------------------------------------------------------

/** The item and totals rows shared by every order email. */
function orderLines(order: OrderSummary) {
  const totals: [string, string][] = [["Subtotal", rupees(order.subtotal)]];
  if (order.discountAmount > 0) {
    totals.push([`Discount${order.couponCode ? ` (${order.couponCode})` : ""}`, `- ${rupees(order.discountAmount)}`]);
  }
  totals.push(["Delivery", order.shippingFee > 0 ? rupees(order.shippingFee) : "Free"]);

  const itemRows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(i.name)}<br><span style="color:#777;font-size:13px;">${escapeHtml(i.packType)} × ${i.quantity}</span></td>
        <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;white-space:nowrap;">${rupees(i.totalPrice)}</td>
      </tr>`
    )
    .join("");
  const totalRows = totals
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 0;color:#555;">${escapeHtml(label)}</td><td style="padding:4px 0;text-align:right;">${escapeHtml(value)}</td></tr>`
    )
    .join("");
  return { totals, itemRows, totalRows };
}

function buildEmail(order: OrderSummary, settings: Settings, event: OrderEvent) {
  const brand = LEGAL.brandName;
  const content = EVENT_CONTENT[event];
  const heading = content.heading(order.customerName);
  const intro = content.intro(brand);
  // Once delivered, a Cash on Delivery order is no longer "to pay".
  const totalLabel =
    event === "delivered" ? "Total" : order.paidOnline ? "Total paid" : "Total to pay on delivery";
  const supportEmail = settings.get("support_email") || "";
  const payment = order.paidOnline ? "Paid online" : "Cash on Delivery";
  const trackUrl = trackOrderUrl(order.orderId);
  const { totals, itemRows, totalRows } = orderLines(order);
  // Courier details belong to the "shipped" email; they are filled in by the store.
  const shipmentLines =
    event === "shipped"
      ? [
          order.courierName ? `Courier: ${order.courierName}` : "",
          order.trackingNumber ? `Tracking number: ${order.trackingNumber}` : "",
        ].filter(Boolean)
      : [];

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#222;line-height:1.5;">
  <h2 style="margin:0 0 4px;">${escapeHtml(heading)}</h2>
  <p style="margin:0 0 16px;color:#555;">${escapeHtml(intro)}</p>
  <p style="margin:0 0 16px;padding:12px 16px;background:#f6f6f6;border-radius:8px;">
    Order ID: <strong>${escapeHtml(order.orderId)}</strong><br>
    Payment: ${payment}${shipmentLines.map((line) => `<br>${escapeHtml(line)}`).join("")}
  </p>
  <table style="width:100%;border-collapse:collapse;">${itemRows}</table>
  <table style="width:100%;border-collapse:collapse;margin-top:8px;">
    ${totalRows}
    <tr><td style="padding:8px 0;font-weight:bold;border-top:1px solid #ddd;">${totalLabel}</td><td style="padding:8px 0;text-align:right;font-weight:bold;border-top:1px solid #ddd;">${rupees(order.totalAmount)}</td></tr>
  </table>
  <p style="margin:16px 0 4px;font-weight:bold;">${event === "delivered" ? "Delivered to" : "Delivering to"}</p>
  <p style="margin:0 0 16px;color:#555;">${order.addressLines.map(escapeHtml).join("<br>")}</p>
  <p style="margin:0 0 16px;"><a href="${escapeHtml(trackUrl)}" style="display:inline-block;padding:10px 18px;background:#222;color:#fff;text-decoration:none;border-radius:6px;">Track your order</a></p>
  <p style="margin:0;color:#777;font-size:13px;">To track, use your order ID and the mobile number you gave at checkout.${
    supportEmail ? ` Need help? Write to ${escapeHtml(supportEmail)}.` : ""
  }</p>
</div>`;

  const text = [
    heading,
    intro,
    "",
    `Order ID: ${order.orderId}`,
    `Payment: ${payment}`,
    ...shipmentLines,
    "",
    ...order.items.map((i) => `${i.name} (${i.packType}) x ${i.quantity}: ${rupees(i.totalPrice)}`),
    "",
    ...totals.map(([label, value]) => `${label}: ${value}`),
    `${totalLabel}: ${rupees(order.totalAmount)}`,
    "",
    event === "delivered" ? "Delivered to:" : "Delivering to:",
    ...order.addressLines,
    "",
    `Track your order: ${trackUrl}`,
    supportEmail ? `Need help? Write to ${supportEmail}.` : "",
  ].join("\n");

  return { subject: content.subject(brand, order.orderId), html, text };
}

/** The email that tells the store owner a new order has come in. */
function buildStoreAlertEmail(order: OrderSummary) {
  const payment = order.paidOnline ? "Paid online" : "Cash on Delivery";
  const totalLabel = order.paidOnline ? "Total paid" : "Total to collect on delivery";
  const adminUrl = `${env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "")}/admin/orders`;
  const { totals, itemRows, totalRows } = orderLines(order);

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#222;line-height:1.5;">
  <h2 style="margin:0 0 16px;">New order received</h2>
  <p style="margin:0 0 16px;padding:12px 16px;background:#f6f6f6;border-radius:8px;">
    Order ID: <strong>${escapeHtml(order.orderId)}</strong><br>
    Payment: ${payment}<br>
    Customer: ${escapeHtml(order.customerName)}<br>
    Mobile: ${escapeHtml(order.phone)}${order.email ? `<br>Email: ${escapeHtml(order.email)}` : ""}
  </p>
  <table style="width:100%;border-collapse:collapse;">${itemRows}</table>
  <table style="width:100%;border-collapse:collapse;margin-top:8px;">
    ${totalRows}
    <tr><td style="padding:8px 0;font-weight:bold;border-top:1px solid #ddd;">${totalLabel}</td><td style="padding:8px 0;text-align:right;font-weight:bold;border-top:1px solid #ddd;">${rupees(order.totalAmount)}</td></tr>
  </table>
  <p style="margin:16px 0 4px;font-weight:bold;">Deliver to</p>
  <p style="margin:0 0 16px;color:#555;">${order.addressLines.map(escapeHtml).join("<br>")}</p>
  <p style="margin:0;"><a href="${escapeHtml(adminUrl)}" style="display:inline-block;padding:10px 18px;background:#222;color:#fff;text-decoration:none;border-radius:6px;">Open orders in admin</a></p>
</div>`;

  const text = [
    "New order received",
    "",
    `Order ID: ${order.orderId}`,
    `Payment: ${payment}`,
    `Customer: ${order.customerName}`,
    `Mobile: ${order.phone}`,
    order.email ? `Email: ${order.email}` : "",
    "",
    ...order.items.map((i) => `${i.name} (${i.packType}) x ${i.quantity}: ${rupees(i.totalPrice)}`),
    "",
    ...totals.map(([label, value]) => `${label}: ${value}`),
    `${totalLabel}: ${rupees(order.totalAmount)}`,
    "",
    "Deliver to:",
    ...order.addressLines,
    "",
    `Open orders in admin: ${adminUrl}`,
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");

  return {
    subject: `New order ${order.orderId}: ${rupees(order.totalAmount)} (${payment})`,
    html,
    text,
  };
}

/** Comma-separated addresses from a setting, keeping only well-formed ones. */
function parseEmailList(value: string | undefined): string[] {
  return (value || "")
    .split(/[,;\s]+/)
    .map((a) => a.trim())
    .filter((a) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a));
}

async function postEmail(
  settings: Settings,
  message: {
    to: string[];
    subject: string;
    html: string;
    text: string;
    replyTo?: string;
    /** Resend drops a repeat of the same key, so the same email is never sent twice. */
    idempotencyKey?: string;
  }
): Promise<SendResult> {
  const apiKey = settings.get("resend_api_key");
  const from = settings.get("email_from_address");
  if (!apiKey) return { ok: false, error: "Resend API key is not set." };
  if (!from) return { ok: false, error: "From address is not set." };
  if (message.to.length === 0) return { ok: false, error: "No email address." };

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(message.idempotencyKey ? { "Idempotency-Key": message.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (res.ok) return { ok: true };
    const { json, text: body } = await readReply(res);
    return { ok: false, error: json?.message || body.slice(0, 200) || `Resend answered ${res.status}.` };
  } catch (error) {
    return failure(error);
  }
}

function sendEmail(
  order: OrderSummary,
  settings: Settings,
  event: OrderEvent,
  isTest: boolean
): Promise<SendResult> {
  const { subject, html, text } = buildEmail(order, settings, event);
  return postEmail(settings, {
    to: order.email ? [order.email] : [],
    subject: isTest ? `[Test] ${subject}` : subject,
    html,
    text,
    replyTo: settings.get("support_email") || undefined,
    idempotencyKey: isTest
      ? undefined
      : event === "confirmed"
        ? `order-confirmation/${order.orderId}`
        : `order-${event}/${order.orderId}`,
  });
}

function sendStoreAlertEmail(order: OrderSummary, settings: Settings, to: string[]): Promise<SendResult> {
  return postEmail(settings, {
    ...buildStoreAlertEmail(order),
    to,
    // Replying to the alert writes to the customer.
    replyTo: order.email || undefined,
    idempotencyKey: `order-alert/${order.orderId}`,
  });
}

// ----------------------------------------------------------------------------
// SMS (MSG91 template "flow" API)
// ----------------------------------------------------------------------------

async function postSms(
  settings: Settings,
  templateId: string | undefined,
  phone: string,
  variables: Record<string, string>
): Promise<SendResult> {
  const authKey = settings.get("msg91_auth_key");
  if (!authKey) return { ok: false, error: "MSG91 auth key is not set." };
  if (!templateId) return { ok: false, error: "MSG91 template ID is not set." };
  const mobile = toInternationalDigits(phone);
  if (!mobile) return { ok: false, error: "The mobile number is not valid." };

  try {
    const res = await fetch("https://control.msg91.com/api/v5/flow", {
      method: "POST",
      headers: { authkey: authKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        template_id: templateId,
        short_url: "0",
        recipients: [{ mobiles: mobile, ...variables }],
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    const { json, text } = await readReply(res);
    // MSG91 reports some failures with HTTP 200 and type "error".
    if (res.ok && json?.type !== "error") return { ok: true };
    return { ok: false, error: json?.message || text.slice(0, 200) || `MSG91 answered ${res.status}.` };
  } catch (error) {
    return failure(error);
  }
}

/** What a template shows when the store left a shipment detail empty; a template variable cannot be blank. */
const NO_COURIER = "our delivery partner";
const NO_TRACKING_NUMBER = "not available";

function smsVariables(order: OrderSummary): Record<string, string> {
  return {
    name: order.customerName,
    order_id: order.orderId,
    amount: String(order.totalAmount),
    courier: order.courierName || NO_COURIER,
    tracking_number: order.trackingNumber || NO_TRACKING_NUMBER,
  };
}

function sendSms(order: OrderSummary, settings: Settings, event: OrderEvent): Promise<SendResult> {
  return postSms(settings, settings.get(EVENT_CONTENT[event].smsTemplateKey), order.phone, smsVariables(order));
}

function sendStoreAlertSms(order: OrderSummary, settings: Settings, to: string): Promise<SendResult> {
  return postSms(settings, settings.get("msg91_admin_template_id"), to, smsVariables(order));
}

// ----------------------------------------------------------------------------
// WhatsApp (Meta WhatsApp Cloud API, approved template)
// ----------------------------------------------------------------------------

async function postWhatsApp(
  settings: Settings,
  templateName: string | undefined,
  phone: string,
  /** The template's body variables, in order. Their count must match the approved template. */
  bodyVariables: string[]
): Promise<SendResult> {
  const token = settings.get("whatsapp_access_token");
  const phoneNumberId = settings.get("whatsapp_phone_number_id");
  const language = settings.get("whatsapp_template_language") || "en";
  if (!token) return { ok: false, error: "WhatsApp access token is not set." };
  if (!phoneNumberId) return { ok: false, error: "WhatsApp phone number ID is not set." };
  if (!templateName) return { ok: false, error: "WhatsApp template name is not set." };
  const to = toInternationalDigits(phone);
  if (!to) return { ok: false, error: "The mobile number is not valid." };

  try {
    const res = await fetch(
      `https://graph.facebook.com/${WHATSAPP_GRAPH_VERSION}/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: templateName,
            language: { code: language },
            components: [
              { type: "body", parameters: bodyVariables.map((text) => ({ type: "text", text })) },
            ],
          },
        }),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      }
    );
    if (res.ok) return { ok: true };
    const { json, text } = await readReply(res);
    const detail = json?.error?.error_data?.details;
    const message = json?.error?.message || text.slice(0, 200) || `WhatsApp answered ${res.status}.`;
    return { ok: false, error: detail ? `${message} ${detail}` : message };
  } catch (error) {
    return failure(error);
  }
}

function sendWhatsApp(order: OrderSummary, settings: Settings, event: OrderEvent): Promise<SendResult> {
  // Every template starts with the name and order ID. The confirmation adds
  // the amount; the shipped one adds the courier and tracking number.
  const variables = [order.customerName, order.orderId];
  if (event === "confirmed") variables.push(rupees(order.totalAmount));
  if (event === "shipped") {
    variables.push(order.courierName || NO_COURIER, order.trackingNumber || NO_TRACKING_NUMBER);
  }
  return postWhatsApp(settings, settings.get(EVENT_CONTENT[event].whatsappTemplateKey), order.phone, variables);
}

function sendStoreAlertWhatsApp(order: OrderSummary, settings: Settings, to: string): Promise<SendResult> {
  return postWhatsApp(settings, settings.get("whatsapp_admin_template_name"), to, [
    order.orderId,
    order.customerName,
    rupees(order.totalAmount),
  ]);
}

// ----------------------------------------------------------------------------

const CHANNEL_LABELS: Record<NotificationChannel, string> = {
  email: "Email",
  sms: "SMS",
  whatsapp: "WhatsApp",
};

const EVENT_LABELS: Record<OrderEvent, string> = {
  confirmed: "confirmation",
  shipped: "shipped message",
  delivered: "delivered message",
};

export class NotificationService {
  /**
   * Tell the customer their order is confirmed, shipped or delivered, on
   * every channel that is switched on in Admin → Settings. A confirmed order
   * also alerts the store owner. Never throws: a failed message must not
   * affect the order. The outcome is written to the audit log.
   */
  static async sendOrderUpdate(orderId: string, event: OrderEvent): Promise<void> {
    try {
      const content = EVENT_CONTENT[event];
      const settings = await loadSettings();
      // A channel that is switched on but has no keys yet is treated as off.
      const has = (...keys: string[]) => keys.every((k) => Boolean(settings.get(k)));
      const emailReady =
        settings.get("enable_order_emails") === "true" && has("resend_api_key", "email_from_address");
      const smsReady = settings.get("sms_enabled") === "true" && has("msg91_auth_key");
      const whatsappReady =
        settings.get("whatsapp_enabled") === "true" && has("whatsapp_access_token", "whatsapp_phone_number_id");

      const emailOn = emailReady;
      const smsOn = smsReady && has(content.smsTemplateKey);
      const whatsappOn = whatsappReady && has(content.whatsappTemplateKey);

      // The store owner hears about a new order at the moment it is confirmed.
      const isNewOrder = event === "confirmed";
      const alertEmails = isNewOrder && emailReady ? parseEmailList(settings.get("admin_alert_email")) : [];
      const alertSmsTo =
        isNewOrder && smsReady && has("msg91_admin_template_id") ? settings.get("admin_alert_sms_number") || "" : "";
      const alertWhatsAppTo =
        isNewOrder && whatsappReady && has("whatsapp_admin_template_name")
          ? settings.get("admin_alert_whatsapp_number") || ""
          : "";
      const anyAlert = alertEmails.length > 0 || Boolean(alertSmsTo) || Boolean(alertWhatsAppTo);
      if (!emailOn && !smsOn && !whatsappOn && !anyAlert) return;

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { customer: true, address: true, items: true },
      });
      if (!order || order.status === OrderStatus.CANCELLED) return;
      const paidOnline = order.paymentStatus === PaymentStatus.PAID;
      if (event === "confirmed") {
        // An online order is only confirmed once its payment has arrived.
        if (order.paymentMethod !== PaymentMethod.COD && !paidOnline) return;
      } else if (order.status !== EVENT_STATUS[event]) {
        // The order has moved on since this message was queued.
        return;
      }

      const summary: OrderSummary = {
        orderId: order.id,
        customerName: order.address.recipientName || order.customer.name,
        email: order.customer.email,
        phone: order.address.phoneNumber || order.customer.phone,
        items: order.items.map((i) => ({
          name: i.productName,
          packType: i.packType,
          quantity: i.quantity,
          totalPrice: i.totalPrice,
        })),
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        shippingFee: order.shippingFee,
        totalAmount: order.totalAmount,
        couponCode: order.couponCode,
        paidOnline,
        addressLines: [
          order.address.recipientName,
          order.address.addressLine1,
          order.address.addressLine2 || "",
          [order.address.city, order.address.state, order.address.postalCode].filter(Boolean).join(", "),
        ].filter(Boolean),
        courierName: order.courierName,
        trackingNumber: order.trackingNumber,
      };

      const jobs: [string, Promise<SendResult>][] = [];
      if (emailOn && summary.email) jobs.push([CHANNEL_LABELS.email, sendEmail(summary, settings, event, false)]);
      if (smsOn) jobs.push([CHANNEL_LABELS.sms, sendSms(summary, settings, event)]);
      if (whatsappOn) jobs.push([CHANNEL_LABELS.whatsapp, sendWhatsApp(summary, settings, event)]);
      if (alertEmails.length > 0) {
        jobs.push(["Store alert email", sendStoreAlertEmail(summary, settings, alertEmails)]);
      }
      if (alertSmsTo) jobs.push(["Store alert SMS", sendStoreAlertSms(summary, settings, alertSmsTo)]);
      if (alertWhatsAppTo) {
        jobs.push(["Store alert WhatsApp", sendStoreAlertWhatsApp(summary, settings, alertWhatsAppTo)]);
      }
      if (jobs.length === 0) return;

      const results = await Promise.all(jobs.map(([, job]) => job));
      const outcome = jobs.map(([label], i) => {
        const result = results[i];
        return result.ok ? `${label} sent` : `${label} failed (${result.error})`;
      });
      const anyFailed = results.some((r) => !r.ok);
      if (anyFailed) console.error("[Notification] Order", orderId, outcome.join("; "));

      await prisma.auditLog.create({
        data: {
          action: anyFailed ? "ORDER_NOTIFICATION_FAILED" : "ORDER_NOTIFICATION_SENT",
          entityType: "Order",
          entityId: orderId,
          summary: `Order ${orderId} ${EVENT_LABELS[event]}: ${outcome.join("; ")}`.slice(0, 1000),
        },
      });
    } catch (error) {
      console.error(`[Notification] Could not send ${event} message for`, orderId, error);
    }
  }

  static sendOrderConfirmation(orderId: string): Promise<void> {
    return NotificationService.sendOrderUpdate(orderId, "confirmed");
  }

  /** Send the message once the current request has been answered, so nobody is kept waiting. */
  static queueOrderUpdate(orderId: string, event: OrderEvent): void {
    try {
      after(() => NotificationService.sendOrderUpdate(orderId, event));
    } catch {
      // Not inside a request: send right away.
      void NotificationService.sendOrderUpdate(orderId, event);
    }
  }

  static queueOrderConfirmation(orderId: string): void {
    NotificationService.queueOrderUpdate(orderId, "confirmed");
  }

  /** Send a sample confirmation with the saved settings, so the store owner can check their keys. */
  static async sendTest(channel: NotificationChannel, to: string): Promise<SendResult> {
    const settings = await loadSettings();
    const recipient = to.trim();
    if (channel === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) return { ok: false, error: "Enter a valid email address." };
      return sendEmail({ ...SAMPLE_ORDER, email: recipient, phone: "" }, settings, "confirmed", true);
    }
    if (!toInternationalDigits(recipient)) return { ok: false, error: "Enter a valid mobile number." };
    const sample = { ...SAMPLE_ORDER, email: null, phone: recipient };
    return channel === "sms" ? sendSms(sample, settings, "confirmed") : sendWhatsApp(sample, settings, "confirmed");
  }
}
