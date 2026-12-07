"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { getCurrentUser, getProfile, logout } from "../lib/api";
import type { PlayerProfile, User } from "../lib/api";

const card: CSSProperties = {
  width: "100%",
  maxWidth: 700,
  padding: 24,
  borderRadius: 16,
  background: "#111b2e",
  border: "1px solid #1f2d45",
  color: "#f3f4f6",
};

const stat: CSSProperties = {
  flex: 1,
  padding: "16px 8px",
  borderRadius: 10,
  background: "#1e2b40",
  textAlign: "center",
};

const menu: CSSProperties = {
  marginTop: 14,
  padding: 8,
  borderRadius: 10,
  background: "#1e2b40",
};

const menuButton: CSSProperties = {
  display: "block",
  width: "100%",
  padding: "12px 14px",
  border: 0,
  borderRadius: 8,
  background: "transparent",
  color: "#f3f4f6",
  font: "inherit",
  fontWeight: 600,
  textAlign: "left",
  cursor: "pointer",
};

export default function ProfileView() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    Promise.all([getCurrentUser(), getProfile()])
      .then(([currentUser, currentProfile]) => {
        if (!active) return;
        if (!currentUser || !currentProfile) {
          router.replace("/login");
          return;
        }
        setUser(currentUser);
        setProfile(currentProfile);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, [router]);

  if (failed) return <p className="hub-note">Could not load your profile. Is the API running?</p>;
  if (!user || !profile) return <p className="hub-note">Loading your profile...</p>;

  async function onLogout() {
    try {
      await logout();
    } finally {
      router.push("/");
    }
  }

  return (
    <div style={card}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          aria-hidden="true"
          style={{
            width: 60,
            height: 60,
            borderRadius: 12,
            background: "#1e2b40",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 26,
            fontWeight: 700,
          }}
        >
          {user.username.charAt(0).toUpperCase()}
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{user.username}</div>
          <div style={{ fontSize: 13, color: "#d4a85f" }}>Level {profile.level} · Moon Explorer</div>
        </div>

        <span
          style={{
            padding: "4px 12px",
            borderRadius: 999,
            background: "#0f3d2a",
            color: "#34d399",
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          Online
        </span>
      </div>

      <hr style={{ border: 0, borderTop: "1px solid #1f2d45", margin: "18px 0" }} />

      <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Player information</h3>
      <ul style={{ margin: "0 0 18px", paddingLeft: 20, lineHeight: 1.9, fontSize: 15 }}>
        <li>Username: {user.username}</li>
        <li>Email: {user.email}</li>
        <li style={{ wordBreak: "break-all" }}>Player ID: {user.id}</li>
      </ul>

      <div style={{ display: "flex", gap: 12 }}>
        <div style={stat}>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{profile.completedMissions.length}</div>
          <div style={{ fontSize: 13, color: "#9ca3af" }}>Missions</div>
        </div>
        <div style={stat}>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{profile.xp}</div>
          <div style={{ fontSize: 13, color: "#9ca3af" }}>XP</div>
        </div>
        <div style={stat}>
          <div style={{ fontSize: 24, fontWeight: 700 }}>0</div>
          <div style={{ fontSize: 13, color: "#9ca3af" }}>Coins</div>
        </div>
      </div>

      <div style={menu}>
        <button type="button" style={menuButton} onClick={() => setNotice("Edit Profile is coming soon.")}>
          Edit Profile
        </button>
        <button type="button" style={menuButton} onClick={() => setNotice("Settings are coming soon.")}>
          Settings
        </button>
        <button type="button" style={menuButton} onClick={onLogout}>
          Logout
        </button>
      </div>

      {notice && (
        <p role="status" style={{ margin: "12px 0 0", fontSize: 14, color: "#9ca3af" }}>
          {notice}
        </p>
      )}
    </div>
  );
}
