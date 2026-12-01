"use client";

import Link from "next/link";
import { Search, ExternalLink, Menu, ShieldCheck, LogOut } from "lucide-react";
import { adminLogoutAction } from "@/backend/actions/admin/auth.actions";

interface AdminIdentity {
  id: string;
  email: string;
  name: string;
  role: string;
}

export function AdminTopBar({
  onToggleMobileMenu,
  admin,
}: {
  onToggleMobileMenu?: () => void;
  admin: AdminIdentity;
}) {
  return (
    <header className="admin-topbar">
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="admin-btn admin-btn-outline admin-btn-sm"
          style={{ display: "inline-flex" }}
          aria-label="Toggle Navigation"
        >
          <Menu size={18} />
        </button>

        <div className="admin-search-wrapper" style={{ display: "none" }}>
          <Search size={16} className="admin-search-icon" />
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search orders, customers, or SKUs..."
          />
        </div>
      </div>

      <div className="admin-topbar-actions">
        <Link href="/" target="_blank" className="admin-topbar-link">
          <span>View Live Store</span>
          <ExternalLink size={14} />
        </Link>

        <div className="admin-user-pill">
          <div className="admin-avatar">
            <ShieldCheck size={18} />
          </div>
          <div style={{ fontSize: "0.82rem", lineHeight: 1.2 }}>
            <div style={{ fontWeight: 700, color: "#0f172a" }}>{admin.name}</div>
            <div style={{ color: "#0f766e", fontSize: "0.72rem", fontWeight: 600 }}>
              {admin.role}
            </div>
          </div>
        </div>

        <form action={adminLogoutAction}>
          <button
            type="submit"
            className="admin-btn admin-btn-outline admin-btn-sm"
            title="Sign Out"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </form>
      </div>
    </header>
  );
}

