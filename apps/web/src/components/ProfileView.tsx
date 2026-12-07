"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCurrentUser, getProfile } from "../lib/api";
import type { PlayerProfile, User } from "../lib/api";
import { RECIPES } from "../content/gameContent";

const XP_PER_LEVEL = 500;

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

  const xpIntoLevel = profile.xp % XP_PER_LEVEL;
  const percent = Math.round((xpIntoLevel / XP_PER_LEVEL) * 100);
  const unlocked = RECIPES.filter((recipe) => profile.unlockedRecipes.includes(recipe.id));

  return (
    <>
      <div className="hub-card" style={{ marginBottom: 18 }}>
        <h3>{user.username}</h3>
        <p>Level {profile.level}</p>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={XP_PER_LEVEL}
          aria-valuenow={xpIntoLevel}
          style={{ height: 10, borderRadius: 6, background: "#1f2937", overflow: "hidden", margin: "10px 0 6px" }}
        >
          <div style={{ width: percent + "%", height: "100%", background: "#e5e7eb" }} />
        </div>
        <p>
          {xpIntoLevel} / {XP_PER_LEVEL} XP to the next level ({profile.xp} XP total)
        </p>
      </div>

      <div className="hub-grid hub-grid-3">
        <div className="hub-card">
          <h3>Completed missions</h3>
          {profile.completedMissions.length === 0 ? (
            <p>None yet. <Link href="/missions" style={{ textDecoration: "underline" }}>Start a mission</Link>.</p>
          ) : (
            profile.completedMissions.map((mission) => (
              <p key={mission.missionId}>
                {mission.missionId} - {"★".repeat(mission.stars)}
                {"☆".repeat(3 - mission.stars)}
              </p>
            ))
          )}
        </div>

        <div className="hub-card">
          <h3>Unlocked recipes</h3>
          {unlocked.length === 0 ? (
            <p>None yet.</p>
          ) : (
            unlocked.map((recipe) => <p key={recipe.id}>{recipe.name}</p>)
          )}
        </div>

        <div className="hub-card">
          <h3>Account</h3>
          <p>{user.email}</p>
        </div>
      </div>
    </>
  );
}
