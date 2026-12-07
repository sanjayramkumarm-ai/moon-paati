"use client";

import { useEffect, useState } from "react";
import { getProfile } from "../lib/api";
import type { PlayerProfile } from "../lib/api";
import { useGameState } from "../lib/gameState";

const XP_PER_LEVEL = 500;

export default function HudProgress() {
  const state = useGameState();
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Runs when the game starts and again each time play resumes, for example after Mission Complete.
  useEffect(() => {
    if (state !== "playing") return undefined;

    let active = true;
    getProfile()
      .then((current) => {
        if (!active) return;
        setProfile(current);
        setLoaded(true);
      })
      .catch(() => {
        // API unreachable: keep whatever is already shown.
      });

    return () => {
      active = false;
    };
  }, [state]);

  if (state !== "playing" || !loaded) return null;

  const xpIntoLevel = profile ? profile.xp % XP_PER_LEVEL : 0;
  const percent = Math.round((xpIntoLevel / XP_PER_LEVEL) * 100);

  return (
    <div
      aria-label="Player progress"
      style={{
        position: "fixed",
        top: 108,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 300,
        pointerEvents: "none",
        minWidth: 190,
        padding: "8px 14px",
        background: "rgba(17, 24, 39, 0.82)",
        borderLeft: "3px solid #d4a85f",
        color: "#f3f4f6",
        fontSize: 12,
        letterSpacing: "0.08em",
        textAlign: "center",
      }}
    >
      {profile ? (
        <>
          <div style={{ fontWeight: 700 }}>
            LEVEL {profile.level} {"\u00B7"} {profile.xp} XP
          </div>
          <div style={{ height: 5, borderRadius: 3, background: "#1f2937", overflow: "hidden", margin: "6px 0 3px" }}>
            <div style={{ width: percent + "%", height: "100%", background: "#d4a85f" }} />
          </div>
          <div style={{ color: "#9ca3af", fontSize: 11 }}>
            {xpIntoLevel} / {XP_PER_LEVEL} to next level
          </div>
        </>
      ) : (
        <div>Guest {"\u00B7"} log in to save progress</div>
      )}
    </div>
  );
}
