const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export type User = { id: string; email: string; username: string; role: string; playerId: string; avatar: string };

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

function extractMessage(data: unknown): string | null {
  if (typeof data === "object" && data !== null && "error" in data) {
    const error = (data as { error?: { message?: unknown } }).error;
    if (error && typeof error.message === "string") return error.message;
  }
  return null;
}

async function request<T>(path: string, method: string, body?: unknown): Promise<T> {
  let response: Response;

  try {
    const init: RequestInit = { method, credentials: "include" };
    if (body !== undefined) {
      init.headers = { "Content-Type": "application/json" };
      init.body = JSON.stringify(body);
    }
    response = await fetch(API_BASE + path, init);
  } catch {
    throw new ApiError(0, "Cannot reach the server. Make sure the API is running.");
  }

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(response.status, extractMessage(data) ?? "Something went wrong.");
  }

  return data as T;
}

// Lets the header know that the player logged in or out.
function notifyAuthChanged(user: User | null) {
  window.dispatchEvent(new CustomEvent<User | null>("mp-auth-changed", { detail: user }));
}

export const AUTH_EVENT = "mp-auth-changed";

export async function getCurrentUser(): Promise<User | null> {
  try {
    const data = await request<{ user: User }>("/api/auth/me", "GET");
    return data.user;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

export async function login(email: string, password: string): Promise<User> {
  const data = await request<{ user: User }>("/api/auth/login", "POST", { email, password });
  notifyAuthChanged(data.user);
  return data.user;
}

export async function register(email: string, username: string, password: string): Promise<User> {
  const data = await request<{ user: User }>("/api/auth/register", "POST", { email, username, password });
  notifyAuthChanged(data.user);
  return data.user;
}

export async function logout(): Promise<void> {
  await request<void>("/api/auth/logout", "POST");
  notifyAuthChanged(null);
}

export type PlayerProfile = {
  xp: number;
  level: number;
  completedMissions: { missionId: string; stars: number; completedAt: string }[];
  unlockedRecipes: string[];
  settings: PlayerSettings;
};

// Returns null when the player is not logged in.
export async function getProfile(): Promise<PlayerProfile | null> {
  try {
    const data = await request<{ profile: PlayerProfile }>("/api/player", "GET");
    return data.profile;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function completeMission(missionId: string, stars: number) {
  return request<{ profile: PlayerProfile; xpGained: number }>("/api/player/missions/complete", "POST", {
    missionId,
    stars,
  });
}

export type PlayerSettings = {
  musicVolume: number;
  graphics: "low" | "medium" | "high";
  mouseSensitivity: number;
};

export async function updateUsername(username: string): Promise<User> {
  const data = await request<{ user: User }>("/api/auth/me", "PATCH", { username });
  notifyAuthChanged(data.user);
  return data.user;
}

export async function saveSettings(settings: PlayerSettings): Promise<PlayerProfile> {
  const data = await request<{ profile: PlayerProfile }>("/api/player/settings", "PUT", settings);
  return data.profile;
}

export async function updateAccount(changes: { username: string; avatar: string }): Promise<User> {
  const data = await request<{ user: User }>("/api/auth/me", "PATCH", changes);
  notifyAuthChanged(data.user);
  return data.user;
}
