"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/backend/db/client";
import {
  clearAdminSessionCookie,
  createAdminSessionCookie,
  hashPassword,
  requireAdminSession,
  verifyPassword,
} from "@/backend/lib/admin-auth";

const MAX_FAILED_LOGINS = 5;
const LOGIN_LOCK_WINDOW_MS = 15 * 60 * 1000;

async function recordFailedLogin(email: string, adminUserId: string | null, reason: string) {
  await prisma.auditLog
    .create({
      data: {
        action: "ADMIN_LOGIN_FAILED",
        entityType: "AdminUser",
        entityId: email,
        adminUserId,
        summary: `Failed admin sign-in for ${email} (${reason})`,
      },
    })
    .catch((e) => console.error("[adminLoginAction] Could not record failed login:", e));
}

export async function adminLoginAction(input: {
  email: string;
  password: string;
  nextPath?: string;
}): Promise<{ success: boolean; error?: string; redirectTo?: string }> {
  const email = (input.email || "").trim().toLowerCase();
  const password = input.password || "";

  if (!email || !password) {
    return { success: false, error: "Email and password are required." };
  }

  try {
    const recentFailures = await prisma.auditLog.count({
      where: {
        action: "ADMIN_LOGIN_FAILED",
        entityId: email,
        createdAt: { gte: new Date(Date.now() - LOGIN_LOCK_WINDOW_MS) },
      },
    });
    if (recentFailures >= MAX_FAILED_LOGINS) {
      return {
        success: false,
        error: "Too many failed sign-in attempts. Please wait 15 minutes and try again.",
      };
    }

    const user = await prisma.adminUser.findUnique({
      where: { email },
    });

    if (!user || !user.isActive) {
      await recordFailedLogin(email, null, user ? "inactive account" : "unknown email");
      return { success: false, error: "Invalid email or password." };
    }

    if (user.password === "admin_secure_hash_placeholder") {
      return {
        success: false,
        error: "Admin password has not been initialized yet. Configure your admin password first.",
      };
    }

    if (!verifyPassword(password, user.password)) {
      await recordFailedLogin(email, user.id, "wrong password");
      return { success: false, error: "Invalid email or password." };
    }

    await prisma.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        action: "ADMIN_LOGIN",
        entityType: "AdminUser",
        entityId: user.id,
        adminUserId: user.id,
        summary: `Admin ${user.email} signed in`,
      },
    });

    await createAdminSessionCookie({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const safeNext =
      input.nextPath && input.nextPath.startsWith("/admin") && input.nextPath !== "/admin/login"
        ? input.nextPath
        : "/admin/dashboard";

    return { success: true, redirectTo: safeNext };
  } catch (error) {
    console.error("[adminLoginAction] Error:", error);
    return {
      success: false,
      error:
        error instanceof Error && error.message.includes("ADMIN_SESSION_SECRET")
          ? "Server misconfiguration: ADMIN_SESSION_SECRET is missing."
          : "Authentication failed. Please try again.",
    };
  }
}

export async function adminLogoutAction() {
  await clearAdminSessionCookie();
  redirect("/admin/login");
}

export async function adminChangePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireAdminSession();
    const { currentPassword, newPassword } = input;

    if (!newPassword || newPassword.length < 8) {
      return { success: false, error: "New password must be at least 8 characters." };
    }

    const user = await prisma.adminUser.findUnique({ where: { id: admin.id } });
    if (!user || !verifyPassword(currentPassword, user.password)) {
      return { success: false, error: "Current password is incorrect." };
    }

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { password: hashPassword(newPassword) },
    });

    await prisma.auditLog.create({
      data: {
        action: "ADMIN_PASSWORD_CHANGED",
        entityType: "AdminUser",
        entityId: admin.id,
        adminUserId: admin.id,
        summary: `Admin ${admin.email} rotated account password`,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("[adminChangePasswordAction] Error:", error);
    return { success: false, error: "Failed to update password." };
  }
}

