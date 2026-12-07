"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useProgress } from "@react-three/drei";
import { useEffect, useRef, useState } from "react";
import { setGameState } from "../lib/gameState";
import HudProgress from "./HudProgress";
import PauseLayer from "./PauseLayer";

// Loaded in the browser only. The game code is a large separate download.
const MoonWorld = dynamic(() => import("@/components/MoonPaati/MoonWorld"), { ssr: false });

const MIN_SHOW_MS = 700;
const NO_ASSETS_MS = 4000;
const GIVE_UP_MS = 60000;

export default function GameShell() {
  const holder = useRef<HTMLDivElement>(null);
  const startedAt = useRef(0);
  const { progress, active, total, errors } = useProgress();

  const [canvasFound, setCanvasFound] = useState(false);
  const [noAssets, setNoAssets] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);

  // Game state: loading while this page starts, back to loading when the player leaves.
  useEffect(() => {
    setGameState("loading");
    return () => setGameState("loading");
  }, []);

  useEffect(() => {
    startedAt.current = performance.now();
    const root = holder.current;
    if (!root) return undefined;

    let observer: MutationObserver | null = null;

    if (root.querySelector("canvas")) {
      setCanvasFound(true);
    } else {
      observer = new MutationObserver(() => {
        if (root.querySelector("canvas")) {
          observer?.disconnect();
          setCanvasFound(true);
        }
      });
      observer.observe(root, { childList: true, subtree: true });
    }

    return () => observer?.disconnect();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setTimedOut(true), GIVE_UP_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!canvasFound || total > 0) return undefined;
    const timer = window.setTimeout(() => setNoAssets(true), NO_ASSETS_MS);
    return () => window.clearTimeout(timer);
  }, [canvasFound, total]);

  const assetsDone = total > 0 && !active && progress >= 100;
  const canShow = canvasFound && (assetsDone || noAssets);

  useEffect(() => {
    if (!canShow || ready) return undefined;

    let cancelled = false;
    let timer = 0;

    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const wait = Math.max(0, MIN_SHOW_MS - (performance.now() - startedAt.current));
        timer = window.setTimeout(() => {
          if (!cancelled) setReady(true);
        }, wait);
      })
    );

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [canShow, ready]);

  // Loading is finished: the game is now "playing" and can be paused.
  useEffect(() => {
    if (!ready) return undefined;
    setGameState("playing");
    const timer = window.setTimeout(() => setGone(true), 400);
    return () => window.clearTimeout(timer);
  }, [ready]);

  const failed = !ready && (errors.length > 0 || timedOut);
  const shown = Math.round(progress);
  const percent = ready ? 100 : canvasFound ? Math.max(20, shown) : 10;
  const label = canvasFound
    ? "Loading the astronaut and the lunar world... " + shown + "%"
    : "Loading game files...";

  return (
    <>
      <div ref={holder} style={{ display: "contents" }}>
        <MoonWorld />
      </div>

      <HudProgress />
      <PauseLayer />

      {!gone && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 500,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
            background: "#05080f",
            color: "#f3f4f6",
            opacity: ready ? 0 : 1,
            pointerEvents: ready ? "none" : "auto",
            transition: "opacity 0.35s ease",
            padding: 24,
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 28, letterSpacing: "0.2em", fontWeight: 600 }}>MOON PAATI</div>

          {failed ? (
            <>
              <p style={{ margin: 0, color: "#fca5a5" }}>
                {errors.length > 0 ? "Could not load: " + errors[0] : "The game took too long to start."}
              </p>
              <div style={{ display: "flex", gap: 12 }}>
                <button type="button" className="auth-btn" onClick={() => window.location.reload()}>
                  Reload
                </button>
                <Link href="/dashboard" className="auth-btn">
                  Back to dashboard
                </Link>
              </div>
            </>
          ) : (
            <>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                style={{ width: "min(360px, 80vw)", height: 8, borderRadius: 6, background: "#1f2937", overflow: "hidden" }}
              >
                <div style={{ width: percent + "%", height: "100%", background: "#e5e7eb", transition: "width 0.4s ease" }} />
              </div>
              <p style={{ margin: 0, color: "#9ca3af", fontSize: 14 }}>{label}</p>
              <p style={{ margin: 0, color: "#6b7280", fontSize: 13 }}>
                WASD to move · Shift to sprint · Space to jump · E to interact
              </p>
            </>
          )}
        </div>
      )}
    </>
  );
}
