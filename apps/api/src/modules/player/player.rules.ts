// Server-side game rules. The client never decides how much XP a mission gives.
export type MissionRule = { id: string; baseXp: number; starXp: number; unlocksRecipe: string | null };

export const MISSION_RULES: Record<string, MissionRule> = {
  "vegetable-hunt": { id: "vegetable-hunt", baseXp: 100, starXp: 100, unlocksRecipe: "vegetable-curry" },
};

export const XP_PER_LEVEL = 500;
