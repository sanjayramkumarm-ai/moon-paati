import { AppError } from "../../utils/appError.js";
import { PlayerProfile } from "./player.model.js";
import { MISSION_RULES, XP_PER_LEVEL } from "./player.rules.js";

type ProfileDoc = Awaited<ReturnType<typeof getOrCreateProfile>>;

export async function getOrCreateProfile(userId: string) {
  return PlayerProfile.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId } },
    { upsert: true, returnDocument: "after" }
  ).orFail();
}

export function toPublicProfile(profile: ProfileDoc) {
  return {
    xp: profile.xp,
    level: Math.floor(profile.xp / XP_PER_LEVEL) + 1,
    completedMissions: profile.completedMissions.map((m) => ({
      missionId: m.missionId,
      stars: m.stars,
      completedAt: m.completedAt,
    })),
    unlockedRecipes: [...profile.unlockedRecipes],
  };
}

export async function completeMission(userId: string, missionId: string, stars: number) {
  const rule = MISSION_RULES[missionId];
  if (!rule) throw new AppError(404, "UNKNOWN_MISSION", "That mission does not exist.");

  const profile = await getOrCreateProfile(userId);
  const existing = profile.completedMissions.find((m) => m.missionId === missionId);

  let xpGained = 0;

  if (!existing) {
    xpGained = rule.baseXp + stars * rule.starXp;
    profile.completedMissions.push({ missionId, stars, completedAt: new Date() });
  } else if (stars > existing.stars) {
    // Replaying only pays for the extra stars, so XP cannot be farmed.
    xpGained = (stars - existing.stars) * rule.starXp;
    existing.stars = stars;
  }

  profile.xp += xpGained;

  if (rule.unlocksRecipe && !profile.unlockedRecipes.includes(rule.unlocksRecipe)) {
    profile.unlockedRecipes.push(rule.unlocksRecipe);
  }

  await profile.save();
  return { profile: toPublicProfile(profile), xpGained };
}
