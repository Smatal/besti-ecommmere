"use server";

import { prisma } from "@/backend/db/client";
import { requireAdminRole } from "@/backend/lib/admin-auth";
import { revalidatePath } from "next/cache";
import { NotificationService } from "@/backend/services/notification.service";
import {
  NOTIFICATION_SETTINGS,
  NOTIFICATION_SETTING_BY_KEY,
  NotificationChannel,
} from "@/shared/data/notification-settings";

export interface AdminSettingItem {
  id: string;
  key: string;
  value: string;
  label: string;
  description: string | null;
  group: string;
  isMultiline: boolean;
  /** For an API key: the last characters of the saved key, or "" when none is saved. The key itself is never returned. */
  secretHint?: string;
}

function secretHintOf(value: string): string {
  return value.length > 8 ? value.slice(-4) : value ? "saved" : "";
}

export async function adminGetSettings(): Promise<AdminSettingItem[]> {
  await requireAdminRole();
  try {
    const rows = await prisma.storeSetting.findMany({
      orderBy: [{ group: "asc" }, { key: "asc" }],
    });
    const byKey = new Map(rows.map((r) => [r.key, r]));

    const general: AdminSettingItem[] = rows
      .filter((r) => !NOTIFICATION_SETTING_BY_KEY.has(r.key))
      .map((r) => ({
        id: r.id,
        key: r.key,
        value: r.value,
        label: r.label,
        description: r.description,
        group: r.group,
        isMultiline: r.isMultiline,
      }));

    // Message settings always show, in their defined order, saved or not.
    const messaging: AdminSettingItem[] = NOTIFICATION_SETTINGS.map((def) => {
      const saved = byKey.get(def.key)?.value ?? def.defaultValue;
      const isSecret = def.kind === "secret";
      return {
        id: def.key,
        key: def.key,
        value: isSecret ? "" : saved,
        label: def.label,
        description: def.description,
        group: def.channel,
        isMultiline: false,
        ...(isSecret ? { secretHint: secretHintOf(saved) } : {}),
      };
    });

    return [...general, ...messaging];
  } catch (error) {
    console.error("[adminGetSettings] Error:", error);
    return [];
  }
}

export async function adminUpdateSetting(key: string, value: string) {
  const admin = await requireAdminRole();
  try {
    const def = NOTIFICATION_SETTING_BY_KEY.get(key);
    const isSecret = def?.kind === "secret";
    if (def) value = value.trim();
    if (isSecret && !value) {
      return { success: false, error: "Paste the key before saving." };
    }

    const updated = def
      ? await prisma.storeSetting.upsert({
          where: { key },
          update: { value, updatedBy: admin.id },
          create: {
            key,
            value,
            label: def.label,
            description: def.description,
            group: def.channel,
            updatedBy: admin.id,
          },
        })
      : await prisma.storeSetting.update({
          where: { key },
          data: { value, updatedAt: new Date() },
        });

    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "STORE_SETTING_UPDATED",
        entityType: "Setting",
        entityId: key,
        summary: `Store setting "${key}" updated`,
        // API keys are never copied into the audit log.
        details: { key, value: isSecret ? "(hidden)" : value },
      },
    });

    revalidatePath("/admin/settings");
    revalidatePath("/");
    if (isSecret) {
      return { success: true, secretHint: secretHintOf(value) };
    }
    return { success: true, setting: updated };
  } catch (error: any) {
    console.error("[adminUpdateSetting] Error:", error);
    return { success: false, error: error.message || "Failed to update setting" };
  }
}

/** Send a sample order confirmation with the saved keys, so the store owner can check them. */
export async function adminSendTestNotification(channel: NotificationChannel, to: string) {
  const admin = await requireAdminRole();
  if (!["email", "sms", "whatsapp"].includes(channel)) {
    return { success: false, error: "Unknown channel." };
  }
  try {
    const result = await NotificationService.sendTest(channel, to || "");
    await prisma.auditLog.create({
      data: {
        adminUserId: admin.id,
        action: "TEST_NOTIFICATION_SENT",
        entityType: "Setting",
        entityId: channel,
        summary: `Test ${channel} message ${result.ok ? "sent" : `failed (${result.error})`}`.slice(0, 1000),
      },
    });
    return result.ok ? { success: true } : { success: false, error: result.error };
  } catch (error) {
    console.error("[adminSendTestNotification] Error:", error);
    return { success: false, error: "Could not send the test message." };
  }
}
