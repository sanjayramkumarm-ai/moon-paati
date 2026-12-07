export type AvatarOption = { id: string; label: string; emoji: string; color: string };

const astronaut: AvatarOption = { id: "astronaut", label: "Astronaut", emoji: "\u{1F9D1}\u200D\u{1F680}", color: "#1e3a5f" };

// Must match AVATAR_IDS in the API.
export const AVATARS: AvatarOption[] = [
  astronaut,
  { id: "rocket", label: "Rocket", emoji: "\u{1F680}", color: "#7f1d1d" },
  { id: "moon", label: "Moon", emoji: "\u{1F319}", color: "#334155" },
  { id: "star", label: "Star", emoji: "\u{2B50}", color: "#374151" },
  { id: "earth", label: "Earth", emoji: "\u{1F30D}", color: "#14532d" },
  { id: "robot", label: "Robot", emoji: "\u{1F916}", color: "#134e4a" },
];

export function findAvatar(id: string): AvatarOption {
  return AVATARS.find((avatar) => avatar.id === id) ?? astronaut;
}
