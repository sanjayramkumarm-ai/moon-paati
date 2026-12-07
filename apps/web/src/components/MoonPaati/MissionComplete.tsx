"use client";

import Link from "next/link";
import type { CSSProperties } from "react";

export type SaveState = { status: "saving" | "saved" | "login" | "error"; xp: number | null };

type Props = {
  stars: number;
  ingredients: string[];
  save: SaveState;
  lines?: string[];
  unlockText?: string;
  onClose: () => void;
};

const GOLD = "#c9a66b";

const overlay: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 300,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "rgba(5, 8, 15, 0.82)",
};

const card: CSSProperties = {
  width: "min(520px, 92vw)",
  padding: "28px 32px",
  borderRadius: 14,
  border: "1px solid " + GOLD,
  background: "#0e1520",
  color: "#f4f0e8",
  boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
  textAlign: "center",
};

const primary: CSSProperties = {
  padding: "12px 20px",
  borderRadius: 8,
  border: "1px solid " + GOLD,
  background: GOLD,
  color: "#111925",
  fontWeight: 700,
  fontSize: 13,
  cursor: "pointer",
  textDecoration: "none",
};

const secondary: CSSProperties = {
  ...primary,
  background: "#111925",
  color: "#f0d39b",
};

function saveMessage(save: SaveState, unlockText: string) {
  if (save.status === "saving") return "Saving your progress...";
  if (save.status === "login") return "Log in to save your progress.";
  if (save.status === "error") return "Could not save. Check that the API is running.";
  if (save.xp && save.xp > 0) return "+" + save.xp + " XP saved - " + unlockText;
  return "Saved. You already earned these stars, so no extra XP this time.";
}

export default function MissionComplete({
  stars,
  ingredients,
  save,
  onClose,
  lines,
  unlockText = "Vegetable Curry recipe unlocked",
}: Props) {
  return (
    <div role="dialog" aria-label="Mission complete" style={overlay}>
      <div style={card}>
        <div style={{ fontSize: 40, color: GOLD, letterSpacing: 8 }}>
          {"★".repeat(stars) + "☆".repeat(3 - stars)}
        </div>
        <h2 style={{ margin: "8px 0 18px", fontSize: 30 }}>Mission Complete!</h2>

        <div style={{ textAlign: "left", fontSize: 14, lineHeight: 1.9 }}>
          {(lines ?? []).map((item) => (
            <div key={"line-" + item} style={{ color: "#6ee1ad" }}>
              {"\u2714"} {item}
            </div>
          ))}
          {!lines && ingredients.map((item) => (
            <div key={item} style={{ color: "#6ee1ad" }}>
              ✔ Collected {item}
            </div>
          ))}
          {!lines && <div style={{ color: "#6ee1ad" }}>✔ Cooked Lunar Tomato Curry</div>}
        </div>

        <div
          style={{
            margin: "18px 0",
            padding: "12px",
            borderRadius: 8,
            border: "1px solid #2d3b50",
            fontSize: 14,
          }}
        >
          <div style={{ fontSize: 11, letterSpacing: "0.18em", color: GOLD, marginBottom: 6 }}>REWARDS</div>
          {saveMessage(save, unlockText)}
          {save.status === "login" && (
            <div style={{ marginTop: 8 }}>
              <Link href="/login" style={{ color: "#f0d39b", textDecoration: "underline" }}>
                Go to login
              </Link>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" style={secondary} onClick={onClose}>
            COOK AGAIN
          </button>
          <Link href="/missions" style={primary}>
            NEXT MISSION
          </Link>
          <Link href="/dashboard" style={secondary}>
            BACK TO DASHBOARD
          </Link>
        </div>
      </div>
    </div>
  );
}
