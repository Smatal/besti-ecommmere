"use client";

import { useState, useTransition } from "react";
import { adminUpdateSetting } from "@/backend/actions/admin/settings.actions";
import { adminChangePasswordAction } from "@/backend/actions/admin/auth.actions";
import { Settings, Save, Check, KeyRound } from "lucide-react";

interface SettingItem {
  id: string;
  key: string;
  value: string;
  label: string;
  description: string | null;
  group: string;
  isMultiline: boolean;
}

export function SettingsClient({ settings }: { settings: SettingItem[] }) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    settings.forEach((s) => {
      map[s.key] = s.value;
    });
    return map;
  });

  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [isPending, startTransition] = useTransition();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    startTransition(async () => {
      const res = await adminChangePasswordAction({ currentPassword, newPassword });
      if (res.success) {
        setPasswordStatus({ ok: true, msg: "Admin password updated successfully." });
        setCurrentPassword("");
        setNewPassword("");
      } else {
        setPasswordStatus({ ok: false, msg: res.error || "Failed to update password." });
      }
    });
  };

  const handleSave = (key: string) => {
    startTransition(async () => {
      const res = await adminUpdateSetting(key, values[key] || "");
      if (res.success) {
        setSavedKeys((prev) => ({ ...prev, [key]: true }));
        setTimeout(() => {
          setSavedKeys((prev) => ({ ...prev, [key]: false }));
        }, 2500);
      } else {
        alert(res.error || "Failed to update setting");
      }
    });
  };

  // Group settings
  const grouped = settings.reduce((acc, s) => {
    const g = s.group || "general";
    if (!acc[g]) acc[g] = [];
    acc[g].push(s);
    return acc;
  }, {} as Record<string, SettingItem[]>);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Store Configuration & Policies</h1>
          <p className="admin-page-subtitle">
            Manage global operational parameters, shipping thresholds, and customer contact endpoints.
          </p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {Object.entries(grouped).map(([groupName, groupSettings]) => (
          <div key={groupName} className="admin-card">
            <div className="admin-card-header">
              <div
                className="admin-card-title"
                style={{ textTransform: "capitalize", display: "flex", alignItems: "center", gap: "8px" }}
              >
                <Settings size={18} color="#0f766e" />
                <span>{groupName} Configuration</span>
              </div>
            </div>

            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
              {groupSettings.map((s) => (
                <div
                  key={s.key}
                  style={{
                    padding: "16px",
                    borderRadius: "8px",
                    border: "1px solid #f1f5f9",
                    backgroundColor: "#f8fafc",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#0f172a" }}>
                        {s.label}
                      </div>
                      {s.description && (
                        <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{s.description}</div>
                      )}
                    </div>
                    <div style={{ fontFamily: "monospace", fontSize: "0.72rem", color: "#94a3b8" }}>
                      {s.key}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    {s.isMultiline ? (
                      <textarea
                        className="admin-input"
                        style={{ height: "70px", padding: "8px 12px", resize: "vertical" }}
                        value={values[s.key] || ""}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [s.key]: e.target.value }))
                        }
                        disabled={isPending}
                      />
                    ) : (
                      <input
                        type="text"
                        className="admin-input"
                        value={values[s.key] || ""}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [s.key]: e.target.value }))
                        }
                        disabled={isPending}
                      />
                    )}

                    <button
                      type="button"
                      className={`admin-btn ${
                        savedKeys[s.key] ? "admin-btn-primary" : "admin-btn-outline"
                      }`}
                      onClick={() => handleSave(s.key)}
                      disabled={isPending}
                      style={{ flexShrink: 0 }}
                    >
                      {savedKeys[s.key] ? (
                        <>
                          <Check size={14} />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Save size={14} />
                          <span>Save</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Account Security / Password Rotation */}
        <div className="admin-card">
          <div className="admin-card-header">
            <div
              className="admin-card-title"
              style={{ display: "flex", alignItems: "center", gap: "8px" }}
            >
              <KeyRound size={18} color="#0f766e" />
              <span>Admin Security &amp; Password</span>
            </div>
          </div>

          <form
            onSubmit={handlePasswordChange}
            style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px", maxWidth: "480px" }}
          >
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, marginBottom: "6px" }}>
                Current Password
              </label>
              <input
                type="password"
                className="admin-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                disabled={isPending}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, marginBottom: "6px" }}>
                New Password (min 8 characters)
              </label>
              <input
                type="password"
                className="admin-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
                disabled={isPending}
              />
            </div>

            {passwordStatus && (
              <div
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  color: passwordStatus.ok ? "#15803d" : "#dc2626",
                }}
              >
                {passwordStatus.msg}
              </div>
            )}

            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              disabled={isPending}
              style={{ alignSelf: "flex-start" }}
            >
              <KeyRound size={14} />
              <span>Update Admin Password</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

