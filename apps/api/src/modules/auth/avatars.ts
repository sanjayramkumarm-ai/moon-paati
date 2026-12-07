// The avatars a player can pick. The website shows the picture for each id.
export const AVATAR_IDS = ["astronaut", "rocket", "moon", "star", "earth", "robot"] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];
