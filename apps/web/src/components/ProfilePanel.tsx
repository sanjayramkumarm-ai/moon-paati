"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getProfile } from "../lib/api";
import type { PlayerProfile } from "../lib/api";

export default function ProfilePanel() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "login" | "error">("loading");

  useEffect(() => {
    getProfile()
      .then((result) => {
        if (result) {
          setProfile(result);
          setState("ready");
        } else {
          setState("login");
        }
      })
      .catch(() => setState("error"));
  }, []);

  if (state === "loading") return <p className="hub-note">Loading your profile...</p>;
  if (state === "error") return <p className="hub-note">Could not load your profile. Is the API running?</p>;
  if (state === "login" || !profile) {
    return (
      <p className="hub-note">
        <Link href="/login" style={{ textDecoration: "underline" }}>Log in</Link> to save your progress.
      </p>
    );
  }

  return (
    <div className="hub-card" style={{ marginBottom: 18 }}>
      <h3>Your progress</h3>
      <p>
        Level {profile.level} - {profile.xp} XP - {profile.completedMissions.length} mission(s) completed -{" "}
        {profile.unlockedRecipes.length} recipe(s) unlocked
      </p>
    </div>
  );
}
