"use client";

import Link from "next/link";
import { useEffect } from "react";
import { getGameState, pauseGame, resumeGame, useGameState } from "../lib/gameState";

export default function PauseLayer() {
  const state = useGameState();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat) return;
      const current = getGameState();
      if (current === "playing") pauseGame();
      else if (current === "paused") resumeGame();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (state === "playing") {
    return (
      <button
        type="button"
        className="auth-btn"
        onClick={pauseGame}
        style={{ position: "fixed", top: 300, right: 45, zIndex: 400 }}
      >
        Pause (Esc)
      </button>
    );
  }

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
        Resume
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

