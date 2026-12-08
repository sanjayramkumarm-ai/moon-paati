export type Mission = {
  id: string;
  title: string;
  summary: string;
  difficulty: "Easy" | "Medium" | "Hard";
  reward: string;
  objectives: string[];
  available: boolean;
};

export type Recipe = {
  id: string;
  name: string;
  ingredients: string[];
  unlocked: boolean;
};

// Prototype content. Progress is not saved yet; the API will own this later.
export const MISSIONS: Mission[] = [
  {
    id: "vegetable-hunt",
    title: "Vegetable Hunt",
    summary: "Help Paati gather fresh ingredients from the lunar greenhouse.",
    difficulty: "Easy",
    reward: "Up to 400 XP and the Vegetable Curry recipe",
    objectives: ["Get Paati's order from Mission Control", "Harvest ingredients in the Greenhouse", "Bring them to Paati's Kitchen"],
    available: true,
  },
  {
    id: "kitchen-setup",
    title: "Lunar Kitchen Setup",
    summary: "Repair and power up the kitchen equipment.",
    difficulty: "Medium",
    reward: "300 XP and a new utensil set",
    objectives: ["Find the power cell", "Reconnect the stove", "Test the cooking pot"],
    available: false,
  },
  {
    id: "special-recipe",
    title: "Special Recipe",
    summary: "Cook Paati's secret dish for the whole settlement.",
    difficulty: "Hard",
    reward: "800 XP and a golden apron",
    objectives: ["Collect rare spices", "Prepare the base", "Cook without burning it"],
    available: false,
  },
];

export const RECIPES: Recipe[] = [
  { id: "vegetable-curry", name: "Vegetable Curry", ingredients: ["Tomato", "Carrot", "Onion"], unlocked: true },
  { id: "lunar-dosa", name: "Lunar Dosa", ingredients: ["Rice batter", "Oil"], unlocked: false },
  { id: "sambar", name: "Sambar", ingredients: ["Lentils", "Tomato", "Spices"], unlocked: false },
  { id: "coconut-chutney", name: "Coconut Chutney", ingredients: ["Coconut", "Chilli"], unlocked: false },
  { id: "lemon-rice", name: "Lemon Rice", ingredients: ["Rice", "Lemon", "Curry leaves"], unlocked: false },
  { id: "pongal", name: "Pongal", ingredients: ["Rice", "Lentils", "Pepper"], unlocked: false },
];
