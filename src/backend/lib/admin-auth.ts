import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { prisma } from "@/backend/db/client";
import {
  ADMIN_SESSION_COOKIE,
  signAdminSession,
  verifyAdminSession,
} from "./admin-session";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
  role: string;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith("scrypt:")) {
    return false;
  }
  const parts = storedHash.split(":");
  if (parts.length !== 3) return false;

  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  try {
    const derived = scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export const getCurrentAdmin = cache(async (): Promise<AuthenticatedAdmin | null> => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    const payload = await verifyAdminSession(token);
    if (!payload) return null;

    const user = await prisma.adminUser.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  } catch {
    return null;
  }
});

export async function requireAdminSession(): Promise<AuthenticatedAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    throw new Error("Unauthorized: Admin authentication required");
  }
  return admin;
}

export async function createAdminSessionCookie(admin: AuthenticatedAdmin): Promise<void> {
  const token = await signAdminSession({
    userId: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
  });

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}


/** Roles allowed to manage the catalog, coupons, settings and other store-wide data. */
export const STORE_MANAGER_ROLES = ["SUPER_ADMIN", "ADMIN"] as const;

/**
 * Require a signed-in admin whose role is one of `roles`. FULFILLMENT users
 * may only work on orders, inventory, returns and customers.
 */
export async function requireAdminRole(
  roles: readonly string[] = STORE_MANAGER_ROLES
): Promise<AuthenticatedAdmin> {
  const admin = await requireAdminSession();
  if (!roles.includes(admin.role)) {
    throw new Error("Forbidden: your admin role cannot perform this action");
  }
  return admin;
}
