"use client";

import { useState } from "react";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopBar } from "./AdminTopBar";
import "./admin.css";

interface AdminIdentity {
  id: string;
  email: string;
  name: string;
  role: string;
}

export function AdminLayoutClient({
  children,
  admin,
}: {
  children: React.ReactNode;
  admin: AdminIdentity;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="admin-wrapper">
      <AdminSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        role={admin.role}
      />

      <div className="admin-main-container">
        <AdminTopBar
          admin={admin}
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        />
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}

