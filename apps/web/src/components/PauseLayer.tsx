"use client";

import Link from "next/link";
import { useEffect } from "react";
import { getGameState, pauseGame, resumeGame, useGameState } from "../lib/gameState";

function isPauseKey(event: KeyboardEvent): boolean {
  return event.key === "Escape" || event.code === "Escape" || event.keyCode === 27;
}

export default function PauseLayer() {
  const state = useGameState();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isPauseKey(event) || event.repeat) return;

      const current = getGameState();
      if (current === "playing") {
        event.preventDefault();
        pauseGame();
      } else if (current === "paused") {
        event.preventDefault();
        resumeGame();
      }
    };

    // Capture phase: runs before any other handler on the page can stop the event.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  // No on-screen button. Esc is the only way to pause.
  if (state !== "paused") return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game paused"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 450,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
        background: "rgba(5, 8, 15, 0.82)",
        color: "#f3f4f6",
      }}
    >
      <h2 style={{ margin: "0 0 8px", fontSize: 30, letterSpacing: "0.15em" }}>PAUSED</h2>
      <button type="button" className="auth-btn" style={{ minWidth: 220 }} onClick={resumeGame}>
        Resume (Esc)
      </button>
      <a href="/settings" target="_blank" rel="noreferrer" className="auth-btn" style={{ minWidth: 220, textAlign: "center" }}>
        Settings (new tab)
      </a>
      <Link href="/dashboard" className="auth-btn" style={{ minWidth: 220, textAlign: "center" }}>
        Back to dashboard
      </Link>
    </div>
  );
}
