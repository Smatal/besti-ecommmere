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
    const user = await prisma.adminUser.findUnique({
      where: { email },
    });

    if (!user || !user.isActive) {
      return { success: false, error: "Invalid email or password." };
    }

    if (user.password === "admin_secure_hash_placeholder") {
      return {
        success: false,
        error: "Admin password has not been initialized yet. Configure your admin password first.",
      };
    }

    if (!verifyPassword(password, user.password)) {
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

