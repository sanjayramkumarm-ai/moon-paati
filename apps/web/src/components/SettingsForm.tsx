"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getProfile, saveSettings } from "../lib/api";
import type { PlayerSettings } from "../lib/api";
import "../app/auth.css";

const rangeStyle = { padding: 0, border: 0, background: "transparent" } as const;

export default function SettingsForm() {
  const router = useRouter();
  const [settings, setSettings] = useState<PlayerSettings | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getProfile()
      .then((profile) => {
        if (!active) return;
        if (!profile) router.replace("/login");
        else setSettings(profile.settings);
      })
      .catch(() => {
        if (active) setError("Could not load settings. Is the API running?");
      });
    return () => {
      active = false;
    };
  }, [router]);

  function change<K extends keyof PlayerSettings>(key: K, value: PlayerSettings[K]) {
    if (!settings) return;
    setSettings({ ...settings, [key]: value });
    setMessage("");
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    setError("");
    setBusy(true);

    try {
      const saved = await saveSettings(settings);
      setSettings(saved.settings);
      setMessage("Settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (!settings) return error ? <p className="auth-error">{error}</p> : <p className="hub-note">Loading...</p>;

  return (
    <form onSubmit={onSubmit} style={{ maxWidth: 420 }}>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {message && <p role="status" style={{ color: "#86efac", margin: "0 0 16px" }}>{message}</p>}

      <label className="auth-field">
        <span>Music volume: {settings.musicVolume}</span>
        <input
          type="range"
          min={0}
          max={100}
          style={rangeStyle}
          value={settings.musicVolume}
          onChange={(event) => change("musicVolume", Number(event.target.value))}
        />
      </label>

      <label className="auth-field">
        <span>Graphics quality</span>
        <select
          value={settings.graphics}
          onChange={(event) => change("graphics", event.target.value as PlayerSettings["graphics"])}
          style={{
            width: "100%",
            padding: "11px 12px",
            borderRadius: 8,
            border: "1px solid #374151",
            background: "#0b1220",
            color: "#f3f4f6",
            fontSize: 15,
          }}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>

      <label className="auth-field">
        <span>Mouse sensitivity: {settings.mouseSensitivity}</span>
        <input
          type="range"
          min={1}
          max={10}
          style={rangeStyle}
          value={settings.mouseSensitivity}
          onChange={(event) => change("mouseSensitivity", Number(event.target.value))}
        />
      </label>

      <button type="submit" className="auth-submit" disabled={busy}>
        {busy ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}
