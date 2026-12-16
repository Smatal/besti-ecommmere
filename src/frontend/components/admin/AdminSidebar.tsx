"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Upload,
  Layers,
  FolderTree,
  Gift,
  ShoppingCart,
  RotateCcw,
  Users,
  Star,
  Tag,
  Settings,
  ScrollText,
  BarChart3,
  ExternalLink,
  X,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  external?: boolean;
  /** Only SUPER_ADMIN and ADMIN can use this page. */
  managerOnly?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: <LayoutDashboard size={18} /> },
      { label: "Live Storefront", href: "/", icon: <ExternalLink size={18} />, external: true },
    ],
  },
  {
    title: "Catalog & Stock",
    items: [
      { label: "Products", href: "/admin/products", icon: <Package size={18} /> },
      { label: "Excel Bulk Import", href: "/admin/products/import", icon: <Upload size={18} /> , managerOnly: true },
      { label: "Inventory Levels", href: "/admin/inventory", icon: <Layers size={18} /> },
      { label: "Categories", href: "/admin/categories", icon: <FolderTree size={18} /> , managerOnly: true },
      { label: "Routine Kits", href: "/admin/kits", icon: <Gift size={18} />, managerOnly: true },
    ],
  },
  {
    title: "Sales & Orders",
    items: [
      { label: "All Orders", href: "/admin/orders", icon: <ShoppingCart size={18} /> },
      { label: "Returns & Refunds", href: "/admin/returns", icon: <RotateCcw size={18} /> },
    ],
  },
  {
    title: "Customers & Care",
    items: [
      { label: "Customer Directory", href: "/admin/customers", icon: <Users size={18} /> },
      { label: "Reviews Moderation", href: "/admin/reviews", icon: <Star size={18} /> , managerOnly: true },
    ],
  },
  {
    title: "Growth & Studio",
    items: [
      { label: "Offers & Coupons", href: "/admin/marketing", icon: <Tag size={18} /> , managerOnly: true },
    ],
  },
  {
    title: "System & Config",
    items: [
      { label: "Reports & Analytics", href: "/admin/reports", icon: <BarChart3 size={18} /> },
      { label: "Store Settings", href: "/admin/settings", icon: <Settings size={18} /> , managerOnly: true },
      { label: "Audit Logs", href: "/admin/audit-logs", icon: <ScrollText size={18} /> , managerOnly: true },
    ],
  },
];

export function AdminSidebar({
  isOpen,
  onClose,
  role,
}: {
  isOpen?: boolean;
  onClose?: () => void;
  role?: string;
}) {
  const isManager = role === "SUPER_ADMIN" || role === "ADMIN";
  const navGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => isManager || !item.managerOnly),
  })).filter((group) => group.items.length > 0);
  const pathname = usePathname();
  // Highlight only the closest match, so /admin/products/import lights up
  // "Excel Bulk Import" and not "Products" as well.
  const activeHref = navGroups
    .flatMap((g) => g.items)
    .filter((i) => !i.external && (pathname === i.href || pathname.startsWith(i.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <aside className={`admin-sidebar ${isOpen ? "open" : ""}`}>
      <div className="admin-sidebar-header">
        <div className="admin-logo-badge">B</div>
        <div>
          <div className="admin-brand-title">Bestie Cares</div>
          <div className="admin-brand-subtitle">Clinical Admin</div>
        </div>
        <button type="button" className="admin-sidebar-close" onClick={onClose} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      <nav className="admin-nav">
        {navGroups.map((group) => (
          <div key={group.title}>
            <div className="admin-nav-group-title">{group.title}</div>
            {group.items.map((item) => {
              const isActive = !item.external && item.href === activeHref;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  onClick={onClose}
                  className={`admin-nav-item ${isActive ? "active" : ""}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="admin-sidebar-footer">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              background: "#0f766e",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "0.75rem",
              fontWeight: 700,
            }}
          >
            BC
          </div>
          <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
            <div style={{ fontWeight: 600, color: "#f8fafc" }}>Admin Panel</div>
            <div>v2.0</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

