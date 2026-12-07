"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCurrentUser, getProfile, logout } from "../lib/api";
import type { PlayerProfile, User } from "../lib/api";
import Avatar from "./Avatar";
import "../app/auth.css";

export default function ProfileView() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [failed, setFailed] = useState(false);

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

  const row = { margin: "0 0 8px", fontSize: 16 } as const;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 22 }}>
        <Avatar id={user.avatar} size={72} />
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 30 }}>{user.username}</h2>
          <p style={{ margin: 0, color: "#9ca3af" }}>Level {profile.level} {"\u00B7"} Moon Explorer</p>
        </div>
      </div>

      <p style={row}>Player ID: <strong>{user.playerId}</strong></p>
      <p style={row}>Email: {user.email}</p>
      <p style={row}>Missions completed: {profile.completedMissions.length}</p>
      <p style={row}>XP: {profile.xp}</p>
      <p style={row}>Coins: 0</p>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
        <Link href="/profile/edit" className="auth-btn">Edit Profile</Link>
        <Link href="/settings" className="auth-btn">Settings</Link>
        <button
          type="button"
          className="auth-btn"
          onClick={async () => {
            try {
              await logout();
            } finally {
              router.push("/");
            }
          }}
        >
          Logout
        </button>
      </div>
    </div>
  );
}
