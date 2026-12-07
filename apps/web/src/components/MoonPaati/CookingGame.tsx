"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

type Props = {
  ingredients: string[];
  onFinish: (stars: number | null) => void;
  dish?: string;
  stages?: Stage[];
  starScores?: [number, number, number];
};

export type Stage = {
  title: string;
  text: string;
  center: number;
  width: number;
  speed: number;
};

const STAGES: Stage[] = [
  {
    title: "Temper the spices",
    text: "Hot oil, crackling leaves. Stir when the marker is in the green zone.",
    center: 0.3,
    width: 0.26,
    speed: 0.7,
  },
  {
    title: "Saute the onion, carrot and tomato",
    text: "The tomatoes are softening. Keep the rhythm.",
    center: 0.68,
    width: 0.2,
    speed: 0.9,
  },
  {
    title: "Simmer to perfection",
    text: "Almost there. Stir at exactly the right moment.",
    center: 0.5,
    width: 0.15,
    speed: 1.15,
  },
];

const FALLBACK_STAGE: Stage = { title: "Cook", text: "", center: 0.5, width: 0.3, speed: 0.8 };

function getStage(list: Stage[], index: number): Stage {
  return list[Math.min(index, list.length - 1)] ?? FALLBACK_STAGE;
}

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
  width: "min(560px, 92vw)",
  padding: "28px 32px",
  borderRadius: 14,
  border: "1px solid " + GOLD,
  background: "#0e1520",
  color: "#f4f0e8",
  boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
};

const eyebrow: CSSProperties = {
  fontSize: 11,
  letterSpacing: "0.22em",
  color: GOLD,
  marginBottom: 8,
};

const bar: CSSProperties = {
  position: "relative",
  height: 34,
  margin: "22px 0 12px",
  borderRadius: 6,
  background: "#1b2636",
  border: "1px solid #2d3b50",
};

const button: CSSProperties = {
  padding: "14px 22px",
  border: "1px solid " + GOLD,
  borderRadius: 8,
  background: GOLD,
  color: "#111925",
  fontWeight: 700,
  cursor: "pointer",
};

const ghostButton: CSSProperties = {
  ...button,
  background: "#111925",
  color: "#f0d39b",
};

const DEFAULT_CUTOFFS: [number, number, number] = [60, 140, 240];

export default function CookingGame({ ingredients, onFinish, dish, stages, starScores }: Props) {
  const list = useRef(stages ?? STAGES).current;
  const cutoffs = useRef<[number, number, number]>(starScores ?? DEFAULT_CUTOFFS).current;
  const [stage, setStage] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [cursor, setCursor] = useState(0);
  const [flash, setFlash] = useState("");

  const stageRef = useRef(0);
  const cursorRef = useRef(0);
  const doneRef = useRef(false);
  const startRef = useRef(0);

  useEffect(() => {
    startRef.current = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      if (!doneRef.current) {
        const current = getStage(list, stageRef.current);
        const t = ((now - startRef.current) / 1000) * current.speed;
        const position = Math.abs((t % 2) - 1);
        cursorRef.current = position;
        setCursor(position);
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const stir = useCallback(() => {
    if (doneRef.current) return;

    const current = getStage(list, stageRef.current);
    const distance = Math.abs(cursorRef.current - current.center);

    let points = 0;
    let label = "Missed!";
    if (distance <= current.width / 4) {
      points = 100;
      label = "Perfect!";
    } else if (distance <= current.width / 2) {
      points = 60;
      label = "Good!";
    }

    setFlash(label);
    setScores((previous) => [...previous, points]);

    if (stageRef.current >= list.length - 1) {
      doneRef.current = true;
    } else {
      stageRef.current += 1;
      setStage(stageRef.current);
      startRef.current = performance.now();
    }
  }, []);

  // Block game keys while cooking so the astronaut does not move or jump.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      event.stopImmediatePropagation();

      if (event.key === "Escape") {
        onFinish(null);
        return;
      }

      if ((event.key === " " || event.key === "Enter") && !event.repeat) {
        event.preventDefault();
        stir();
      }
    };

    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [stir, onFinish]);

  const restart = () => {
    stageRef.current = 0;
    doneRef.current = false;
    startRef.current = performance.now();
    setStage(0);
    setScores([]);
    setFlash("");
  };

  const finished = scores.length === list.length;
  const total = scores.reduce((sum, value) => sum + value, 0);
  const stars = total >= cutoffs[2] ? 3 : total >= cutoffs[1] ? 2 : total >= cutoffs[0] ? 1 : 0;
  const current = getStage(list, stage);
  const ingredientText =
    ingredients.length > 0
      ? ingredients.join(" · ")
      : "Curry leaves · Tomatoes · Green chillies";

  return (
    <div role="dialog" aria-label="Cooking" style={overlay}>
      <div style={card}>
        <div style={eyebrow}>{dish ?? "PAATI'S KITCHEN · LUNAR TOMATO CURRY"}</div>

        {!finished ? (
          <>
            <h2 style={{ margin: "0 0 6px", fontSize: 26 }}>{current.title}</h2>
            <p style={{ margin: 0, color: "#b9c2cf", fontSize: 14 }}>{current.text}</p>

            <div style={bar}>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: (current.center - current.width / 2) * 100 + "%",
                  width: current.width * 100 + "%",
                  background: "rgba(110, 225, 173, 0.45)",
                  border: "1px solid #6ee1ad",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: -6,
                  bottom: -6,
                  width: 6,
                  left: "calc(" + cursor * 100 + "% - 3px)",
                  background: GOLD,
                  borderRadius: 3,
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: 18,
              }}
            >
              <span style={{ fontSize: 13, color: "#8f9bb0" }}>
                Stage {stage + 1} of {list.length} · {flash}
              </span>
              <button
                type="button"
                tabIndex={-1}
                style={button}
                onPointerDown={(event) => {
                  event.preventDefault();
                  stir();
                }}
              >
                STIR (SPACE)
              </button>
            </div>

            <p style={{ margin: "16px 0 0", fontSize: 12, color: "#6f7b8f" }}>
              Ingredients: {ingredientText} · Esc to leave
            </p>
          </>
        ) : (
          <>
            <h2 style={{ margin: "0 0 8px", fontSize: 26 }}>
              {stars === 3
                ? "Perfect! Tastes like home."
                : stars >= 1
                  ? "Not bad, my dear."
                  : "Burnt! Try again."}
            </h2>
            <div style={{ fontSize: 34, color: GOLD, letterSpacing: 6 }}>
              {"★".repeat(stars) + "☆".repeat(3 - stars)}
            </div>
            <p style={{ color: "#b9c2cf" }}>Score: {total} / {list.length * 100}</p>
            <div style={{ display: "flex", gap: 12, marginTop: 18 }}>
              <button type="button" style={button} onClick={restart}>
                COOK AGAIN
              </button>
              <button type="button" style={ghostButton} onClick={() => onFinish(stars)}>
                BACK TO THE MOON
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
