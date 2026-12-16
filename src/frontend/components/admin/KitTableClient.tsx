"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Edit2, Gift, Home, Plus, Trash2 } from "lucide-react";
import { AdminKitView, adminDeleteKit } from "@/backend/actions/admin/kit.actions";
import { AdminTableToolbar } from "./AdminTableToolbar";

export function KitTableClient({ kits }: { kits: AdminKitView[] }) {
  const [kitList, setKitList] = useState(kits);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("created");
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    let result = [...kitList];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (k) =>
          k.title.toLowerCase().includes(q) ||
          k.id.toLowerCase().includes(q) ||
          k.itemProducts.some((p) => p.name.toLowerCase().includes(q))
      );
    }
    result.sort((a, b) => {
      switch (sortBy) {
        case "name-asc":
          return a.title.localeCompare(b.title);
        case "name-desc":
          return b.title.localeCompare(a.title);
        case "price-asc":
          return a.price - b.price;
        case "price-desc":
          return b.price - a.price;
        case "home":
          return Number(b.showOnHome) - Number(a.showOnHome) || (a.homeOrder ?? 9999) - (b.homeOrder ?? 9999);
        default:
          return 0;
      }
    });
    return result;
  }, [kitList, search, sortBy]);

  const handleDelete = (kit: AdminKitView) => {
    if (!confirm(`Delete the kit "${kit.title}"? It disappears from the storefront right away.`)) return;
    startTransition(async () => {
      const res = await adminDeleteKit(kit._id);
      if (res.success) {
        setKitList((prev) => prev.filter((k) => k._id !== kit._id));
      } else {
        alert(res.error);
      }
    });
  };

  const onHomeCount = kitList.filter((k) => k.showOnHome).length;

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Routine Kits</h1>
          <p className="admin-page-subtitle">
            Bundle products into kits with one price. Changes go live on the storefront when saved.
            {onHomeCount > 0 && ` ${onHomeCount} kit${onHomeCount > 1 ? "s" : ""} in the home slider.`}
          </p>
        </div>
        <div className="admin-header-actions">
          <Link href="/admin/kits/new" className="admin-btn admin-btn-primary">
            <Plus size={16} />
            <span>Add Kit</span>
          </Link>
        </div>
      </div>

      <AdminTableToolbar
        searchQuery={search}
        onSearchChange={setSearch}
        sortOptions={[
          { value: "created", label: "Oldest first" },
          { value: "name-asc", label: "Name (A-Z)" },
          { value: "name-desc", label: "Name (Z-A)" },
          { value: "price-asc", label: "Price (Low → High)" },
          { value: "price-desc", label: "Price (High → Low)" },
          { value: "home", label: "On home slider first" },
        ]}
        sortBy={sortBy}
        onSortChange={setSortBy}
      />

      <div className="admin-card">
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Kit</th>
                <th>Products</th>
                <th>Price</th>
                <th>MRP</th>
                <th>Savings</th>
                <th>Home slider</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "32px", color: "#64748b" }}>
                    {kitList.length === 0 ? "No kits yet. Add your first routine kit." : "No kits match your search."}
                  </td>
                </tr>
              ) : (
                filtered.map((k) => (
                  <tr key={k._id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div style={{ display: "flex" }}>
                          {k.itemProducts.slice(0, 3).map((p, i) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={p.id}
                              src={p.image}
                              alt={p.name}
                              title={p.name}
                              style={{
                                width: "36px",
                                height: "36px",
                                borderRadius: "50%",
                                objectFit: "cover",
                                border: "2px solid #fff",
                                boxShadow: "0 0 0 1px #e2e8f0",
                                marginLeft: i === 0 ? 0 : "-10px",
                                background: "#f8fafc",
                              }}
                            />
                          ))}
                          {k.itemProducts.length === 0 && (
                            <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                              <Gift size={16} color="#94a3b8" />
                            </div>
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: "#0f172a" }}>
                            {k.title}
                            {k.badge && (
                              <span className="admin-badge admin-badge-info" style={{ marginLeft: "8px" }}>
                                {k.badge}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: "0.72rem", color: "#64748b" }}>
                            ID: {k.id}
                            {k.subtitle ? ` • ${k.subtitle}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ maxWidth: "280px" }}>
                      <div style={{ fontSize: "0.8rem", color: "#334155" }}>
                        {k.itemProducts.length > 0
                          ? k.itemProducts.map((p) => p.name).join(" + ")
                          : k.itemNames || "—"}
                      </div>
                      {k.items.length !== k.itemProducts.length && (
                        <div style={{ fontSize: "0.72rem", color: "#b45309" }}>
                          {k.items.length - k.itemProducts.length} product(s) no longer in the catalog
                        </div>
                      )}
                      {k.freebie && (
                        <div style={{ fontSize: "0.72rem", color: "#0f766e" }}>+ {k.freebie}</div>
                      )}
                    </td>
                    <td style={{ fontWeight: 700 }}>₹{k.price}</td>
                    <td style={{ color: "#94a3b8", textDecoration: "line-through" }}>₹{k.mrp}</td>
                    <td>
                      {k.savings ? <span className="admin-badge admin-badge-success">{k.savings}</span> : <span style={{ color: "#94a3b8" }}>—</span>}
                    </td>
                    <td>
                      {k.showOnHome ? (
                        <span className="admin-badge admin-badge-info" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <Home size={12} />
                          {k.homeOrder != null ? `Position ${k.homeOrder}` : "Shown"}
                        </span>
                      ) : (
                        <span className="admin-badge admin-badge-slate">Not shown</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
                        <Link href={`/admin/kits/${encodeURIComponent(k._id)}/edit`} className="admin-btn admin-btn-outline admin-btn-sm" title="Edit">
                          <Edit2 size={12} />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          title="Delete"
                          onClick={() => handleDelete(k)}
                          disabled={isPending}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
