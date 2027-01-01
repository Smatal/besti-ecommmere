"use client";

import { useState, useTransition } from "react";
import { adminSendTestNotification, adminUpdateSetting } from "@/backend/actions/admin/settings.actions";
import {
  NOTIFICATION_CHANNEL_TITLES,
  NOTIFICATION_SETTINGS,
  NotificationChannel,
} from "@/shared/data/notification-settings";
import { adminChangePasswordAction } from "@/backend/actions/admin/auth.actions";
import { Settings, Save, Check, KeyRound, Upload, Send } from "lucide-react";

interface SettingItem {
  id: string;
  key: string;
  value: string;
  label: string;
  description: string | null;
  group: string;
  isMultiline: boolean;
  /** API keys only: the tail of the saved key ("" when none). The key itself never reaches the browser. */
  secretHint?: string;
}

/** Settings the storefront does not read yet; hidden so they don't look like they do something. */
const UNUSED_KEYS = new Set(["store_name", "store_tagline"]);
const BOOLEAN_KEYS = new Set([
  "cod_enabled",
  "razorpay_enabled",
  ...NOTIFICATION_SETTINGS.filter((d) => d.kind === "boolean").map((d) => d.key),
]);
/** API keys: typed into a password box and never shown again once saved. */
const SECRET_KEYS = new Set(NOTIFICATION_SETTINGS.filter((d) => d.kind === "secret").map((d) => d.key));
const TEST_CHANNELS: Record<string, { channel: NotificationChannel; placeholder: string; inputType: string }> = {
  email: { channel: "email", placeholder: "Your email address", inputType: "email" },
  sms: { channel: "sms", placeholder: "Your 10-digit mobile number", inputType: "tel" },
  whatsapp: { channel: "whatsapp", placeholder: "Your 10-digit WhatsApp number", inputType: "tel" },
};
const NUMBER_KEYS = new Set(["free_shipping_threshold", "standard_shipping_fee"]);
/** Settings that hold a picture: shown with a preview and an upload button. */
const IMAGE_KEYS = new Set(["hero_image_url"]);
const GROUP_TITLES: Record<string, string> = {
  general: "Store Contact Details",
  shipping: "Delivery Charges",
  payments: "Payment Methods",
  storefront: "Home Page",
  ...NOTIFICATION_CHANNEL_TITLES,
};

export function SettingsClient({ settings: allSettings }: { settings: SettingItem[] }) {
  const settings = allSettings.filter((s) => !UNUSED_KEYS.has(s.key));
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

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [secretHints, setSecretHints] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    settings.forEach((s) => {
      if (s.secretHint) map[s.key] = s.secretHint;
    });
    return map;
  });
  const [testTo, setTestTo] = useState<Record<string, string>>({});
  const [testStatus, setTestStatus] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const [testingChannel, setTestingChannel] = useState<string | null>(null);

  const handleSendTest = async (channel: NotificationChannel) => {
    setTestingChannel(channel);
    setTestStatus((prev) => {
      const next = { ...prev };
      delete next[channel];
      return next;
    });
    try {
      const res = await adminSendTestNotification(channel, testTo[channel] || "");
      setTestStatus((prev) => ({
        ...prev,
        [channel]: res.success
          ? { ok: true, msg: "Test message sent. Check that it arrived." }
          : { ok: false, msg: res.error || "The test message could not be sent." },
      }));
    } catch {
      setTestStatus((prev) => ({ ...prev, [channel]: { ok: false, msg: "The test message could not be sent." } }));
    } finally {
      setTestingChannel(null);
    }
  };

  /** Upload a picture through the catalog's image endpoint, then save its address as the setting. */
  const handleImageUpload = async (key: string, file: File) => {
    setUploadingKey(key);
    try {
      const body = new FormData();
      body.append("image", file);
      const res = await fetch("/api/admin/products/image", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) throw new Error(json.error || "Image upload failed");
      setValues((prev) => ({ ...prev, [key]: json.url }));
      handleSave(key, json.url);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Image upload failed");
    } finally {
      setUploadingKey(null);
    }
  };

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

  const handleSave = (key: string, override?: string) => {
    startTransition(async () => {
      const res = await adminUpdateSetting(key, override ?? (values[key] || ""));
      if (res.success) {
        if (SECRET_KEYS.has(key)) {
          // Keep the key out of the page once it is saved.
          setSecretHints((prev) => ({ ...prev, [key]: ("secretHint" in res && res.secretHint) || "saved" }));
          setValues((prev) => ({ ...prev, [key]: "" }));
        }
        setSavedKeys((prev) => ({ ...prev, [key]: true }));
        setTimeout(() => {
          setSavedKeys((prev) => ({ ...prev, [key]: false }));
        }, 2500);
      } else {
        alert(res.error || "Failed to update setting");
        if (override !== undefined && BOOLEAN_KEYS.has(key)) {
          // Roll the switch back if the save failed.
          setValues((prev) => ({ ...prev, [key]: override === "true" ? "false" : "true" }));
        }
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
                <span>{GROUP_TITLES[groupName] ?? `${groupName} Settings`}</span>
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
                    {BOOLEAN_KEYS.has(s.key) && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={values[s.key] === "true"}
                        aria-label={s.label}
                        className={`admin-switch${values[s.key] === "true" ? " on" : ""}`}
                        disabled={isPending}
                        onClick={() => {
                          const next = values[s.key] === "true" ? "false" : "true";
                          setValues((prev) => ({ ...prev, [s.key]: next }));
                          handleSave(s.key, next);
                        }}
                      >
                        <span className="admin-switch-knob" />
                        <span className="admin-switch-label">
                          {savedKeys[s.key] ? "Saved" : values[s.key] === "true" ? "On" : "Off"}
                        </span>
                      </button>
                    )}
                  </div>

                  {!BOOLEAN_KEYS.has(s.key) && (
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
                        type={SECRET_KEYS.has(s.key) ? "password" : NUMBER_KEYS.has(s.key) ? "number" : "text"}
                        min={NUMBER_KEYS.has(s.key) ? 0 : undefined}
                        autoComplete={SECRET_KEYS.has(s.key) ? "new-password" : undefined}
                        placeholder={
                          SECRET_KEYS.has(s.key)
                            ? secretHints[s.key]
                              ? secretHints[s.key] === "saved"
                                ? "A key is saved. Paste a new one to replace it."
                                : `A key ending in ${secretHints[s.key]} is saved. Paste a new one to replace it.`
                              : "Paste the key here"
                            : undefined
                        }
                        className="admin-input"
                        value={values[s.key] || ""}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [s.key]: e.target.value }))
                        }
                        disabled={isPending}
                      />
                    )}

                    {IMAGE_KEYS.has(s.key) && (
                      <label
                        className="admin-btn admin-btn-outline"
                        style={{ flexShrink: 0, cursor: isPending || uploadingKey ? "not-allowed" : "pointer" }}
                      >
                        <Upload size={14} />
                        <span>{uploadingKey === s.key ? "Uploading..." : "Upload picture"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          disabled={isPending || uploadingKey !== null}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) void handleImageUpload(s.key, file);
                          }}
                        />
                      </label>
                    )}

                    <button
                      type="button"
                      className={`admin-btn ${
                        savedKeys[s.key] ? "admin-btn-primary" : "admin-btn-outline"
                      }`}
                      onClick={() => handleSave(s.key)}
                      disabled={isPending || (SECRET_KEYS.has(s.key) && !(values[s.key] || "").trim())}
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
                  )}

                  {IMAGE_KEYS.has(s.key) && /^(\/|https?:\/\/)\S+$/.test((values[s.key] || "").trim()) && (
                    <img
                      src={values[s.key].trim()}
                      alt="Current home page picture"
                      style={{ maxHeight: "140px", maxWidth: "100%", borderRadius: "8px", alignSelf: "flex-start" }}
                    />
                  )}
                </div>
              ))}

              {TEST_CHANNELS[groupName] && (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                    Save the fields above, then send yourself a sample &ldquo;order confirmed&rdquo; message to check they work.
                  </div>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <input
                      type={TEST_CHANNELS[groupName].inputType}
                      className="admin-input"
                      placeholder={TEST_CHANNELS[groupName].placeholder}
                      aria-label={`Send a test to: ${TEST_CHANNELS[groupName].placeholder}`}
                      value={testTo[groupName] || ""}
                      onChange={(e) => setTestTo((prev) => ({ ...prev, [groupName]: e.target.value }))}
                      disabled={testingChannel !== null}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn-outline"
                      style={{ flexShrink: 0 }}
                      disabled={testingChannel !== null || !(testTo[groupName] || "").trim()}
                      onClick={() => void handleSendTest(TEST_CHANNELS[groupName].channel)}
                    >
                      <Send size={14} />
                      <span>{testingChannel === groupName ? "Sending..." : "Send test"}</span>
                    </button>
                  </div>
                  {testStatus[groupName] && (
                    <div
                      role="status"
                      style={{
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        color: testStatus[groupName].ok ? "#15803d" : "#dc2626",
                      }}
                    >
                      {testStatus[groupName].msg}
                    </div>
                  )}
                </div>
              )}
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

