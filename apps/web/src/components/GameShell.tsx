"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// Loaded in the browser only. The game code is a large separate download.
const MoonWorld = dynamic(() => import("@/components/MoonPaati/MoonWorld"), { ssr: false });

type Stage = "files" | "scene" | "ready" | "failed";

const LABEL: Record<Stage, string> = {
  files: "Loading game files...",
  scene: "Preparing the lunar world...",
  ready: "Ready",
  failed: "The game could not start.",
};

const PERCENT: Record<Stage, number> = { files: 30, scene: 80, ready: 100, failed: 100 };

const MIN_SHOW_MS = 700;
const GIVE_UP_MS = 20000;

export default function GameShell() {
  const holder = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("files");
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const root = holder.current;
    if (!root) return;

    let cancelled = false;
    const timers: number[] = [];
    const startedAt = performance.now();

    const onCanvas = () => {
      if (cancelled) return;
      setStage((current) => (current === "files" ? "scene" : current));

      // Two frames later the first picture of the Moon has been drawn.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const wait = Math.max(0, MIN_SHOW_MS - (performance.now() - startedAt));
          timers.push(
            window.setTimeout(() => {
              if (!cancelled) setStage("ready");
            }, wait)
          );
        })
      );
    };

    let observer: MutationObserver | null = null;

    if (root.querySelector("canvas")) {
      onCanvas();
    } else {
      observer = new MutationObserver(() => {
        if (root.querySelector("canvas")) {
          observer?.disconnect();
          onCanvas();
        }
      });
      observer.observe(root, { childList: true, subtree: true });
    }

    timers.push(
      window.setTimeout(() => {
        if (!cancelled) setStage((current) => (current === "ready" ? current : "failed"));
      }, GIVE_UP_MS)
    );

    return () => {
      cancelled = true;
      observer?.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  useEffect(() => {
    if (stage !== "ready") return;
    const timer = window.setTimeout(() => setGone(true), 400);
    return () => window.clearTimeout(timer);
  }, [stage]);

  return (
    <>
      <div ref={holder} style={{ display: "contents" }}>
        <MoonWorld />
      </div>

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
            opacity: stage === "ready" ? 0 : 1,
            pointerEvents: stage === "ready" ? "none" : "auto",
            transition: "opacity 0.35s ease",
            padding: 24,
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 28, letterSpacing: "0.2em", fontWeight: 600 }}>MOON PAATI</div>

          {stage === "failed" ? (
            <>
              <p style={{ margin: 0, color: "#fca5a5" }}>{LABEL.failed} Your browser may not support WebGL.</p>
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
                aria-valuenow={PERCENT[stage]}
                style={{ width: "min(360px, 80vw)", height: 8, borderRadius: 6, background: "#1f2937", overflow: "hidden" }}
              >
                <div
                  style={{
                    width: PERCENT[stage] + "%",
                    height: "100%",
                    background: "#e5e7eb",
                    transition: "width 0.5s ease",
                  }}
                />
              </div>
              <p style={{ margin: 0, color: "#9ca3af", fontSize: 14 }}>{LABEL[stage]}</p>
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
