"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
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
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const pathname = usePathname();

  // Close the phone drawer after navigating.
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Escape closes the drawer; lock page scroll while it is open.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileMenuOpen(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  const toggleMenu = () => {
    if (window.matchMedia("(max-width: 1024px)").matches) {
      setMobileMenuOpen((v) => !v);
    } else {
      setDesktopCollapsed((v) => !v);
    }
  };

  return (
    <div className={`admin-wrapper${desktopCollapsed ? " sidebar-collapsed" : ""}`}>
      <AdminSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        role={admin.role}
      />
      <div
        className={`admin-sidebar-backdrop${mobileMenuOpen ? " visible" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden
      />

      <div className="admin-main-container">
        <AdminTopBar
          admin={admin}
          onToggleMobileMenu={toggleMenu}
        />
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}

