// Server-side game rules. The client never decides how much XP a mission gives.
export type MissionRule = {
  id: string;
  baseXp: number;
  starXp: number;
  unlocksRecipe: string | null;
  // The mission that must be completed first.
  requires: string | null;
};

export const MISSION_RULES: Record<string, MissionRule> = {
  "vegetable-hunt": { id: "vegetable-hunt", baseXp: 100, starXp: 100, unlocksRecipe: "vegetable-curry", requires: null },
  "kitchen-setup": { id: "kitchen-setup", baseXp: 120, starXp: 60, unlocksRecipe: "lunar-dosa", requires: "vegetable-hunt" },
  "special-recipe": { id: "special-recipe", baseXp: 200, starXp: 200, unlocksRecipe: "sambar", requires: "kitchen-setup" },
};

export const XP_PER_LEVEL = 500;
