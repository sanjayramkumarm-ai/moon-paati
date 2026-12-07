import { useSyncExternalStore } from "react";

export type GameState = "loading" | "playing" | "paused" | "cooking" | "complete";

let state: GameState = "loading";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getGameState(): GameState {
  return state;
}

export function setGameState(next: GameState) {
  if (next === state) return;
  state = next;
  listeners.forEach((listener) => listener());
}

// Only a running game can be paused, and only a paused game can be resumed.
export function pauseGame() {
  if (state === "playing") setGameState("paused");
}

export function resumeGame() {
  if (state === "paused") setGameState("playing");
}

export function useGameState(): GameState {
  return useSyncExternalStore(subscribe, getGameState, () => "loading" as GameState);
}
