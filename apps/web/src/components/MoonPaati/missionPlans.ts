import type { Stage } from "./CookingGame";

export type MissionId = "vegetable-hunt" | "kitchen-setup" | "special-recipe";

export type MissionPlan = {
  id: MissionId;
  title: string;
  // Heading shown at the top of the cooking game.
  dish: string;
  // Leave out to use the original curry stages.
  stages?: Stage[];
  // Score needed for 1, 2 and 3 stars.
  starScores?: [number, number, number];
  // Lines on the Mission Complete card. Leave out to keep the original list.
  checklist?: string[];
  unlockText: string;
  steps: { title: string; hint: string }[];
};

export const MISSION_PLANS: Record<MissionId, MissionPlan> = {
  "vegetable-hunt": {
    id: "vegetable-hunt",
    title: "Vegetable Hunt",
    dish: "PAATI'S KITCHEN - LUNAR TOMATO CURRY",
    unlockText: "Vegetable Curry recipe unlocked",
    steps: [
      { title: "Get Paati's order from Mission Control", hint: "Press E at the Research Station, or talk to the robot near the start." },
      { title: "Harvest ingredients in the Greenhouse", hint: "Find the 3 glowing ingredients and press E next to each." },
      { title: "Bring the ingredients to Paati's Kitchen", hint: "Walk to Paati's Kitchen and press E." },
    ],
  },
  "kitchen-setup": {
    id: "kitchen-setup",
    title: "Lunar Kitchen Setup",
    dish: "PAATI'S KITCHEN - TESTING THE COOKING POT",
    stages: [
      { title: "Heat the pot", text: "Check the stove is working. Stir when the marker is in the green zone.", center: 0.5, width: 0.3, speed: 0.7 },
      { title: "Stir the test broth", text: "Keep the rhythm steady.", center: 0.4, width: 0.22, speed: 0.9 },
    ],
    starScores: [60, 110, 160],
    checklist: ["Found the power cell", "Reconnected the stove", "Tested the cooking pot"],
    unlockText: "Lunar Dosa recipe unlocked",
    steps: [
      { title: "Find the power cell", hint: "Look for the glowing power cell near the settlement and press E." },
      { title: "Reconnect the stove", hint: "Take the power cell to Paati's Kitchen and press E." },
      { title: "Test the cooking pot", hint: "Press E in the kitchen to test the pot." },
    ],
  },
  "special-recipe": {
    id: "special-recipe",
    title: "Special Recipe",
    dish: "PAATI'S KITCHEN - THE SECRET DISH",
    stages: [
      { title: "Roast the rare spices", text: "Low and slow. Stir in the green zone.", center: 0.35, width: 0.2, speed: 1.0 },
      { title: "Prepare the base", text: "Onions, tomatoes and spice. Keep the rhythm.", center: 0.65, width: 0.18, speed: 1.1 },
      { title: "Simmer the secret dish", text: "Almost there.", center: 0.5, width: 0.15, speed: 1.3 },
      { title: "Do not burn it", text: "One last stir at exactly the right moment.", center: 0.5, width: 0.12, speed: 1.5 },
    ],
    starScores: [100, 220, 340],
    checklist: ["Collected 3 rare spices", "Prepared the base", "Cooked Paati's secret dish"],
    unlockText: "Sambar recipe unlocked",
    steps: [
      { title: "Collect rare spices", hint: "Find the 3 glowing spices around the settlement and press E next to each." },
      { title: "Prepare the base", hint: "Take the spices to Paati's Kitchen and press E." },
      { title: "Cook without burning it", hint: "Press E in the kitchen to start the final cook." },
    ],
  },
};
