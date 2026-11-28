import { z } from 'zod';
export const PlayerRoleSchema = z.enum(['player', 'moderator', 'admin']);
export type PlayerRole = z.infer<typeof PlayerRoleSchema>;
export const MissionObjectiveSchema = z.object({ id: z.string().min(1), type: z.enum(['collect', 'interact', 'cook', 'discover']), targetId: z.string().min(1), requiredCount: z.number().int().positive() });
export type MissionObjective = z.infer<typeof MissionObjectiveSchema>;
export const RecipeSchema = z.object({ id: z.string().min(1), name: z.string().min(1).max(80), ingredients: z.array(z.object({ ingredientId: z.string().min(1), quantity: z.number().int().positive() })).min(1), steps: z.array(z.object({ id: z.string().min(1), instruction: z.string().min(1), durationSeconds: z.number().int().nonnegative() })).min(1) });
export type RecipeDefinition = z.infer<typeof RecipeSchema>;
